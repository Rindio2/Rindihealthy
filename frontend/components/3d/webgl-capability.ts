type WebGL2ProbeCanvas = Pick<HTMLCanvasElement, "getContext">;

type CreateProbeCanvas = () => WebGL2ProbeCanvas | null;

export type WebGLAttemptConditions = {
  presentation?: "hero" | "product";
  saveData?: boolean;
  slowConnection?: boolean;
  compactViewport?: boolean;
  constrainedDevice?: boolean;
  constrainedCpu?: boolean;
};

export const WEBGL2_RETRY_DELAY_MS = 1_000;

export const WEBGL2_CONTEXT_ATTRIBUTES = {
  alpha: true,
  antialias: false,
  depth: true,
  failIfMajorPerformanceCaveat: false,
  powerPreference: "default",
  preserveDrawingBuffer: false,
  stencil: false,
} satisfies WebGLContextAttributes;

function createBrowserProbeCanvas(): WebGL2ProbeCanvas | null {
  if (typeof document === "undefined") return null;
  return document.createElement("canvas");
}

/**
 * Three r163+ requires WebGL2. Probe before mounting React Three Fiber because
 * renderer creation happens in an async layout effect that React boundaries do
 * not catch reliably.
 */
export function detectWebGL2Support(
  createCanvas: CreateProbeCanvas = createBrowserProbeCanvas,
): boolean {
  try {
    const canvas = createCanvas();
    if (!canvas) return false;

    const context = canvas.getContext(
      "webgl2",
      WEBGL2_CONTEXT_ATTRIBUTES,
    ) as WebGL2RenderingContext | null;

    if (!context) return false;

    const supported = !context.isContextLost();
    if (supported) {
      try {
        context.getExtension?.("WEBGL_lose_context")?.loseContext();
      } catch {
        // Releasing the short-lived probe is an optimization, not a requirement.
      }
    }
    return supported;
  } catch {
    return false;
  }
}

/**
 * Width only changes render quality. It must not turn the hero into a flat
 * fallback after a mobile reload when the device supports WebGL2.
 */
export function shouldAttemptWebGL({
  presentation = "hero",
  saveData = false,
  slowConnection = false,
  compactViewport = false,
  constrainedDevice = false,
  constrainedCpu = false,
}: WebGLAttemptConditions): boolean {
  if (saveData || slowConnection) return false;
  if (constrainedDevice && constrainedCpu) return false;

  return !(
    presentation === "product" &&
    (compactViewport || constrainedDevice || constrainedCpu)
  );
}

export function createCachedWebGL2Check(
  detect: () => boolean = detectWebGL2Support,
  retryDelayMs = WEBGL2_RETRY_DELAY_MS,
  now: () => number = Date.now,
) {
  let cachedSupport = false;
  let lastFailureAt = Number.NEGATIVE_INFINITY;

  return () => {
    if (cachedSupport) return true;

    const checkedAt = now();
    if (checkedAt - lastFailureAt < retryDelayMs) return false;

    cachedSupport = detect();
    if (!cachedSupport) lastFailureAt = checkedAt;
    return cachedSupport;
  };
}

/** Cache success; throttle failures so one transient reload refusal can recover. */
export const canUseWebGL2 = createCachedWebGL2Check();
