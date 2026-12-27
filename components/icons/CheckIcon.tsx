interface CheckIconProps {
  width: number;
  className: string;
}

const CheckIcon = ({ width, className }: CheckIconProps) => (
  <svg
    width={width}
    viewBox="0 0 18 14"
    xmlns="http://www.w3.org/2000/svg"
    fill="currentColor"
    className={className}
    aria-hidden
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M17.7096 0.795361C18.0987 1.18724 18.0965 1.8204 17.7046 2.20957L6.62772 13.2096C6.23777 13.5968 5.60839 13.5968 5.21844 13.2096L0.295361 8.32067C-0.0965216 7.9315 -0.0987272 7.29834 0.290434 6.90646C0.679596 6.51458 1.31276 6.51237 1.70464 6.90153L5.92308 11.0907L16.2954 0.790434C16.6872 0.401273 17.3204 0.403479 17.7096 0.795361Z"
      fill="currentColor"
    />
  </svg>
);

export default CheckIcon;
