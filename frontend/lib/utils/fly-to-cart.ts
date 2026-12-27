export function flyCardToCart(card: HTMLElement | null) {
  if (
    typeof window === "undefined" ||
    !card ||
    typeof card.animate !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const cartIcon =
    document.querySelector<Element>("[data-cart-target] svg") ??
    document.querySelector<Element>("[data-cart-target]");
  const target = cartIcon?.getBoundingClientRect();
  if (!target?.width || !target.height) return;

  const { x, y, width, height } = card.getBoundingClientRect();
  if (!width || !height) return;

  const dx = target.x + target.width / 2 - (x + width / 2);
  const dy = target.y + target.height / 2 - (y + height / 2);

  const clone = card.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));

  const sourceCanvases = card.querySelectorAll("canvas");
  const cloneCanvases = clone.querySelectorAll("canvas");
  sourceCanvases.forEach((srcCanvas, idx) => {
    const destCanvas = cloneCanvases[idx];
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

  clone.classList.add("cart-flight");
  clone.classList.toggle(
    "cart-flight--compact",
    Boolean(card.closest(".products-section")),
  );
  clone.inert = true;
  clone.setAttribute("aria-hidden", "true");
  Object.assign(clone.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  clone.querySelectorAll("img").forEach((img) => {
    img.loading = "eager";
  });
  document.body.append(clone);

  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    clone.remove();
  };

  const flight = clone.animate(
    [
      { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
      {
        transform: `translate(${dx * 0.25}px, ${dy * 0.25 - 24}px) scale(.7)`,
        opacity: 0.95,
        offset: 0.32,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(.1)`, opacity: 0 },
    ],
    { duration: 840, easing: "cubic-bezier(.25,.35,.30,1)" },
  );

  const safetyTimer = window.setTimeout(remove, 1000);
  flight.onfinish = () => {
    window.clearTimeout(safetyTimer);
    remove();
  };
  flight.oncancel = () => {
    window.clearTimeout(safetyTimer);
    remove();
  };
}
