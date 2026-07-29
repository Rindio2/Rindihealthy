"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { products } from "@/data/catalog";
import { calculateRecipeUnitPrice } from "@/lib/pricing";
import { useCartStore } from "@/stores/cart-store";

const questions = [
  {
    label: "Bạn thích độ cay thế nào?",
    options: ["Nhẹ", "Vừa", "Mạnh"],
  },
  {
    label: "Bạn nghiêng về vị nào?",
    options: ["Thiên chua", "Cân bằng", "Thiên ngọt"],
  },
  {
    label: "Bạn thường uống lúc nào?",
    options: ["Buổi sáng", "Giữa chiều", "Trước vận động"],
  },
];

export function QuickQuiz() {
  const [answers, setAnswers] = useState<string[]>([]);
  const addItem = useCartStore((state) => state.addItem);
  const step = answers.length;
  const resultSlug =
    answers[0] === "Mạnh"
      ? "original-fire"
      : answers[1] === "Thiên ngọt"
        ? "pineapple-glow"
        : answers[1] === "Thiên chua"
          ? "lemon-kick"
          : "golden-turmeric";
  const result = products.find((product) => product.slug === resultSlug)!;

  function choose(value: string) {
    setAnswers((current) => [...current, value]);
  }

  function addRecommendation() {
    const deliveryDate = new Date(Date.now() + 3 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    addItem({
      id: `${result.slug}-quiz`,
      productSlug: result.slug,
      productName: result.name,
      recipeName: `${result.name} · Quiz chọn`,
      ingredientSlugs: [],
      ingredientNames: [],
      spiceLevel: result.spiceLevel,
      sourLevel: answers[1] === "Thiên chua" ? 4 : 2,
      sweetLevel: answers[1] === "Thiên ngọt" ? 4 : 2,
      intensityLevel: answers[0] === "Mạnh" ? 5 : 3,
      liquidColor: result.liquidColor,
      bottleCount: 6,
      quantity: 1,
      deliveryType: "ONCE",
      deliveryDate,
      unitPrice: calculateRecipeUnitPrice({
        productSlug: result.slug,
        ingredientSlugs: [],
        bottleCount: 6,
        deliveryType: "ONCE",
      }),
    });
  }

  return (
    <div className="quiz-card">
      <div className="quiz-progress" aria-label={`Câu ${Math.min(step + 1, 3)} trên 3`}>
        {questions.map((_, index) => (
          <span key={index} className={index <= step ? "active" : ""} />
        ))}
      </div>
      {step < questions.length ? (
        <>
          <span className="eyebrow">Chọn nhanh cho tôi · 0{step + 1}/03</span>
          <h3>{questions[step].label}</h3>
          <div className="quiz-options">
            {questions[step].options.map((option) => (
              <button key={option} type="button" onClick={() => choose(option)}>
                {option} <ArrowRight size={17} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="quiz-result">
          <span className="quiz-check">
            <Check />
          </span>
          <span className="eyebrow">Công thức hợp gu bạn</span>
          <h3>{result.name}</h3>
          <p>
            {answers[0] === "Mạnh"
              ? "Vị gừng rõ nét, hợp nhịp uống bạn đã chọn."
              : "Cân bằng giữa độ sáng, độ cay và thời điểm bạn thường dùng."}
          </p>
          <div>
            <button className="button button-orange" type="button" onClick={addRecommendation}>
              Thêm gói 6 chai
            </button>
            <Link className="text-link" href={`/customize?base=${result.slug}`}>
              Điều chỉnh thêm
            </Link>
          </div>
          <button className="quiz-reset" type="button" onClick={() => setAnswers([])}>
            Làm lại quiz
          </button>
        </div>
      )}
    </div>
  );
}
