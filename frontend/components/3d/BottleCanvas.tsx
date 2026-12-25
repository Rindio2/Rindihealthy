"use client";

import { ContactShadows, Float, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Component, Suspense, type ErrorInfo, type ReactNode } from "react";
import { BottleScene } from "./BottleScene";
import {
  BottleFallback,
  type BottleCanvasProps,
} from "./BottleFallback";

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

export default function BottleCanvas({
  progress = 0,
  liquidColor = "#F59E0B",
  label = "RINDI HEALTHY",
  pointer = { x: 0, y: 0 },
  pointerRef,
  autoRotate = false,
  interactive = false,
  centerOnMobile = false,
  presentation = "hero",
  renderActive = true,
}: BottleCanvasProps) {
  const isProductPresentation = presentation === "product";
  const fallback = <BottleFallback liquidColor={liquidColor} label={label} />;
  const mobileHeroLayout =
    centerOnMobile &&
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches;
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lowPower =
    typeof window !== "undefined" &&
    (window.matchMedia("(max-width: 820px)").matches ||
      reducedMotion);

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <Canvas
        camera={{
          position: isProductPresentation ? [0, 0.08, 6] : [0, 0.1, 7.2],
          fov: 38,
        }}
        dpr={isProductPresentation || lowPower ? 1 : [1, 1.5]}
        fallback={fallback}
        frameloop={renderActive ? "always" : "never"}
        gl={{
          alpha: true,
          antialias: false,
          depth: true,
          failIfMajorPerformanceCaveat: false,
          powerPreference: "default",
          preserveDrawingBuffer: false,
          stencil: false,
        }}
        shadows={!lowPower && !isProductPresentation}
        performance={{ min: 0.5, debounce: 200 }}
      >
        <Suspense fallback={null}>
          {/* 1. Ambient Warm Studio Light */}
          <ambientLight intensity={1.35} color="#FFFDF7" />

          {/* 2. Key Front Studio Light */}
          <directionalLight
            position={[0.8, 2.6, 5.5]}
            intensity={1.55}
            color="#FFFFFF"
          />

          {/* 3. Side Warm Golden Fill Light */}
          <directionalLight
            position={[4.5, 2.0, 2.8]}
            intensity={1.05}
            color="#FEF3C7"
          />

          {/* 4. Radiant Golden Backlit Rim Light */}
          <directionalLight
            position={[-1.5, 2.2, -4.5]}
            intensity={1.35}
            color="#FEF08A"
          />

          {/* Floating dynamic bob */}
          <Float
            speed={interactive || reducedMotion ? 0 : isProductPresentation ? 0.8 : 1.2}
            rotationIntensity={
              interactive || reducedMotion ? 0 : isProductPresentation ? 0.01 : 0.02
            }
            floatIntensity={
              interactive || reducedMotion ? 0 : isProductPresentation ? 0.025 : 0.05
            }
          >
            <BottleScene
              progress={progress}
              liquidColor={liquidColor}
              label={label}
              pointer={reducedMotion ? { x: 0, y: 0 } : pointer}
              pointerRef={reducedMotion ? undefined : pointerRef}
              autoRotate={reducedMotion ? false : autoRotate}
              interactive={interactive}
              centered={mobileHeroLayout}
              presentation={presentation}
              reducedMotion={reducedMotion}
            />
          </Float>

          {/* 360-degree interactive rotation for Customizer */}
          {interactive && (
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              minPolarAngle={Math.PI / 2.6}
              maxPolarAngle={Math.PI / 1.7}
              rotateSpeed={0.8}
            />
          )}

          {/* Soft Ground Contact Shadow (baked once) */}
          {!lowPower && !isProductPresentation && (
            <ContactShadows
              position={[0, -1.8, 0]}
              opacity={0.3}
              scale={4.2}
              blur={2.5}
              far={3.0}
              resolution={256}
              frames={1}
              color="#14532D"
            />
          )}
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
