"use client";

import Image from "next/image";
import { Check, ChevronLeft, ChevronRight, Leaf } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { useTranslation } from "@/lib/i18n";
import type { Ingredient } from "@/types/catalog";

type IngredientShowcaseProps = {
  ingredients: Ingredient[];
};

type ShowcaseState = {
  centeredId: string | null;
};

type ShowcaseAction =
  | { type: "sync"; ids: string[] }
  | { type: "navigate"; id: string };

type CoverflowStyle = CSSProperties & {
  "--ingredient-accent": string;
  "--coverflow-x": string;
  "--coverflow-z": string;
  "--coverflow-rotate-y": string;
  "--coverflow-rotate-z": string;
  "--coverflow-scale": number;
  "--coverflow-opacity": number;
};

const MAX_VISIBLE_DISTANCE = 2;
const SWIPE_THRESHOLD = 42;

function showcaseReducer(
  state: ShowcaseState,
  action: ShowcaseAction,
): ShowcaseState {
  switch (action.type) {
    case "sync": {
      if (!action.ids.length) {
        return state.centeredId === null ? state : { centeredId: null };
      }

      if (state.centeredId && action.ids.includes(state.centeredId)) {
        return state;
      }

      return { centeredId: action.ids[0] };
    }
    case "navigate":
      return state.centeredId === action.id
        ? state
        : { centeredId: action.id };
  }
}

function getRelativeIndex(index: number, activeIndex: number, length: number) {
  let relativeIndex = index - activeIndex;

  if (relativeIndex > length / 2) relativeIndex -= length;
  if (relativeIndex < -length / 2) relativeIndex += length;

  return relativeIndex;
}

