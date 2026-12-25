"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ExternalLink,
  Flame,
  HeartPulse,
  MoonStar,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { useTranslation } from "@/lib/i18n";

type WeekTab = "week1" | "week2" | "week3";

interface TimelineBenefit {
  label: string;
  text: string;
  icon: LucideIcon;
}

interface WeekData {
  id: WeekTab;
  tabTitle: string;
  tabSubtitle: string;
  accentColor: string;
  tintColor: string;
  title: string;
  description: string;
  benefits: TimelineBenefit[];
  researchUrl: string;
}

interface TimelineCopy {
  eyebrow: string;
  heading: string;
  tablistLabel: string;
  primaryAction: string;
  researchAction: string;
  disclaimer: string;
  weeks: WeekData[];
}

type TimelineStyle = CSSProperties & {
  "--timeline-accent": string;
  "--timeline-tint": string;
};

const vietnameseTimeline: TimelineCopy = {
  eyebrow: "Hành trình 21 ngày",
  heading: "Lợi ích của việc sử dụng hằng ngày",
  tablistLabel: "Chọn mốc thời gian sử dụng ginger shot",
  primaryAction: "Xem công thức ginger shot cho bạn",
  researchAction: "Đọc nghiên cứu y khoa về gừng",
  disclaimer:
    "Cảm nhận có thể khác nhau tùy cơ địa và lối sống. Ginger shot là thực phẩm, không thay thế thuốc hoặc tư vấn y khoa.",
  weeks: [
    {
      id: "week1",
      tabTitle: "Sau 1 tuần",
      tabSubtitle: "Mốc 01 – 07 ngày",
      accentColor: "#2f9e5b",
      tintColor: "#eef8f0",
      title: "KÍCH HOẠT HỆ TIÊU HÓA & LÀM ẤM TOÀN THÂN",
      description:
        "Giai đoạn khởi động làm quen, gingerol trong gừng bắt đầu kích thích các enzym tiêu hóa và tuần hoàn máu.",
      benefits: [
        {
          label: "Hệ tiêu hóa",
          text: "Giảm nhanh cảm giác đầy hơi, chướng bụng khó tiêu và giảm ợ hơi sau các bữa ăn nhiều dầu mỡ.",
          icon: Activity,
        },
        {
          label: "Thân nhiệt & Tuần hoàn",
          text: "Cơ thể ấm lên nhanh chóng vào buổi sáng, giảm cảm giác ớn lạnh ở bàn tay/bàn chân.",
          icon: Flame,
        },
        {
          label: "Năng lượng",
          text: "Khởi đầu ngày mới tỉnh táo tức thì, giảm uể oải mà không cần lạm dụng caffeine.",
          icon: Zap,
        },
      ],
      researchUrl: "https://www.nccih.nih.gov/health/ginger",
    },
    {
      id: "week2",
      tabTitle: "Sau 2 tuần",
      tabSubtitle: "Mốc 08 – 14 ngày",
      accentColor: "#e99a25",
      tintColor: "#fff6e9",
      title: "THANH LỌC, GIẢM KHÁNG VIÊM & CẢI THIỆN MÙI CƠ THỂ",
      description:
        "Gừng phối hợp cùng chanh/nghệ giúp kháng khuẩn đường ruột, hỗ trợ đào thải độc tố tự nhiên qua bài tiết.",
      benefits: [
        {
          label: "Mùi cơ thể & Hơi thở",
          text: "Giảm mùi hôi miệng buổi sáng và hạn chế mùi mồ hôi cơ thể nhờ đường ruột sạch hơn và tính kháng khuẩn tự nhiên.",
          icon: Sparkles,
        },
        {
          label: "Cơ khớp & Kháng viêm",
          text: "Giảm nhức mỏi cơ bắp sau vận động hoặc giảm cảm giác ê ẩm người sau khi ngủ dậy.",
          icon: HeartPulse,
        },
        {
          label: "Kiểm soát thèm ngọt",
          text: "Ổn định đường huyết sau ăn, giảm cảm giác thèm ăn vặt giữa buổi.",
          icon: Scale,
        },
      ],
      researchUrl: "https://www.nccih.nih.gov/health/ginger",
    },
    {
      id: "week3",
      tabTitle: "Sau 3 tuần",
      tabSubtitle: "Mốc 15 – 21+ ngày",
      accentColor: "#318cc0",
      tintColor: "#edf7fc",
      title: "CỦNG CỐ HỆ MIỄN DỊCH & DUY TRÌ NĂNG LƯỢNG BỀN VỮNG",
      description:
        "Hình thành tấm khiên đề kháng tự nhiên, cân bằng hệ vi sinh đường ruột và cải thiện sắc diện.",
      benefits: [
        {
          label: "Miễn dịch tự nhiên",
          text: "Giảm hẳn tần suất mắc bệnh vặt (cảm cúm, nghẹt mũi, viêm họng khi thay đổi thời tiết).",
          icon: ShieldCheck,
        },
        {
          label: "Làn da & Sắc diện",
          text: "Da dẻ sáng khỏe, giảm các nốt viêm mụn do nhiệt độc và cải thiện tuần hoàn dưới da.",
          icon: Sun,
        },
        {
          label: "Lối sống & Thể trạng",
          text: "Cơ thể nhẹ nhõm, giấc ngủ sâu hơn và duy trì trạng thái sảng khoái suốt cả ngày.",
          icon: MoonStar,
        },
      ],
      researchUrl: "https://pubmed.ncbi.nlm.nih.gov/41123858/",
    },
  ],
};

