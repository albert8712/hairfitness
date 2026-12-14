export function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg
      className="brand__mark"
      width={size}
      height={size}
      viewBox="0 0 512 512"
      role="img"
      aria-label="Hair Fitness"
    >
      <defs>
        <linearGradient id="hf-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0d1a24" />
          <stop offset="1" stopColor="#061018" />
        </linearGradient>
        <linearGradient id="hf-logo-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5df2a8" />
          <stop offset="1" stopColor="#12b374" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="132" fill="url(#hf-logo-bg)" />
      <g fill="url(#hf-logo-accent)">
        <rect x="96" y="222" width="40" height="68" rx="20" />
        <rect x="150" y="246" width="24" height="20" rx="10" />
        <rect x="338" y="246" width="24" height="20" rx="10" />
        <rect x="376" y="222" width="40" height="68" rx="20" />
        <rect x="196" y="236" width="120" height="40" rx="20" />
      </g>
    </svg>
  );
}
