// Inline SVG wave with asymmetric curves. Sits between landing sections.
// `flip` mirrors it; `variant` picks one of two curve shapes.
const PATHS = {
  a: "M0 46 C 180 8, 330 70, 560 34 S 900 4, 1120 40 S 1340 66, 1440 30 L1440 80 L0 80 Z",
  b: "M0 30 C 140 70, 300 6, 520 36 S 860 74, 1080 28 S 1300 4, 1440 44 L1440 80 L0 80 Z",
};

export default function OrganicDivider({ variant = "a", flip = false, className = "" }) {
  const d = PATHS[variant] || PATHS.a;
  return (
    <svg
      className={`organic-divider ${className}`.trim()}
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      style={flip ? { transform: "scaleY(-1)" } : undefined}
    >
      <defs>
        <linearGradient id={`divider-grad-${variant}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#35DDEB" stopOpacity="0" />
          <stop offset="45%" stopColor="#35DDEB" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#54E69A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`divider-fill-${variant}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#172936" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#06090E" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="divider-fill" d={d} fill={`url(#divider-fill-${variant})`} />
      <path d={d} fill="none" stroke={`url(#divider-grad-${variant})`} strokeWidth="1.2" />
    </svg>
  );
}
