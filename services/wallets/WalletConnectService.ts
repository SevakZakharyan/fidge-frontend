import type { AppKit } from "@reown/appkit/react";
import {
  type AppKitNetwork,
  arbitrum,
  aurora,
  avalanche,
  base,
  bsc,
  fantom,
  gnosis,
  kaia,
  mainnet,
  optimism,
  polygon,
  solana,
  zksync,
} from "@reown/appkit/networks";
import { Transaction, VersionedTransaction } from "@solana/web3.js";
import { BrowserProvider, type Eip1193Provider } from "ethers";

import BaseWalletService from "@/services/wallets/BaseWalletService";
import { SwapFailedError, toChainSwitchFailure } from "@/services/wallets/swap-failure";
import { SOLANA_CHAIN_ID } from "@/shared";
import { sleep } from "@/utils/sleep";

const EVM_NETWORKS: Record<number, AppKitNetwork> = {
  1: mainnet,
  10: optimism,
  56: bsc,
  100: gnosis,
  137: polygon,
  250: fantom,
  324: zksync,
  8217: kaia,
  8453: base,
  42161: arbitrum,
  43114: avalanche,
  1313161554: aurora,
};

interface UniversalProvider {
  request: (args: unknown, caipChainId?: string) => Promise<never>;
  setDefaultChain: (caipChainId: string) => void;
}

type SolanaTransaction = Transaction | VersionedTransaction;

/** AppKit's own Solana wallets sign directly; a raw WalletConnect session only takes requests. */
interface SolanaProvider {
  signTransaction?: <T extends SolanaTransaction>(transaction: T) => Promise<T>;
  request: (args: { method: string; params: unknown }) => Promise<string | { transaction: string }>;
}

/**
 * Adds an explicit chain to every request. ethers sends requests without one, and a WalletConnect
 * session routes those to the namespace that connected first, which can be Solana. Injected wallets
 * have no `setDefaultChain` and need no wrapping.
 */
export function pinEip1193RequestsToChain(provider: unknown, caipChainId: string): Eip1193Provider {
  const candidate = provider as Partial<UniversalProvider> | null | undefined;

  if (typeof candidate?.request !== "function" || typeof candidate.setDefaultChain !== "function") {
    return provider as Eip1193Provider;
  }

  const request = candidate.request.bind(candidate);

  return { request: (args) => request(args, caipChainId) };
}

class WalletConnectService extends BaseWalletService {
  private static instance: WalletConnectService;
  public sdk: AppKit | null = null;

  static getInstance(): WalletConnectService {
    if (!WalletConnectService.instance) {
      WalletConnectService.instance = new WalletConnectService();
    }

    return WalletConnectService.instance;
  }

  initSdk(appKit: AppKit): void {
    this.sdk = appKit;
  }

  async connect(): Promise<boolean> {
    try {
      const provider = new BrowserProvider(this.requireEip1193Provider(this.getProvider()));
      this.accounts = await provider.send("eth_requestAccounts", []);
    } catch (error) {
      console.error("WalletConnect connection error:", error);
      this.accounts = [];
    }

    this.connected = this.accounts.length > 0;

    return this.connected;
  }

  private requireSdk(): AppKit {
    if (!this.sdk) {
      throw new Error("WalletConnect is not initialized");
    }

    return this.sdk;
  }

  protected getProvider(): Eip1193Provider {
    return this.requireSdk().getProvider<Eip1193Provider>("eip155") as Eip1193Provider;
  }

  protected override getProviderForChain(chainId: number): Eip1193Provider {
    const provider = this.requireEip1193Provider(this.getProvider());
    const { provider: innerProvider } = provider as { provider?: Partial<UniversalProvider> };
    const caipChainId = `eip155:${chainId}`;

    // AppKit does this in `switchNetwork` too, but there it also evicts its account cache.
    try {
      const universalProvider = innerProvider ?? (provider as Partial<UniversalProvider>);
      universalProvider.setDefaultChain?.(caipChainId);
    } catch (error) {
      console.warn("Could not set the default chain", error);
    }

    // The default chain only applies within the EVM namespace. Requests without an explicit chain
    // still go to whichever namespace connected first, which can be Solana.
    return pinEip1193RequestsToChain(provider, caipChainId);
  }

