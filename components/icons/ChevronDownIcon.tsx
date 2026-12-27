interface ChevronDownIconProps {
  size: number;
  isFlipped: boolean;
}

const ChevronDownIcon = ({ size, isFlipped }: ChevronDownIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={`shrink-0 text-[#858799] transition-transform duration-200 ${isFlipped ? "rotate-180" : ""}`}
    aria-hidden
  >
    <path
      d="M6 9l6 6 6-6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default ChevronDownIcon;