const englishTimeline: TimelineCopy = {
  eyebrow: "Your 21-day wellness timeline",
  heading: "What to expect with daily ginger shots",
  tablistLabel: "Choose a ginger shot timeline milestone",
  primaryAction: "Find your ginger shot recipe",
  researchAction: "Read the ginger research",
  disclaimer:
    "Experiences vary with individual health and lifestyle. Ginger shots are food, not a replacement for medicine or professional medical advice.",
  weeks: [
    {
      id: "week1",
      tabTitle: "After 1 week",
      tabSubtitle: "Days 01 – 07",
      accentColor: "#2f9e5b",
      tintColor: "#eef8f0",
      title: "ACTIVATE DIGESTION & WARM THE BODY",
      description:
        "During this introductory stage, gingerol in ginger begins supporting digestive enzymes and healthy circulation.",
      benefits: [
        {
          label: "Digestion",
          text: "Feel less bloated and heavy after rich or oily meals, with more comfortable digestion.",
          icon: Activity,
        },
        {
          label: "Warmth & Circulation",
          text: "Feel warmer in the morning, especially in hands and feet that usually feel cold.",
          icon: Flame,
        },
        {
          label: "Energy",
          text: "Start the day feeling more alert and less sluggish without relying too heavily on caffeine.",
          icon: Zap,
        },
      ],
      researchUrl: "https://www.nccih.nih.gov/health/ginger",
    },
    {
      id: "week2",
      tabTitle: "After 2 weeks",
      tabSubtitle: "Days 08 – 14",
      accentColor: "#e99a25",
      tintColor: "#fff6e9",
      title: "RESET, SUPPORT INFLAMMATION RESPONSE & FEEL FRESHER",
      description:
        "Ginger paired with lemon or turmeric supports a balanced gut and the body's natural elimination processes.",
      benefits: [
        {
          label: "Freshness & Breath",
          text: "A balanced morning routine may help you feel fresher and support naturally cleaner breath.",
          icon: Sparkles,
        },
        {
          label: "Muscles & Joints",
          text: "Support post-workout recovery and ease the stiff, achy feeling that can follow sleep.",
          icon: HeartPulse,
        },
        {
          label: "Craving Control",
          text: "A steadier eating routine can help reduce the urge to reach for sweet snacks between meals.",
          icon: Scale,
        },
      ],
      researchUrl: "https://www.nccih.nih.gov/health/ginger",
    },
    {
      id: "week3",
      tabTitle: "After 3 weeks",
      tabSubtitle: "Days 15 – 21+",
      accentColor: "#318cc0",
      tintColor: "#edf7fc",
      title: "STRENGTHEN DAILY RESILIENCE & SUSTAIN YOUR ENERGY",
      description:
        "A consistent routine supports natural resilience, gut balance, and a healthy-looking complexion.",
      benefits: [
        {
          label: "Natural Resilience",
          text: "Support the everyday immune routine that helps you stay well through seasonal changes.",
          icon: ShieldCheck,
        },
        {
          label: "Skin & Complexion",
          text: "Healthy circulation and daily hydration can help your complexion look brighter and more refreshed.",
          icon: Sun,
        },
        {
          label: "Lifestyle & Vitality",
          text: "Feel lighter, sleep more soundly, and maintain a refreshed feeling throughout the day.",
          icon: MoonStar,
        },
      ],
      researchUrl: "https://pubmed.ncbi.nlm.nih.gov/41123858/",
    },
  ],
};

