"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  BottleFallback,
  type BottleCanvasProps,
} from "@/components/3d/BottleFallback";
import {
  canUseWebGL2,
  shouldAttemptWebGL,
  WEBGL2_RETRY_DELAY_MS,
} from "@/components/3d/webgl-capability";

const BottleCanvas = dynamic(() => import("@/components/3d/BottleCanvas"), {
  ssr: false,
  loading: () => <BottleFallback />,
});

type NavigatorWithConnection = Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string };
  deviceMemory?: number;
};

type DeferredBottleCanvasProps = BottleCanvasProps & {
  onlyWhenVisible?: boolean;
};

export function DeferredBottleCanvas({
  onlyWhenVisible = false,
  ...props
}: DeferredBottleCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(!onlyWhenVisible);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(
    !onlyWhenVisible,
  );
  const [shouldRenderWebGL, setShouldRenderWebGL] = useState(false);

  useEffect(() => {
    if (!onlyWhenVisible) return;

    const viewport = viewportRef.current;
    if (!viewport || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      setHasEnteredViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsNearViewport(entry.isIntersecting);
        if (entry.isIntersecting) setHasEnteredViewport(true);
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [onlyWhenVisible]);

  useEffect(() => {
    if (!hasEnteredViewport) return;

    const device = navigator as NavigatorWithConnection;
    const connection = device.connection;
    const constrainedDevice =
      device.deviceMemory !== undefined && device.deviceMemory <= 4;
    const constrainedCpu =
      navigator.hardwareConcurrency !== undefined &&
      navigator.hardwareConcurrency <= 4;
    const slowConnection =
      connection?.effectiveType === "slow-2g" ||
      connection?.effectiveType === "2g";
    const compactViewport = window.matchMedia("(max-width: 820px)").matches;

    if (!shouldAttemptWebGL({
      presentation: props.presentation,
      saveData: connection?.saveData,
      slowConnection,
      compactViewport,
      constrainedDevice,
      constrainedCpu,
    })) {
      return;
    }

    let retryTimer: ReturnType<typeof globalThis.setTimeout> | undefined;
    let delayTimer: ReturnType<typeof globalThis.setTimeout> | undefined;
    let idleId: number | undefined;

    const retry = () => {
      retryTimer = undefined;
      if (canUseWebGL2()) setShouldRenderWebGL(true);
    };
    const enable = () => {
      if (canUseWebGL2()) {
        setShouldRenderWebGL(true);
        return;
      }
      retryTimer = globalThis.setTimeout(retry, WEBGL2_RETRY_DELAY_MS);
    };
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof idleWindow.requestIdleCallback === "function") {
      idleId = idleWindow.requestIdleCallback(enable, {
        timeout: props.presentation === "product" ? 500 : 1_200,
      });
    } else {
      delayTimer = globalThis.setTimeout(
        enable,
        props.presentation === "product" ? 120 : 350,
      );
    }

    return () => {
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (delayTimer !== undefined) globalThis.clearTimeout(delayTimer);
      if (retryTimer !== undefined) globalThis.clearTimeout(retryTimer);
    };
  }, [hasEnteredViewport, props.presentation]);

  const bottle = hasEnteredViewport && shouldRenderWebGL ? (
    <BottleCanvas
      {...props}
      renderActive={!onlyWhenVisible || isNearViewport}
    />
  ) : (
    <BottleFallback liquidColor={props.liquidColor} label={props.label} />
  );

  if (!onlyWhenVisible) return bottle;

  return (
    <div className="deferred-bottle-viewport" ref={viewportRef}>
      {bottle}
    </div>
  );
}
