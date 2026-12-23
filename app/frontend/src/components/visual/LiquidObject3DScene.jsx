// The WebGL scene itself. Loaded only through LiquidObject3D (React.lazy),
// so three.js and R3F stay out of the initial bundle.
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";

function SculptedRibbon() {
  const mesh = useRef(null);

  // Slow, continuous turn. No easing bounce, no sudden motion.
  useFrame((_, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += delta * 0.12;
    mesh.current.rotation.x = Math.sin(performance.now() * 0.0002) * 0.18;
  });

  return (
    <Float speed={1.1} rotationIntensity={0.2} floatIntensity={0.35}>
      <mesh ref={mesh} rotation={[0.5, 0.2, 0]}>
        {/* Curved, knotted ribbon: a torus knot reads as a liquid strand */}
        <torusKnotGeometry args={[1.05, 0.36, 220, 36, 2, 3]} />
        <meshPhysicalMaterial
          color="#13C6B0"
          emissive="#35DDEB"
          emissiveIntensity={0.14}
          roughness={0.16}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transmission={0.35}
          thickness={1.1}
          ior={1.35}
          iridescence={0.4}
        />
      </mesh>
    </Float>
  );
}

export default function LiquidObject3DScene() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} color="#EAF5F7" />
      <pointLight position={[-3, -1, 2]} intensity={1.6} color="#35DDEB" distance={12} />
      <pointLight position={[3, 2, -2]} intensity={1.2} color="#54E69A" distance={12} />
      <SculptedRibbon />
    </Canvas>
  );
}
