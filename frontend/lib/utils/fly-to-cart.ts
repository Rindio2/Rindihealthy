const receiveTimers = new WeakMap<HTMLElement, number>();

export function triggerCartReceiveFeedback(targetEl: HTMLElement) {
  const prevTimer = receiveTimers.get(targetEl);
  if (prevTimer !== undefined) {
    window.clearTimeout(prevTimer);
  }

  targetEl.classList.remove("is-cart-receiving");
  // Force reflow so rapid consecutive clicks restart the bounce cleanly.
  void targetEl.offsetWidth;
  targetEl.classList.add("is-cart-receiving");

  const timer = window.setTimeout(() => {
    targetEl.classList.remove("is-cart-receiving");
    receiveTimers.delete(targetEl);
  }, 520);
  receiveTimers.set(targetEl, timer);
}

export function flyCardToCart(sourceEl: HTMLElement | null) {
  if (typeof window === "undefined" || !sourceEl) return;

  const targetEl = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!targetEl) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  if (reducedMotion || typeof sourceEl.animate !== "function") {
    triggerCartReceiveFeedback(targetEl);
    return;
  }

  const sourceRect = sourceEl.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();
  if (
    sourceRect.width === 0 ||
    sourceRect.height === 0 ||
    targetRect.width === 0 ||
    targetRect.height === 0
  ) {
    triggerCartReceiveFeedback(targetEl);
    return;
  }

  sourceEl.classList.remove("is-flying-source");
  void sourceEl.offsetWidth;
  sourceEl.classList.add("is-flying-source");
  window.setTimeout(() => {
    sourceEl.classList.remove("is-flying-source");
  }, 260);

  const ghost = sourceEl.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("id");
  ghost.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));

  const sourceCanvases = sourceEl.querySelectorAll("canvas");
  const ghostCanvases = ghost.querySelectorAll("canvas");
  sourceCanvases.forEach((srcCanvas, idx) => {
    const destCanvas = ghostCanvases[idx];
    if (!destCanvas) return;
    try {
      destCanvas.width = srcCanvas.width;
      destCanvas.height = srcCanvas.height;
      const ctx = destCanvas.getContext("2d");
      ctx?.drawImage(srcCanvas, 0, 0);
    } catch {
      // Ignore tainted or unavailable canvas bitmaps.
    }
  });

  ghost.classList.add("cart-fly-ghost");
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  ghost.style.left = `${sourceRect.left}px`;
  ghost.style.top = `${sourceRect.top}px`;
  ghost.style.width = `${sourceRect.width}px`;
  ghost.style.height = `${sourceRect.height}px`;
  ghost.style.pointerEvents = "none";

  document.body.appendChild(ghost);

  const sx = sourceRect.left + sourceRect.width / 2;
  const sy = sourceRect.top + sourceRect.height / 2;
  const tx = targetRect.left + targetRect.width / 2;
  const ty = targetRect.top + targetRect.height / 2;
  const dx = tx - sx;
  const dy = ty - sy;
  const midX = dx * 0.46;
  const midY =
    Math.min(dy * 0.45, dy * 0.25) -
    Math.min(110, Math.max(48, Math.abs(dx) * 0.16));
  const tilt = dx >= 0 ? 7 : -7;

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    ghost.remove();
  };

  const receiveTimer = window.setTimeout(() => {
    triggerCartReceiveFeedback(targetEl);
  }, 560);

  const anim = ghost.animate(
    [
      {
        offset: 0,
        transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)",
        opacity: 1,
        borderRadius: "20px",
      },
      {
        offset: 0.16,
        transform: `translate3d(0, -10px, 0) scale(0.92) rotate(${tilt * 0.3}deg)`,
        opacity: 0.98,
        borderRadius: "24px",
      },
      {
        offset: 0.56,
        transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.42) rotate(${tilt}deg)`,
        opacity: 0.92,
        borderRadius: "36px",
      },
      {
        offset: 0.88,
        transform: `translate3d(${dx * 0.94}px, ${dy * 0.94}px, 0) scale(0.15) rotate(${tilt * 0.3}deg)`,
        opacity: 0.72,
        borderRadius: "56px",
      },
      {
        offset: 1,
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.06) rotate(0deg)`,
        opacity: 0,
        borderRadius: "999px",
      },
    ],
    {
      duration: 680,
      easing: "cubic-bezier(0.22, 0.82, 0.25, 1)",
      fill: "forwards",
    },
  );

  const safetyTimer = window.setTimeout(() => {
    window.clearTimeout(receiveTimer);
    cleanup();
  }, 900);

  anim.onfinish = () => {
    window.clearTimeout(safetyTimer);
    cleanup();
  };
  anim.oncancel = () => {
    window.clearTimeout(safetyTimer);
    cleanup();
  };
}
