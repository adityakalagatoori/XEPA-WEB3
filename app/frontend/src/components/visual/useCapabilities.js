// Capability checks shared by the 3D and motion components.
// Both are read once per mount; neither triggers a re-render loop.
import { useMemo } from "react";

export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Creates a throwaway canvas and asks for a WebGL 2 or WebGL 1 context.
export function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl2 = canvas.getContext("webgl2");
    if (gl2) return true;
    return !!canvas.getContext("webgl");
  } catch {
    return false;
  }
}

export function useWebGLSupport() {
  return useMemo(() => supportsWebGL(), []);
}

export function useReducedMotion() {
  return useMemo(() => prefersReducedMotion(), []);
}