function getTimelineStyle(week: WeekData): TimelineStyle {
  return {
    "--timeline-accent": week.accentColor,
    "--timeline-tint": week.tintColor,
  };
}

export function TimelineExpectations() {
  const { language } = useTranslation();
  const [selectedTab, setSelectedTab] = useState<WeekTab>("week1");
  const copy = language === "vi" ? vietnameseTimeline : englishTimeline;
  const currentData =
    copy.weeks.find((item) => item.id === selectedTab) ?? copy.weeks[0];

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % copy.weeks.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + copy.weeks.length) % copy.weeks.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = copy.weeks.length - 1;
    }

    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextWeek = copy.weeks[nextIndex];
    setSelectedTab(nextWeek.id);
    requestAnimationFrame(() => {
      document.getElementById(`timeline-tab-${nextWeek.id}`)?.focus();
    });
  };

  return (
    <section
      className="section timeline-full-section"
      id="timeline-benefits"
      aria-labelledby="timeline-heading"
    >
      <div className="timeline-full-header">
        <span className="eyebrow gray">{copy.eyebrow}</span>
        <h2 id="timeline-heading">{copy.heading}</h2>
      </div>

      <div
        className="recommendation-card timeline-full-card"
        style={getTimelineStyle(currentData)}
      >
        <div
          className="recommendation-tabs timeline-tabs"
          role="tablist"
          aria-label={copy.tablistLabel}
        >
          {copy.weeks.map((week, index) => {
            const isSelected = week.id === selectedTab;

            return (
              <button
                key={week.id}
                id={`timeline-tab-${week.id}`}
                type="button"
                role="tab"
                aria-controls={`timeline-panel-${week.id}`}
                aria-selected={isSelected}
                aria-label={`${week.tabTitle}: ${week.tabSubtitle}`}
                tabIndex={isSelected ? 0 : -1}
                className={`recommendation-tab-btn ${isSelected ? "is-active" : ""}`}
                style={getTimelineStyle(week)}
                onClick={() => setSelectedTab(week.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <span className="tab-indicator" aria-hidden="true" />
                <span className="tab-content">
                  <strong>{week.tabTitle}</strong>
                  <small>{week.tabSubtitle}</small>
                </span>
              </button>
            );
          })}
        </div>

        <div
          key={currentData.id}
          id={`timeline-panel-${currentData.id}`}
          className="timeline-panel"
          role="tabpanel"
          aria-labelledby={`timeline-tab-${currentData.id}`}
          style={getTimelineStyle(currentData)}
        >
          <header className="timeline-panel-heading">
            <span>{currentData.tabSubtitle}</span>
            <h3>{currentData.title}</h3>
            <p>{currentData.description}</p>
          </header>

          <div className="timeline-benefits-grid">
            {currentData.benefits.map((benefit, index) => {
              const Icon = benefit.icon;

              return (
                <article className="timeline-benefit-card" key={benefit.label}>
                  <div className="timeline-benefit-topline">
                    <span className="timeline-benefit-icon" aria-hidden="true">
                      <Icon size={25} strokeWidth={1.8} />
                    </span>
                    <span className="timeline-benefit-number" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h4>{benefit.label}</h4>
                  <p>{benefit.text}</p>
                </article>
              );
            })}
          </div>

          <div className="timeline-actions">
            <Link className="button timeline-primary-action" href="/customize">
              {copy.primaryAction} <ArrowRight size={17} />
            </Link>
            <a
              href={currentData.researchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="button timeline-research-action"
            >
              {copy.researchAction} <ExternalLink size={16} />
            </a>
          </div>

          <p className="timeline-disclaimer">{copy.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}
