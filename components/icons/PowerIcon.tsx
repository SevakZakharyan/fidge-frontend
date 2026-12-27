const PowerIcon = ({ className }: { className: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden
  >
    <g
      transform="translate(0.000000,24.000000) scale(0.100000,-0.100000)"
      fill="currentColor"
      stroke="none"
    >
      <path d="M110 170 c0 -27 5 -50 10 -50 6 0 10 23 10 50 0 28 -4 50 -10 50 -5 0 -10 -22 -10 -50z" />
      <path d="M35 170 c-19 -36 -19 -63 -1 -99 46 -88 186 -50 186 50 0 25 -27 79 -40 79 -14 0 -12 -12 5 -34 37 -49 -3 -126 -65 -126 -62 0 -102 77 -65 126 17 22 19 34 5 34 -5 0 -16 -13 -25 -30z" />
    </g>
  </svg>
);

export default PowerIcon;
