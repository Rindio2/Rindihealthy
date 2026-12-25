"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, FastForward } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DeferredBottleCanvas } from "@/components/3d/DeferredBottleCanvas";
import { useTranslation } from "@/lib/i18n";

type MobilePinState = "before" | "pinned" | "after";

function smoothStep(value: number, start: number, end: number) {
  const normalized = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return normalized * normalized * (3 - 2 * normalized);
}

export function HeroExperience() {
  const { t, language } = useTranslation();
  const section = useRef<HTMLElement>(null);
  const stickyFrame = useRef<HTMLDivElement>(null);
  const scrollFrame = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [mobilePinState, setMobilePinState] =
    useState<MobilePinState>("before");
  const liquidColor =
    progress > 0.56 ? "#CA8A04" : progress > 0.3 ? "#E67E22" : "#D97706";
  const bottleLiftIn = smoothStep(progress, 0, 0.28);
  const bottleFinalLift = smoothStep(progress, 0.7, 0.84);
  const mobileBottleRestOffset = 4 * (1 - bottleLiftIn);
  const mobileBottleOffset =
    mobileBottleRestOffset - 27 * bottleLiftIn - 3 * bottleFinalLift;

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !section.current
    ) {
      return;
    }

    const mobilePortrait = window.matchMedia(
      "(max-width: 640px) and (orientation: portrait)",
    );
    const visualViewport = window.visualViewport;

    const updateHero = () => {
      scrollFrame.current = null;
      const currentSection = section.current;
      if (!currentSection) return;

      const viewportHeight =
        stickyFrame.current?.getBoundingClientRect().height ??
        visualViewport?.height ??
        window.innerHeight;
      const bounds = currentSection.getBoundingClientRect();
      const scrollDistance = Math.max(1, bounds.height - viewportHeight);
      const nextProgress = Math.max(
        0,
        Math.min(1, -bounds.top / scrollDistance),
      );

      setProgress((current) =>
        Math.abs(current - nextProgress) < 0.0005 ? current : nextProgress,
      );

      let nextPinState: MobilePinState = "before";
      if (mobilePortrait.matches) {
        if (bounds.top <= 0 && bounds.bottom > viewportHeight) {
          nextPinState = "pinned";
        } else if (bounds.bottom <= viewportHeight) {
          nextPinState = "after";
        }
      }
      setMobilePinState((current) =>
        current === nextPinState ? current : nextPinState,
      );
    };

    const scheduleUpdate = () => {
      if (scrollFrame.current !== null) return;
      scrollFrame.current = window.requestAnimationFrame(updateHero);
    };

    updateHero();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    mobilePortrait.addEventListener("change", scheduleUpdate);
    visualViewport?.addEventListener("resize", scheduleUpdate, { passive: true });
    visualViewport?.addEventListener("scroll", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      mobilePortrait.removeEventListener("change", scheduleUpdate);
      visualViewport?.removeEventListener("resize", scheduleUpdate);
      visualViewport?.removeEventListener("scroll", scheduleUpdate);
      if (scrollFrame.current !== null) {
        window.cancelAnimationFrame(scrollFrame.current);
      }
    };
  }, []);

  function skipIntro() {
    const next = document.querySelector("#ingredients");
    next?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      className="hero-experience"
      ref={section}
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        pointerRef.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pointerRef.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
      }}
    >
      <div
        className={`hero-sticky hero-mobile-${mobilePinState}`}
        ref={stickyFrame}
      >
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-grain" aria-hidden="true" />
        <button className="skip-intro" type="button" onClick={skipIntro}>
          <FastForward size={15} /> {language === "vi" ? "Bỏ qua intro" : "Skip intro"}
        </button>

        <div
          className="hero-copy hero-copy-main"
          style={{
            opacity: Math.max(0, 1 - progress * 4),
            "--hero-copy-shift": `${progress * 100}px`,
            pointerEvents: progress > 0.2 ? "none" : "auto",
          } as CSSProperties}
        >
          <span className="eyebrow">{t.home.hero.badge}</span>
          <h1>
            {t.home.hero.titleLine1}
            <br />
            {t.home.hero.titleLine2} <em>{t.home.hero.titleHighlight}</em>
          </h1>
          <p>{t.home.hero.description}</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/customize">
              {t.home.hero.ctaCustomize} <ArrowRight size={18} />
            </Link>
            <Link className="text-link" href="/products">
              {t.home.hero.ctaExplore} <ArrowDown size={17} />
            </Link>
          </div>
        </div>

        <div className="hero-stage-copy" aria-hidden="true">
          <span className={progress > 0.17 && progress < 0.39 ? "active" : ""}>
            {t.home.hero.freshColdPressed}
          </span>
          <span className={progress >= 0.39 && progress < 0.59 ? "active" : ""}>
            {t.home.hero.naturalIngredients}
          </span>
          <span className={progress >= 0.59 && progress < 0.78 ? "active" : ""}>
            {t.home.hero.fastDelivery}
          </span>
        </div>

        <div
          className="hero-final-copy"
          style={{ opacity: Math.max(0, (progress - 0.78) * 5) }}
        >
          <span className="eyebrow">{t.customizer.customLabel}</span>
          <h2>GINGER SPARK</h2>
          <Link className="button button-cream" href="/customize">
            {t.home.customizerTeaser.cta} <ArrowRight size={18} />
          </Link>
        </div>

        <div
          className="hero-canvas"
          aria-hidden="true"
          style={
            {
              "--hero-mobile-bottle-offset": `${mobileBottleOffset}dvh`,
            } as CSSProperties
          }
        >
          <DeferredBottleCanvas
            progress={progress}
            liquidColor={liquidColor}
            label="RINDI HEALTHY"
            pointerRef={pointerRef}
            centerOnMobile
            onlyWhenVisible
          />
        </div>

        <div className="scroll-meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
          <b>{language === "vi" ? "CUỘN ĐỂ KHÁM PHÁ" : "SCROLL TO EXPLORE"}</b>
        </div>
      </div>
    </section>
  );
}
