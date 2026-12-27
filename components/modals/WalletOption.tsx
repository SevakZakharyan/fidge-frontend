import Image from "next/image";

const WalletOption = ({ logoSrc, title }: { logoSrc: string; title: string }) => (
  <button className="flex gap-2 items-center w-full p-3">
    <div>
      <Image src={logoSrc} alt={title} width={40} height={40} className="rounded-lg" />
    </div>

    <div>
      <span className="dark:text-[#ECF1F0] text-[#333755]">{title}</span>
    </div>
  </button>
);

export default WalletOption;
