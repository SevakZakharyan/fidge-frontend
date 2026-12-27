import WalletOption from "@/components/modals/WalletOption";
import { APPKIT_WALLET_SHORTCUTS } from "@/config/appkit-wallets";
import { isMobileWeb } from "@/utils/device";

const METAMASK = { id: "metamask", title: "MetaMask", logo: "/logos/metamask-wallet.svg" };

const WALLETS = [
  { id: "walletconnect", title: "WalletConnect", logo: "/logos/wallet-connect.svg" },
  { id: "coinbase", title: "Coinbase", logo: "/logos/coinbase-wallet.svg" },
  { id: "ton", title: "TON (Tonkeeper)", logo: "/icons/chains/ton.svg" },
  ...APPKIT_WALLET_SHORTCUTS,
];

interface WalletOptionsListProps {
  onSelect: (walletId: string) => void;
  optionClassName?: string;
}

const WalletOptionsList = ({
  onSelect,
  optionClassName = "rounded-lg hover:bg-[#EFEAFB] hover:dark:bg-[#1F2133]",
}: WalletOptionsListProps) => {
  // MetaMask connects through its browser extension, which phones do not have.
  const wallets = isMobileWeb() ? WALLETS : [METAMASK, ...WALLETS];

  return (
    <>
      {wallets.map(({ id, title, logo }) => (
        <div key={id} className={optionClassName} onClick={() => onSelect(id)}>
          <WalletOption logoSrc={logo} title={title} />
        </div>
      ))}
    </>
  );
};

export default WalletOptionsList;
