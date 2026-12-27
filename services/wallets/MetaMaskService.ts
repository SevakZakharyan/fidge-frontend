import {
  createMultichainClient,
  type MultichainCore,
  type SessionData,
} from "@metamask/connect-multichain";
import type { MetaMaskSDK } from "@metamask/sdk";
import { Transaction, VersionedTransaction } from "@solana/web3.js";
import type { Eip1193Provider } from "ethers";

import BaseWalletService from "@/services/wallets/BaseWalletService";
import { SwapFailedError, toChainSwitchFailure } from "@/services/wallets/swap-failure";
import { CHAIN_DETAILS_BY_ID, type ChainDetailsById, SOLANA_CHAIN_ID } from "@/shared";
import { sleep } from "@/utils/sleep";

const SOLANA_SCOPE = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";
const EVM_SCOPE = "eip155:1";

/** Error code of `wallet_switchEthereumChain` for a network the wallet does not know yet. */
const UNKNOWN_CHAIN_CODE = 4902;

/** The SDK only types the EVM methods, although the wallet also accepts this Solana one. */
interface SolanaSigner {
  invokeMethod: (options: {
    scope: string;
    request: { method: "signTransaction"; params: unknown };
  }) => Promise<{ signedTransaction?: string }>;
}

/** Reads the addresses a session grants on one namespace, from ids such as `eip155:1:0xabc…`. */
const addressesInNamespace = (session: SessionData | undefined, namespace: string): string[] => {
  const accountIds = Object.entries(session?.sessionScopes ?? {})
    .filter(([scope]) => scope.startsWith(`${namespace}:`))
    .flatMap(([, { accounts }]) => accounts ?? []);

  return [...new Set(accountIds.map((id) => id.slice(id.lastIndexOf(":") + 1)))];
};

class MetaMaskService extends BaseWalletService {
  private static instance: MetaMaskService;
  public sdk: MetaMaskSDK | null = null;
  private solanaAddress: string | null = null;
  private multichainClient: MultichainCore | null = null;

  static getInstance(): MetaMaskService {
    if (!MetaMaskService.instance) {
      MetaMaskService.instance = new MetaMaskService();
    }

    return MetaMaskService.instance;
  }

  initSdk(sdk: MetaMaskSDK): void {
    this.sdk = sdk;
  }

  async connect(): Promise<boolean> {
    if (!this.sdk) {
      throw new Error("Metamask is not initialized");
    }

    // One prompt for both EVM and Solana. Older MetaMask versions only support the EVM connection.
    if (await this.connectMultichain()) return true;

    this.accounts = await this.sdk.connect();
    this.connected = true;

    return true;
  }

  private async connectMultichain(): Promise<boolean> {
    try {
      const client = await createMultichainClient({
        dapp: {
          name: "Fidge",
          url: window.location.href,
          iconUrl: "https://fidge.net/logo-purple.svg",
        },
        api: {
          supportedNetworks: {
            [EVM_SCOPE]: "https://cloudflare-eth.com",
            [SOLANA_SCOPE]: "https://api.mainnet-beta.solana.com",
          },
        },
      });

      await client.connect([EVM_SCOPE, SOLANA_SCOPE], []);
      this.multichainClient = client;

      const session = await client.provider.getSession();
      const evmAddresses = addressesInNamespace(session, "eip155");
      this.solanaAddress = addressesInNamespace(session, "solana")[0] ?? this.solanaAddress;

      if (evmAddresses.length === 0) return false;

      this.accounts = evmAddresses;
      this.connected = true;

      return true;
    } catch (error) {
      console.warn("MetaMask multichain connection is not available", error);

      return false;
    }
  }

  getSolanaAddress(): string | null {
    return this.solanaAddress;
  }

  /**
   * Solana transactions can only be signed over a multichain session. Someone who connected with EVM
   * only is asked once more.
   */
  public override async ensureSolanaSigningReady(): Promise<boolean> {
    if (this.canSignSolana()) return true;
    if (!this.sdk) return false;

    await this.connectMultichain();

    return this.canSignSolana();
  }

  private canSignSolana(): boolean {
    return Boolean(this.multichainClient && this.solanaAddress);
  }

  resetConnection(): void {
    this.multichainClient?.disconnect().catch((error) => {
      console.warn("Failed to close the MetaMask session", error);
    });
    this.multichainClient = null;
    this.accounts = [];
    this.solanaAddress = null;
    this.connected = false;
  }

  private async signSerializedSolanaTransaction(serialized: Uint8Array): Promise<Uint8Array> {
    if (!this.multichainClient || !this.solanaAddress) {
      throw new Error(this.getTranslation("SendTab.metamaskSolanaNotSupported"));
    }

    const signer = this.multichainClient.provider as unknown as SolanaSigner;
    const { signedTransaction } = await signer.invokeMethod({
      scope: SOLANA_SCOPE,
      request: {
        method: "signTransaction",
        params: {
          account: { address: this.solanaAddress },
          transaction: Buffer.from(serialized).toString("base64"),
          scope: SOLANA_SCOPE,
        },
      },
    });

    if (!signedTransaction) {
      throw new Error("MetaMask did not return a signed Solana transaction");
    }

    return new Uint8Array(Buffer.from(signedTransaction, "base64"));
  }

  protected async signSolanaTransaction(transaction: Transaction): Promise<Transaction> {
    const serialized = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });

    return Transaction.from(await this.signSerializedSolanaTransaction(serialized));
  }

  protected async signSolanaVersionedTransaction(
    transaction: VersionedTransaction
  ): Promise<VersionedTransaction> {
    return VersionedTransaction.deserialize(
      await this.signSerializedSolanaTransaction(transaction.serialize())
    );
  }

  protected getProvider(): Eip1193Provider {
    if (!this.sdk) {
      throw new Error("Metamask is not initialized");
    }

    const provider = this.sdk.getProvider();

    if (!provider) {
      throw new Error("MetaMask is not installed");
    }

    return provider as Eip1193Provider;
  }

  async ensureCorrectChain(chainId: number, isSilent: boolean): Promise<void> {
    // Solana has no network to switch to: the multichain session covers it.
    if (chainId === SOLANA_CHAIN_ID) return;

    const chainDetails = CHAIN_DETAILS_BY_ID[chainId];

    if (!chainDetails) {
      throw new SwapFailedError("SwapConfirmation.chain.notSupported");
    }

    const provider = this.getProvider();
    if (await this.isOnChain(provider, chainDetails)) return;

    if (!isSilent) this.showProgress("SwapConfirmation.chain.switching");

    try {
      await this.switchOrAddChain(provider, chainDetails);
    } catch (error) {
      console.error("Failed to switch the network:", error);
      throw toChainSwitchFailure(error);
    }

    await sleep(500);
    if (!isSilent) this.showProgress("SwapConfirmation.chain.switched");
  }

  private async isOnChain(
    provider: Eip1193Provider,
    { chainId }: ChainDetailsById
  ): Promise<boolean> {
    return (await provider.request({ method: "eth_chainId" })) === chainId;
  }

  private async switchOrAddChain(
    provider: Eip1193Provider,
    chainDetails: ChainDetailsById
  ): Promise<void> {
    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: chainDetails.chainId }],
      });
    } catch (error) {
      if (Object(error).code !== UNKNOWN_CHAIN_CODE) throw error;

      await provider.request({ method: "wallet_addEthereumChain", params: [chainDetails] });
    }

    if (!(await this.isOnChain(provider, chainDetails))) {
      throw new Error("Failed to switch to the required network");
    }
  }
}

export default MetaMaskService;
