"use client";

import { ContactShadows, Environment, Float } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Component, Suspense, type ErrorInfo, type ReactNode } from "react";
import { BottleScene } from "./BottleScene";

type BottleCanvasProps = {
  progress?: number;
  liquidColor?: string;
  label?: string;
  pointer?: { x: number; y: number };
};

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV === "development") {
      console.warn("WebGL fallback activated", error.message, info.componentStack);
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function BottleFallback({ liquidColor = "#F6B73C", label = "GINGER SPARK" }) {
  return (
    <div
      className="css-bottle"
      style={{ "--liquid": liquidColor } as React.CSSProperties}
      role="img"
      aria-label={`Chai ginger shot ${label}`}
    >
      <span className="css-bottle-cap" />
      <span className="css-bottle-neck" />
      <span className="css-bottle-body">
        <span className="css-bottle-liquid" />
        <span className="css-bottle-label">{label || "GINGER SPARK"}</span>
      </span>
    </div>
  );
}

export default function BottleCanvas({
  progress = 0,
  liquidColor = "#F6B73C",
  label = "GINGER SPARK",
  pointer = { x: 0, y: 0 },
}: BottleCanvasProps) {
  const fallback = <BottleFallback liquidColor={liquidColor} label={label} />;
  return (
    <CanvasErrorBoundary fallback={fallback}>
      <Canvas
        camera={{ position: [0, 0.2, 7.2], fov: 38 }}
        dpr={[1, 1.65]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        shadows
      >
        <Suspense fallback={null}>
          <ambientLight intensity={1.8} />
          <directionalLight
            castShadow
            position={[3, 4, 5]}
            intensity={4.5}
            color="#fff3cf"
          />
          <directionalLight
            position={[-4, 1, 3]}
            intensity={2}
            color="#c9e650"
          />
          <Float speed={1.25} rotationIntensity={0.05} floatIntensity={0.08}>
            <BottleScene
              progress={progress}
              liquidColor={liquidColor}
              label={label}
              pointer={pointer}
            />
          </Float>
          <ContactShadows
            position={[0, -2.15, 0]}
            opacity={0.24}
            scale={5}
            blur={2.5}
            far={3.4}
            color="#173f35"
          />
          <Environment preset="studio" />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
