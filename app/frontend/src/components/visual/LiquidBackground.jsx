// Fixed, full-screen atmosphere. Pure CSS (transform + blur), so it runs on the
// compositor and costs no WebGL context. Movement is stopped by the
// prefers-reduced-motion rule in styles.css.
export default function LiquidBackground() {
  return (
    <div className="liquid-bg" aria-hidden="true">
      <div className="liquid-blob b1" />
      <div className="liquid-blob b2" />
      <div className="liquid-blob b3" />
      <div className="liquid-sheen" />
      <div className="liquid-vignette" />
    </div>
  );
}
