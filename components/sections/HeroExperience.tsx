"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowRight, FastForward } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BottleFallback } from "@/components/3d/BottleCanvas";

const BottleCanvas = dynamic(() => import("@/components/3d/BottleCanvas"), {
  ssr: false,
  loading: () => <BottleFallback />,
});

export function HeroExperience() {
  const section = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const liquidColor =
    progress > 0.56 ? "#E86A24" : progress > 0.3 ? "#F0A235" : "#F6B73C";

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !section.current
    ) {
      return;
    }

    let cleanup = () => {};
    void (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      const trigger = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.5,
        onUpdate: (self) => setProgress(self.progress),
      });
      const layers = gsap.utils.toArray<HTMLElement>("[data-parallax]");
      layers.forEach((layer, index) => {
        gsap.to(layer, {
          yPercent: index % 2 === 0 ? -55 : 42,
          rotate: index % 2 === 0 ? -12 : 15,
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });
      });
      cleanup = () => {
        trigger.kill();
        ScrollTrigger.getAll().forEach((item) => item.kill());
      };
    })();
    return () => cleanup();
  }, []);

  function skipIntro() {
    const next = document.querySelector("#moments");
    next?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      className="hero-experience"
      ref={section}
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        setPointer({
          x: (event.clientX / window.innerWidth - 0.5) * 2,
          y: (event.clientY / window.innerHeight - 0.5) * 2,
        });
      }}
    >
      <div className="hero-sticky">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-grain" aria-hidden="true" />
        <button className="skip-intro" type="button" onClick={skipIntro}>
          <FastForward size={15} /> Bỏ qua intro
        </button>

        <div
          className="hero-copy hero-copy-main"
          style={{ opacity: Math.max(0, 1 - progress * 4) }}
        >
          <span className="eyebrow">Ép lạnh · Pha theo gu · Giao tận tay</span>
          <h1>
            Đánh thức nguồn
            <br />
            năng lượng <em>tự nhiên.</em>
          </h1>
          <p>
            Ginger shot ép tươi, cá nhân hóa từ vị cay đến tên trên nhãn.
            Một nghi thức nhỏ cho ngày nhiều chuyển động.
          </p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/customize">
              Tạo shot của bạn <ArrowRight size={18} />
            </Link>
            <Link className="text-link" href="/products">
              Khám phá hương vị <ArrowDown size={17} />
            </Link>
          </div>
        </div>

        <div className="hero-stage-copy" aria-live="polite">
          <span className={progress > 0.17 && progress < 0.39 ? "active" : ""}>
            Ép tươi.
          </span>
          <span className={progress >= 0.39 && progress < 0.59 ? "active" : ""}>
            Cay vừa đủ.
          </span>
          <span className={progress >= 0.59 && progress < 0.78 ? "active" : ""}>
            Pha theo gu của bạn.
          </span>
        </div>

        <div
          className="hero-final-copy"
          style={{ opacity: Math.max(0, (progress - 0.78) * 5) }}
        >
          <span className="eyebrow">Công thức của riêng bạn</span>
          <h2>GINGER SPARK</h2>
          <Link className="button button-cream" href="/customize">
            Bắt đầu pha công thức <ArrowRight size={18} />
          </Link>
        </div>

        <div className="hero-canvas" aria-label="Mô hình 3D chai ginger shot">
          <BottleCanvas
            progress={progress}
            liquidColor={liquidColor}
            label={progress > 0.74 ? "GINGER SPARK" : "YOUR SPARK"}
            pointer={pointer}
          />
        </div>

        <div className="ingredient-orbit orbit-ginger" data-parallax aria-hidden="true">
          <span />
          GỪNG GIÀ
        </div>
        <div className="ingredient-orbit orbit-lemon" data-parallax aria-hidden="true">
          <span />
          CHANH VÀNG
        </div>
        <div className="ingredient-orbit orbit-turmeric" data-parallax aria-hidden="true">
          <span />
          NGHỆ TƯƠI
        </div>
        <div className="ingredient-orbit orbit-leaf" data-parallax aria-hidden="true">
          <span />
          LÁ BẠC HÀ
        </div>

        <div className="scroll-meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
          <b>SCROLL TO MIX</b>
        </div>
      </div>
    </section>
  );
}
