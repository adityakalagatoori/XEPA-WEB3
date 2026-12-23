// Soft radial light placed behind an element. Colour is one of the palette tokens.
// Usage: <div className="relative"><AmbientGlow tone="cyan" size={320} /> ...</div>
const TONES = {
  cyan: "rgba(53, 221, 235, 0.28)",
  teal: "rgba(19, 198, 176, 0.22)",
  emerald: "rgba(84, 230, 154, 0.16)",
  danger: "rgba(255, 82, 82, 0.16)",
};

export default function AmbientGlow({ tone = "cyan", size = 300, x = "50%", y = "50%", className = "" }) {
  const style = {
    width: size,
    height: size,
    left: x,
    top: y,
    transform: "translate(-50%, -50%)",
    "--glow-color": TONES[tone] || TONES.cyan,
  };
  return <span className={`ambient-glow ${className}`.trim()} style={style} aria-hidden="true" />;
}
