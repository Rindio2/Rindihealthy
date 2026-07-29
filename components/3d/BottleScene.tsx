"use client";

import { Html, Sparkles } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

type BottleSceneProps = {
  progress: number;
  liquidColor: string;
  label: string;
  pointer: { x: number; y: number };
};

export function BottleScene({
  progress,
  liquidColor,
  label,
  pointer,
}: BottleSceneProps) {
  const bottle = useRef<Group>(null);
  const cap = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!bottle.current) return;
    const targetRotationY = progress * Math.PI * 1.8 + pointer.x * 0.18;
    const targetRotationX = pointer.y * 0.08;
    bottle.current.rotation.y +=
      (targetRotationY - bottle.current.rotation.y) * Math.min(delta * 3, 1);
    bottle.current.rotation.x +=
      (targetRotationX - bottle.current.rotation.x) * Math.min(delta * 3, 1);
    bottle.current.position.y =
      Math.sin(state.clock.elapsedTime * 1.35) * 0.06 -
      Math.max(0, progress - 0.8) * 0.7;
    const scale = 1 + Math.sin(progress * Math.PI) * 0.16 - progress * 0.08;
    bottle.current.scale.setScalar(scale);

    if (cap.current) {
      const lift = Math.max(0, Math.min(1, (progress - 0.48) * 5));
      cap.current.position.y = 1.92 + lift * 0.36;
      cap.current.rotation.z = lift * 0.55;
    }
  });

  return (
    <group ref={bottle}>
      <mesh castShadow position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.9, 0.96, 2.65, 64]} />
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.1}
          transmission={0.96}
          thickness={0.12}
          transparent
          opacity={0.3}
        />
      </mesh>
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[0.82, 0.88, 2.34, 64]} />
        <meshStandardMaterial
          color={liquidColor}
          roughness={0.24}
          metalness={0.02}
        />
      </mesh>
      <mesh position={[0, 1.33, 0]}>
        <cylinderGeometry args={[0.48, 0.7, 0.5, 48]} />
        <meshPhysicalMaterial
          color="#f8f3e8"
          transmission={0.72}
          transparent
          opacity={0.42}
          roughness={0.14}
        />
      </mesh>
      <group ref={cap} position={[0, 1.92, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.52, 0.52, 0.48, 48]} />
          <meshStandardMaterial color="#173f35" roughness={0.38} />
        </mesh>
        {Array.from({ length: 12 }).map((_, index) => (
          <mesh
            key={index}
            position={[
              Math.sin((index / 12) * Math.PI * 2) * 0.515,
              0,
              Math.cos((index / 12) * Math.PI * 2) * 0.515,
            ]}
          >
            <boxGeometry args={[0.025, 0.34, 0.025]} />
            <meshStandardMaterial color="#2c5b50" />
          </mesh>
        ))}
      </group>
      <Html
        center
        transform
        position={[0, -0.05, 0.925]}
        distanceFactor={5.1}
        occlude={false}
      >
        <div className="three-label" aria-hidden="true">
          <small>ÉP TƯƠI MỖI NGÀY</small>
          <b>{label || "GINGER SPARK"}</b>
          <span>60 ML · MADE IN VIETNAM</span>
        </div>
      </Html>
      <Sparkles
        count={26}
        scale={[4.2, 5, 3]}
        size={2.2}
        speed={0.25}
        color="#fff7e8"
      />
    </group>
  );
}
