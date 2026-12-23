// Full-page water field. One WebGL canvas for the whole app, mounted once at the root,
// so it keeps running across route changes. A single fullscreen shader keeps GPU cost low.
// Falls back to the CSS atmosphere when WebGL is missing or reduced motion is requested.
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import LiquidBackground from "./LiquidBackground";
import { useReducedMotion, useWebGLSupport } from "./useCapabilities";

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = uv - 0.5;
    p.x *= uRes.x / max(uRes.y, 1.0);

    float t = uTime * 0.05;

    // Domain warping gives the slow, flowing water motion.
    vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 + vec2(5.2, 1.3) - t));
    vec2 r = vec2(fbm(p * 1.6 + 2.0 * q + vec2(1.7, 9.2) + 0.15 * t),
                  fbm(p * 1.6 + 2.0 * q + vec2(8.3, 2.8) + 0.126 * t));
    float f = fbm(p * 1.6 + 2.0 * r);

    vec3 voidBlack = vec3(0.0235, 0.0353, 0.0549);   // #06090E
    vec3 deepOcean = vec3(0.0627, 0.1137, 0.1647);   // #101D2A
    vec3 cyan      = vec3(0.2078, 0.8667, 0.9216);   // #35DDEB
    vec3 teal      = vec3(0.0745, 0.7765, 0.6902);   // #13C6B0

    vec3 col = mix(voidBlack, deepOcean, smoothstep(0.2, 0.8, f));

    // Bright crests where the warp folds over itself.
    float crest = smoothstep(0.55, 0.78, length(r));
    col += cyan * 0.16 * pow(f, 3.0);
    col += teal * 0.10 * crest;

    // Thin caustic lines, like light moving under water.
    float band = abs(sin((f * 9.0 + t * 2.0) * 3.14159));
    col += cyan * 0.045 * pow(1.0 - band, 14.0);

    // Soft light that follows the pointer.
    float m = exp(-dot(uv - uMouse, uv - uMouse) * 5.0);
    col += teal * 0.10 * m;

    // Darken the edges so content stays readable.
    col *= smoothstep(1.25, 0.35, length(p));

    gl_FragColor = vec4(col, 1.0);
  }
`;

function WaterPlane() {
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
  }), []);
  const target = useRef(new THREE.Vector2(0.5, 0.5));

  useEffect(() => {
    const onMove = (e) => {
      target.current.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    uniforms.uTime.value += delta;
    uniforms.uRes.value.set(state.size.width, state.size.height);
    uniforms.uMouse.value.lerp(target.current, 0.05);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} depthWrite={false} />
    </mesh>
  );
}

export default function WaterField() {
  const hasWebGL = useWebGLSupport();
  const reduced = useReducedMotion();

  if (!hasWebGL || reduced) return <LiquidBackground />;

  return (
    <div className="water-field" aria-hidden="true">
      <Canvas dpr={[1, 1.5]} gl={{ antialias: false, alpha: false, powerPreference: "low-power" }}>
        <WaterPlane />
      </Canvas>
    </div>
  );
}
