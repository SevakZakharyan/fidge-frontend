/** The two arrows of the logo trade places, like the tokens of a swap in progress. */
const SwapLoader = ({ size }: { size: number }) => (
  <span className="ssi-logoloader" style={{ width: size, height: size }} aria-hidden>
    <svg className="ssi-logoloader__svg" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ssiLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8E2DE2" />
          <stop offset="100%" stopColor="#4A00E0" />
        </linearGradient>
      </defs>
      <g className="ssi-logoloader__arrow ssi-logoloader__arrow--tr">
        <path
          fill="url(#ssiLogoGrad)"
          d="M31.99,7.82L31.99,7.82L32,7.81l-5.36-5.36l-5.37,5.37H7.82L16,16l7.81,0L31.99,7.82z"
        />
      </g>
      <g className="ssi-logoloader__arrow ssi-logoloader__arrow--bl">
        <path
          fill="url(#ssiLogoGrad)"
          d="M0.01,24.18L0.01,24.18L0,24.19l5.36,5.36l5.37-5.37h5.73l0,0l0,0h7.72L16,16l-7.81,0L0.01,24.18z"
        />
      </g>
    </svg>
  </span>
);

export default SwapLoader;
