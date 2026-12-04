"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import { animateMechanicalPulse } from "@/animation/gsapHelpers";
import { threeTokens } from "@/scene/tokens";
import { usePlaygroundStore } from "@/stores/usePlaygroundStore";

export function PlaygroundCubeScene() {
  const groupRef = useRef<Group>(null);
  const accentHex = usePlaygroundStore((s) => s.accentHex);
  const autoRotate = usePlaygroundStore((s) => s.autoRotate);
  const pulseCount = usePlaygroundStore((s) => s.pulseCount);

  useEffect(() => {
    if (pulseCount === 0 || !groupRef.current) return;
    const tl = animateMechanicalPulse(groupRef.current);
    return () => {
      tl.kill();
    };
  }, [pulseCount]);

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.45;
    }
  });

  return (
    <>
      <group ref={groupRef} position={[0, 1, 0]}>
        {/* Outer translucent glass cube */}
        <mesh>
          <boxGeometry args={[1.6, 1.6, 1.6]} />
          <meshStandardMaterial
            color={threeTokens.material.glassTint}
            transparent
            opacity={threeTokens.material.glassOpacity + 0.1}
            roughness={0.12}
            metalness={0.2}
            depthWrite={false}
          />
        </mesh>

        {/* Inner brushed frame */}
        <mesh>
          <boxGeometry args={[1.45, 1.45, 1.45]} />
          <meshStandardMaterial
            color={threeTokens.material.caseFrame}
            wireframe
            roughness={0.35}
            metalness={0.75}
          />
        </mesh>

        {/* Emissive core driven by Zustand */}
        <mesh>
          <octahedronGeometry args={[0.45, 0]} />
          <meshStandardMaterial
            color={accentHex}
            emissive={accentHex}
            emissiveIntensity={1.2}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
      </group>

      {/* Studio floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[6, 48]} />
        <meshStandardMaterial
          color={threeTokens.scene.floorColor}
          roughness={0.9}
          metalness={0.1}
        />
      </mesh>

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={2.4}
        maxDistance={8.5}
        minPolarAngle={0.35}
        maxPolarAngle={1.5}
        target={[0, 1, 0]}
      />
    </>
  );
}
