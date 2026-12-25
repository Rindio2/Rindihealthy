import { describe, expect, it, vi } from "vitest";
import {
  createCachedWebGL2Check,
  detectWebGL2Support,
  shouldAttemptWebGL,
  WEBGL2_CONTEXT_ATTRIBUTES,
} from "@/components/3d/webgl-capability";

function createCanvasProbe(result: unknown) {
  const getContext = vi.fn().mockReturnValue(result);
  return {
    canvas: { getContext } as unknown as HTMLCanvasElement,
    getContext,
  };
}

describe("WebGL2 capability", () => {
  it("returns false when no browser canvas exists", () => {
    expect(detectWebGL2Support(() => null)).toBe(false);
  });

  it("returns false when WebGL2 context creation is refused", () => {
    const { canvas, getContext } = createCanvasProbe(null);

    expect(detectWebGL2Support(() => canvas)).toBe(false);
    expect(getContext).toHaveBeenCalledOnce();
    expect(getContext).toHaveBeenCalledWith(
      "webgl2",
      WEBGL2_CONTEXT_ATTRIBUTES,
    );
  });

  it("returns false instead of throwing when the browser probe fails", () => {
    expect(
      detectWebGL2Support(() => {
        throw new Error("GPU process unavailable");
      }),
    ).toBe(false);
  });

  it("returns false for a context that is already lost", () => {
    const { canvas } = createCanvasProbe({ isContextLost: () => true });

    expect(detectWebGL2Support(() => canvas)).toBe(false);
  });

  it("returns true for a healthy WebGL2 context", () => {
    const loseContext = vi.fn();
    const getExtension = vi.fn().mockReturnValue({ loseContext });
    const { canvas } = createCanvasProbe({
      isContextLost: () => false,
      getExtension,
    });

    expect(detectWebGL2Support(() => canvas)).toBe(true);
    expect(getExtension).toHaveBeenCalledWith("WEBGL_lose_context");
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it("throttles a refusal, then retries after the cooldown", () => {
    let currentTime = 0;
    const detect = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    const canUseWebGL2 = createCachedWebGL2Check(
      detect,
      1_000,
      () => currentTime,
    );

    expect(canUseWebGL2()).toBe(false);
    expect(canUseWebGL2()).toBe(false);
    expect(detect).toHaveBeenCalledOnce();

    currentTime = 1_000;
    expect(canUseWebGL2()).toBe(true);
    expect(canUseWebGL2()).toBe(true);
    expect(detect).toHaveBeenCalledTimes(2);
  });

  it("allows a WebGL2-capable mobile hero after a cold reload", () => {
    expect(
      shouldAttemptWebGL({
        presentation: "hero",
        compactViewport: true,
      }),
    ).toBe(true);
  });

  it("keeps compact product previews and constrained networks lightweight", () => {
    expect(
      shouldAttemptWebGL({
        presentation: "product",
        compactViewport: true,
      }),
    ).toBe(false);
    expect(shouldAttemptWebGL({ presentation: "hero", saveData: true })).toBe(
      false,
    );
    expect(
      shouldAttemptWebGL({ presentation: "hero", slowConnection: true }),
    ).toBe(false);
  });
});
