"use client";

import type { RefObject } from "react";

export type BottleCanvasProps = {
  progress?: number;
  liquidColor?: string;
  label?: string;
  pointer?: { x: number; y: number };
  pointerRef?: RefObject<{ x: number; y: number }>;
  autoRotate?: boolean;
  interactive?: boolean;
  centerOnMobile?: boolean;
  presentation?: "hero" | "product";
  renderActive?: boolean;
};

export function BottleFallback({
  liquidColor = "#F59E0B",
  label = "GINGER SPARK",
}: Pick<BottleCanvasProps, "liquidColor" | "label">) {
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