export function IngredientShowcase({ ingredients }: IngredientShowcaseProps) {
  const { t, language } = useTranslation();
  const activeIngredients = useMemo(
    () => ingredients.filter((ingredient) => ingredient.isActive),
    [ingredients],
  );
  const activeIds = useMemo(
    () => activeIngredients.map((ingredient) => ingredient.id),
    [activeIngredients],
  );
  const [state, dispatch] = useReducer(showcaseReducer, {
    centeredId: activeIngredients[0]?.id ?? null,
  });
  const detailRef = useRef<HTMLElement>(null);
  const detailTitleRef = useRef<HTMLHeadingElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);

  const exactCenteredIngredient =
    activeIngredients.find(
      (ingredient) => ingredient.id === state.centeredId,
    ) ?? null;
  const centeredIngredient =
    exactCenteredIngredient ??
    activeIngredients[0] ??
    null;
  const activeIndex = centeredIngredient
    ? activeIngredients.findIndex(
        (ingredient) => ingredient.id === centeredIngredient.id,
      )
    : -1;
  useEffect(() => {
    dispatch({ type: "sync", ids: activeIds });
  }, [activeIds]);

  useEffect(
    () => () => {
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
      }
    },
    [],
  );

  const moveToIndex = useCallback(
    (nextIndex: number, moveFocus: boolean) => {
      if (!activeIngredients.length) return;

      const normalizedIndex =
        ((nextIndex % activeIngredients.length) + activeIngredients.length) %
        activeIngredients.length;
      const nextIngredient = activeIngredients[normalizedIndex];

      dispatch({ type: "navigate", id: nextIngredient.id });
      if (moveFocus) {
        window.requestAnimationFrame(() =>
          cardRefs.current.get(nextIngredient.id)?.focus(),
        );
      }
    },
    [activeIngredients],
  );

  const step = useCallback(
    (direction: number, moveFocus: boolean) => {
      if (activeIndex < 0 || activeIngredients.length < 2) return;
      moveToIndex(activeIndex + direction, moveFocus);
    },
    [activeIndex, activeIngredients.length, moveToIndex],
  );

  function handleCarouselKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveToIndex(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      moveToIndex(activeIngredients.length - 1, true);
    }
  }

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStartRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (
      Math.abs(deltaX) < SWIPE_THRESHOLD ||
      Math.abs(deltaX) <= Math.abs(deltaY)
    ) {
      return;
    }

    suppressClickRef.current = true;
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
    }
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressClickTimerRef.current = null;
    }, 0);
    step(deltaX < 0 ? 1 : -1, false);
  }

  if (!activeIngredients.length || !centeredIngredient) return null;

  return (
    <section
      className="section ingredient-section"
      id="ingredients"
      aria-labelledby="ingredient-heading"
      ref={sectionRef}
    >
      <div className="ingredient-header">
        <div className="ingredient-header-copy">
          <span className="eyebrow gray">{t.home.hero.naturalIngredients}</span>
          <h2 id="ingredient-heading">
            {language === "vi" ? (
              <>
                Những gì tạo nên <em>Ginger Shot</em>
              </>
            ) : (
              <>
                What Powers our <em>Ginger Shot</em>
              </>
            )}
          </h2>
          <p>
            {language === "vi"
              ? "Lướt qua bộ sưu tập để xem câu chuyện, hương vị cùng toàn bộ công dụng nổi bật của từng thành phần thiên nhiên."
              : "Explore our collection of fresh, cold-pressed botanical ingredients and their natural functional benefits."}
          </p>
        </div>
        <div className="ingredient-header-mark" aria-hidden="true">
          <Leaf size={48} strokeWidth={1.15} />
          <div className="ingredient-header-mark-copy">
            <strong>10+</strong>
            <br aria-hidden="true" />
            <span>{language === "vi" ? "Nguyên liệu" : "Botanicals"}</span>
          </div>
        </div>
      </div>

      <div className="ingredient-picker">
        <div
          className="ingredient-coverflow"
          role="region"
          aria-roledescription="carousel"
          aria-label={t.products.ingredientsTitle}
          aria-describedby="ingredient-coverflow-hint"
        >
          <div
            className="ingredient-coverflow-viewport"
            onKeyDown={handleCarouselKeyDown}
            onTouchCancel={() => {
              touchStartRef.current = null;
            }}
            onTouchEnd={handleTouchEnd}
            onTouchStart={handleTouchStart}
          >
            <div className="ingredient-coverflow-track">
              {activeIngredients.map((ingredient, index) => {
                const relativeIndex = getRelativeIndex(
                  index,
                  activeIndex,
                  activeIngredients.length,
                );
                const distance = Math.abs(relativeIndex);
                const isVisible = distance <= MAX_VISIBLE_DISTANCE;
                const isActive = relativeIndex === 0;
                const scale = Math.max(0.54, 1 - distance * 0.16);
                const ingredientStyle = {
                  "--ingredient-accent": ingredient.accent,
                  "--coverflow-x": `${relativeIndex * 72}%`,
                  "--coverflow-z": `${distance * -230}px`,
                  "--coverflow-rotate-y": `${relativeIndex * -12}deg`,
                  "--coverflow-rotate-z": `${relativeIndex * 7}deg`,
                  "--coverflow-scale": scale,
                  "--coverflow-opacity": isVisible
                    ? isActive
                      ? 1
                      : 0.68
                    : 0,
                  zIndex: 10 - distance,
                } as CoverflowStyle;

                return (
                  <button
                    aria-controls="ingredient-detail"
                    aria-current={isActive ? "true" : undefined}
                    aria-hidden={isVisible ? undefined : true}
                    aria-label={`${t.common.viewDetails} ${ingredient.name}`}
                    className={`ingredient-coverflow-card${isActive ? " is-active" : ""}${isVisible ? "" : " is-hidden"}`}
                    data-distance={distance}
                    key={ingredient.id}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      moveToIndex(index, true);
                    }}
                    ref={(node) => {
                      if (node) cardRefs.current.set(ingredient.id, node);
                      else cardRefs.current.delete(ingredient.id);
                    }}
                    style={ingredientStyle}
                    tabIndex={isActive ? 0 : -1}
                    type="button"
                  >
                    <span
                      className="ingredient-coverflow-media"
                      aria-hidden="true"
                    >
                      <i />
                      <Image
                        src={ingredient.imageUrl}
                        alt=""
                        decoding="async"
                        draggable={false}
                        width={720}
                        height={720}
                        sizes="(max-width: 560px) 76vw, (max-width: 820px) 68vw, 390px"
                        loading={distance <= 1 ? "eager" : "lazy"}
                      />
                      <span className="ingredient-coverflow-shade" />
                    </span>
                    <span className="ingredient-coverflow-name">
                      {ingredient.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="ingredient-coverflow-controls"
            role="group"
            aria-label="Ingredient controls"
          >
            <button
              className="ingredient-coverflow-arrow"
              type="button"
              aria-label="Previous ingredient"
              disabled={activeIngredients.length < 2}
              onClick={() => step(-1, true)}
            >
              <ChevronLeft size={20} />
            </button>
            <span
              className="ingredient-coverflow-pagination"
              aria-hidden="true"
            >
              <strong>{String(activeIndex + 1).padStart(2, "0")}</strong>
              <i />
              {String(activeIngredients.length).padStart(2, "0")}
            </span>
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {centeredIngredient.name}, {activeIndex + 1} / {activeIngredients.length}
            </span>
            <button
              className="ingredient-coverflow-arrow"
              type="button"
              aria-label="Next ingredient"
              disabled={activeIngredients.length < 2}
              onClick={() => step(1, true)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
          <p
            className="ingredient-coverflow-hint"
            id="ingredient-coverflow-hint"
          >
            {language === "vi"
              ? "Vuốt, dùng phím mũi tên hoặc nhấp vào thẻ để xem chi tiết từng nguyên liệu"
              : "Swipe, use arrow keys, or click cards to view ingredient details"}
          </p>
        </div>

        <article
          key={centeredIngredient.id}
          className={`ingredient-inline-detail${
            centeredIngredient.benefits?.length ? " has-benefits" : ""
          }`}
          id="ingredient-detail"
          ref={detailRef}
          aria-labelledby="ingredient-detail-title"
          style={
            {
              "--ingredient-accent": centeredIngredient.accent,
            } as CSSProperties
          }
        >
          <div className="ingredient-inline-detail-summary">
            <span className="ingredient-inline-detail-kicker">
              {language === "vi" ? "Thành phần" : "Ingredient"} {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(activeIngredients.length).padStart(2, "0")}
            </span>
            <h3
              id="ingredient-detail-title"
              ref={detailTitleRef}
              tabIndex={-1}
            >
              {centeredIngredient.name}
            </h3>
            <p>{centeredIngredient.description}</p>
          </div>

          {!!centeredIngredient.benefits?.length && (
            <div className="ingredient-inline-detail-benefits">
              <strong>{language === "vi" ? "Công dụng & lợi ích" : "Key Benefits"}</strong>
              <ul>
                {centeredIngredient.benefits.map((benefit) => (
                  <li key={benefit}>
                    <span aria-hidden="true">
                      <Check size={14} strokeWidth={2.8} />
                    </span>
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
