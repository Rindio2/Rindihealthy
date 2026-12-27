const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

let scrollLockCount = 0;
let previousBodyOverflow = "";

function acquireBodyScrollLock() {
  if (scrollLockCount === 0) {
    previousBodyOverflow =
      document.body.style.overflow === "hidden"
        ? ""
        : document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }

  scrollLockCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);

    if (scrollLockCount === 0) {
      document.body.style.overflow = previousBodyOverflow;
    }
  };
}

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      element.getAttribute("aria-hidden") !== "true" &&
      element.getClientRects().length > 0,
  );
}

type FocusTrapOptions = {
  container: HTMLElement;
  initialFocus?: HTMLElement | null;
  onEscape: () => void;
};

export function activateFocusTrap({
  container,
  initialFocus,
  onEscape,
}: FocusTrapOptions) {
  const previousActiveElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const releaseScrollLock = acquireBodyScrollLock();

  const focusFrame = window.requestAnimationFrame(() => {
    const firstFocusable = getFocusableElements(container)[0];
    (initialFocus ?? firstFocusable ?? container).focus();
  });

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      onEscape();
      return;
    }

    if (event.key !== "Tab") return;

    const focusableElements = getFocusableElements(container);
    if (!focusableElements.length) {
      event.preventDefault();
      container.focus();
      return;
    }

    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements.at(-1) ?? firstFocusable;
    const activeElement = document.activeElement;

    if (
      event.shiftKey &&
      (activeElement === firstFocusable || !container.contains(activeElement))
    ) {
      event.preventDefault();
      lastFocusable.focus();
    } else if (
      !event.shiftKey &&
      (activeElement === lastFocusable || !container.contains(activeElement))
    ) {
      event.preventDefault();
      firstFocusable.focus();
    }
  }

  document.addEventListener("keydown", handleKeyDown);

  return () => {
    window.cancelAnimationFrame(focusFrame);
    document.removeEventListener("keydown", handleKeyDown);
    releaseScrollLock();

    if (
      previousActiveElement &&
      previousActiveElement.isConnected &&
      !previousActiveElement.hasAttribute("disabled")
    ) {
      previousActiveElement.focus();
    }
  };
}
