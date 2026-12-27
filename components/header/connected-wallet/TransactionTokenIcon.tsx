import Image from "next/image";

interface TransactionTokenIconProps {
  logoUrl: string | null;
  symbol: string;
  size: number;
  className?: string;
}

const TransactionTokenIcon = ({
  logoUrl,
  symbol,
  size,
  className = "",
}: TransactionTokenIconProps) => (
  <span
    className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${className}`}
    style={{ width: size, height: size }}
  >
    {logoUrl ? (
      <Image
        src={logoUrl}
        alt={symbol}
        width={size}
        height={size}
        className="h-full w-full rounded-full object-cover"
      />
    ) : (
      <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#667eea] to-[#764ba2]">
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="white" aria-hidden>
          <path d="M12 2L4 12L12 16L20 12L12 2Z" fillOpacity="0.9" />
          <path d="M4 12L12 22L20 12L12 16L4 12Z" fillOpacity="0.6" />
        </svg>
        <span className="absolute text-[10px] font-bold uppercase tracking-wider text-white drop-shadow-sm">
          {symbol.slice(0, 2)}
        </span>
      </span>
    )}
  </span>
);

export default TransactionTokenIcon;