  /**
   * Makes the session sign on the chain type the UI shows. Going back to EVM restores the network that
   * was last active there.
   */
  async switchToChainType(chainType: "evm" | "solana"): Promise<void> {
    const sdk = this.requireSdk();
    const targetNamespace = chainType === "solana" ? "solana" : "eip155";
    if (sdk.getCaipNetwork()?.chainNamespace === targetNamespace) return;

    const network = chainType === "solana" ? solana : (sdk.getCaipNetwork("eip155") ?? mainnet);

    await sdk.switchNetwork(network);

    // `switchNetwork` can resolve before the switch is visible. Connecting a wallet in that window
    // would attach it to the previous namespace.
    await this.waitForActiveNamespace(targetNamespace);
  }

  private async waitForActiveNamespace(
    namespace: "solana" | "eip155",
    timeoutMs = 2500,
    intervalMs = 100
  ): Promise<void> {
    const deadline = Date.now() + timeoutMs;

    while (
      this.requireSdk().getCaipNetwork()?.chainNamespace !== namespace &&
      Date.now() < deadline
    ) {
      await sleep(intervalMs);
    }
  }

  async ensureCorrectChain(chainId: number, isSilent: boolean): Promise<void> {
    const sdk = this.requireSdk();

    if (chainId === SOLANA_CHAIN_ID) {
      await this.switchToChainType("solana").catch((error) => {
        console.error("Failed to switch to Solana:", error);
        throw toChainSwitchFailure(error);
      });

      return;
    }

    const network = EVM_NETWORKS[chainId];
    if (!network) throw new SwapFailedError("SwapConfirmation.chain.notSupported");

    // Asking the wallet for `eth_chainId` is unreliable here: the request goes to the active
    // namespace, which can be Solana. AppKit knows the real one.
    const activeNetwork = sdk.getCaipNetwork();

    if (activeNetwork?.chainNamespace === "eip155" && Number(activeNetwork.id) === chainId) {
      return;
    }

    if (!isSilent) this.showProgress("SwapConfirmation.chain.switching");

    try {
      await sdk.switchNetwork(network);
    } catch (error) {
      console.error("Failed to switch the network:", error);
      throw toChainSwitchFailure(error);
    }

    if (!isSilent) this.showProgress("SwapConfirmation.chain.switched");
  }

  private getSolanaProvider(): SolanaProvider {
    const provider = this.requireSdk().getProvider<SolanaProvider>("solana");

    if (!provider) {
      throw new Error("Solana provider not available from WalletConnect");
    }

    return provider;
  }

  private async requestSolanaSignature(
    provider: SolanaProvider,
    serialized: Uint8Array
  ): Promise<Uint8Array> {
    const result = await provider.request({
      method: "solana_signTransaction",
      params: { transaction: Buffer.from(serialized).toString("base64") },
    });

    return Buffer.from(typeof result === "string" ? result : result.transaction, "base64");
  }

  protected async signSolanaTransaction(transaction: Transaction): Promise<Transaction> {
    const provider = this.getSolanaProvider();
    if (provider.signTransaction) return provider.signTransaction(transaction);

    const serialized = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });

    return Transaction.from(await this.requestSolanaSignature(provider, serialized));
  }

  protected async signSolanaVersionedTransaction(
    transaction: VersionedTransaction
  ): Promise<VersionedTransaction> {
    const provider = this.getSolanaProvider();
    if (provider.signTransaction) return provider.signTransaction(transaction);

    return VersionedTransaction.deserialize(
      await this.requestSolanaSignature(provider, transaction.serialize())
    );
  }
}

export default WalletConnectService;
