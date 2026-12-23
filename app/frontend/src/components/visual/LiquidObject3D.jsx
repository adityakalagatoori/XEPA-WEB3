// Liquid 3D object. Lazy-loads the R3F scene; falls back to a static SVG
// when WebGL is unavailable, when reduced motion is requested, or while the
// scene chunk is loading.
import { lazy, Suspense } from "react";
import { useReducedMotion, useWebGLSupport } from "./useCapabilities";

const LiquidObject3DScene = lazy(() => import("./LiquidObject3DScene"));

// Static stand-in: two flowing ribbons with cyan and teal gradients.
export function LiquidObjectFallback() {
  return (
    <div className="liquid-object-fallback" role="img" aria-label="Decorative liquid glass shape">
      <svg viewBox="0 0 400 320" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="lo-grad-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#35DDEB" />
            <stop offset="100%" stopColor="#13C6B0" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="lo-grad-b" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#54E69A" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#35DDEB" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <path
          className="lo-ribbon-a"
          d="M40 200 C 90 90, 170 60, 220 120 S 330 220, 360 130 L 372 170 C 340 260, 250 270, 200 230 S 90 260, 40 200 Z"
        />
        <path
          className="lo-ribbon-b"
          d="M70 230 C 130 170, 200 210, 250 180 S 330 110, 350 160 C 320 200, 280 250, 220 260 S 110 270, 70 230 Z"
        />
        <circle className="lo-core" cx="200" cy="170" r="5" />
      </svg>
    </div>
  );
}

export default function LiquidObject3D() {
  const hasWebGL = useWebGLSupport();
  const reduced = useReducedMotion();

  if (!hasWebGL || reduced) return <LiquidObjectFallback />;

  return (
    <div className="liquid-object-canvas-wrap" aria-hidden="true">
      <Suspense fallback={<LiquidObjectFallback />}>
        <LiquidObject3DScene />
      </Suspense>
    </div>
  );
}
