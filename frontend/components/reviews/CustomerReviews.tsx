"use client";

import { useEffect, useRef, useState } from "react";
import {
  Star,
  MessageSquareHeart,
  UserCheck,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Trash2,
  LogIn,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";
import type { Review } from "@/types/catalog";

export function CustomerReviews() {
  const { t, formatDate, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const successTimerRef = useRef<number | null>(null);

  const formulaOptions = language === "vi" ? [
    "Trải nghiệm chung",
    "Morning Spark (Gừng Cay)",
    "Lemon Kick (Chanh Gừng)",
    "Golden Turmeric (Nghệ Gừng)",
    "Pineapple Glow (Thơm Dứa)",
    "Công thức tự pha tại quầy",
  ] : [
    "Overall Experience",
    "Morning Spark (Ginger Kick)",
    "Lemon Kick (Lemon Ginger)",
    "Golden Turmeric (Turmeric Ginger)",
    "Pineapple Glow (Pineapple Ginger)",
    "Custom Blend from Lab",
  ];

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    averageRating: null as number | null,
    starCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Form states
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState("");
  const [recipeName, setRecipeName] = useState(formulaOptions[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchReviews = async () => {
    try {
      const res = await fetch("/api/reviews");
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.data) {
          setReviews(data.data.reviews || []);
          if (data.data.stats) {
            setStats(data.data.stats);
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const task = window.setTimeout(() => void fetchReviews(), 0);
    return () => {
      window.clearTimeout(task);
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          content: content.trim(),
          recipeName,
        }),
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        setSuccessMessage(
          language === "vi"
            ? "Cảm ơn bạn đã gửi đánh giá! Cảm nhận của bạn đã được ghi nhận."
            : "Thank you for your review! Your feedback has been posted."
        );
        setContent("");
        setRating(5);
        void fetchReviews();
        if (successTimerRef.current !== null) window.clearTimeout(successTimerRef.current);
        successTimerRef.current = window.setTimeout(() => setSuccessMessage(null), 4000);
      } else {
        setErrorMessage(
          data.error?.message ||
            (language === "vi"
              ? "Không thể gửi đánh giá lúc này."
              : "Unable to submit review at this time.")
        );
      }
    } catch {
      setErrorMessage(language === "vi" ? "Lỗi kết nối khi gửi đánh giá." : "Network error when submitting review.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!confirm(language === "vi" ? "Xác nhận xóa đánh giá này?" : "Confirm deleting this review?")) return;

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        void fetchReviews();
      }
    } catch {
      // ignore
    }
  };

  const getInitials = (name: string) => {
    if (!name) return "R";
    const parts = name.trim().split(" ");
    return parts[parts.length - 1][0].toUpperCase();
  };

  return (
    <section className="section reviews-section" id="reviews">
      <div className="section-heading split-heading">
        <div>
          <span className="eyebrow">
            {language === "vi" ? "Người thật · Gu thật" : "Real Community Reviews"}
          </span>
          <h2>
            {language === "vi"
              ? "Cảm nhận & Đánh giá từ khách hàng."
              : "Customer Feedback & Reviews."}
          </h2>
        </div>
        <div className="rating-summary">
          <strong>{stats.averageRating?.toFixed(1) ?? "—"}</strong>
          <span>
            <Star fill="currentColor" size={15} />{" "}
            {stats.total > 0
              ? (language === "vi"
                  ? `${stats.total} đánh giá từ khách hàng`
                  : `${stats.total} customer ratings`)
              : (language === "vi" ? "Đánh giá từ khách hàng" : "Customer ratings")}
          </span>
        </div>
      </div>

      {/* Review Form or Login Prompt Box */}
      <div className="review-action-card">
        {user ? (
          <form className="review-form" onSubmit={handleSubmit}>
            <div className="review-form-header">
              <div className="review-form-user">
                <div className="review-avatar-pill">
                  {getInitials(user.name)}
                </div>
                <div>
                  <strong>{user.name}</strong>
                  <span className="review-user-badge">
                    <UserCheck size={13} />{" "}
                    {language === "vi" ? "Khách hàng thành viên" : "Verified Member"}
                  </span>
                </div>
              </div>

              {/* Interactive Star Rating */}
              <div className="star-picker-wrapper">
                <span className="star-picker-label">
                  {language === "vi" ? "Mức độ hài lòng:" : "Satisfaction:"}
                </span>
                <div className="star-picker">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn ${
                        (hoverRating || rating) >= star ? "is-active" : ""
                      }`}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={language === "vi" ? `${star} sao` : `${star} stars`}
                      aria-pressed={rating === star}
                    >
                      <Star
                        size={22}
                        fill={
                          (hoverRating || rating) >= star
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>
                  ))}
                  <strong className="star-rating-number">{rating}/5</strong>
                </div>
              </div>
            </div>

            {/* Formula / Product Tag Selection */}
            <div className="review-formula-select">
              <label htmlFor="review-formula">
                {language === "vi" ? "Bạn đã thưởng thức:" : "You experienced:"}
              </label>
              <select
                id="review-formula"
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
              >
                {formulaOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Content Textarea */}
            <div className="review-textarea-wrapper">
              <textarea
                placeholder={
                  language === "vi"
                    ? "Chia sẻ cảm nhận thật của bạn về hương vị, độ cay ấm, độ chua ngọt và cảm giác sảng khoái sau khi uống..."
                    : "Share your honest thoughts about flavor notes, warming spice kick, sweetness balance, and morning boost..."
                }
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                maxLength={1000}
                required
              />
            </div>

            {/* Alerts */}
            {successMessage && (
              <div className="review-alert success">
                <CheckCircle2 size={16} />
                <span>{successMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="review-alert error">
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="review-form-footer">
              <span className="review-char-count">
                {content.length}/1000 {language === "vi" ? "ký tự" : "chars"}
              </span>
              <button
                type="submit"
                className="button button-dark button-submit-review"
                disabled={isSubmitting || !content.trim()}
              >
                {isSubmitting ? (
                  t.common.loading
                ) : (
                  <>
                    <Send size={15} /> {language === "vi" ? "Đăng cảm nhận" : "Submit Review"}
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="review-guest-box">
            <div className="guest-box-icon">
              <MessageSquareHeart size={32} />
            </div>
            <div className="guest-box-copy">
              <h3>
                {language === "vi"
                  ? "Bạn đã thưởng thức Ginger Shot của Rindi?"
                  : "Have you tried Rindi Ginger Shots?"}
              </h3>
              <p>
                {language === "vi"
                  ? "Đăng nhập tài khoản của bạn để chia sẻ hương vị, độ cay và cảm nhận sảng khoái cùng cộng đồng."
                  : "Sign in to your account to share your flavor rating and tasting notes with our community."}
              </p>
            </div>
            <button
              type="button"
              className="button button-dark"
              onClick={() => openAuthModal("login")}
            >
              <LogIn size={16} />
              {language === "vi" ? "Đăng nhập để đánh giá" : "Log in to review"}
            </button>
          </div>
        )}
      </div>

      {/* Reviews List */}
      <div className="reviews-track-container">
        {isLoading ? (
          <div className="reviews-loading">{t.common.loading}</div>
        ) : reviews.length === 0 ? (
          <div className="reviews-empty">
            <Sparkles size={28} />
            <p>
              {language === "vi"
                ? "Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ cảm nhận của bạn!"
                : "No reviews yet. Be the first to share your experience!"}
            </p>
          </div>
        ) : (
          <div className="reviews-track">
            {reviews.map((review) => (
              <article key={review.id} className="review-card">
                <div className="review-card-top">
                  <div className="stars" aria-label={`${review.rating} / 5`}>
                    {Array.from({ length: review.rating }).map((_, index) => (
                      <Star key={index} size={15} fill="currentColor" />
                    ))}
                  </div>
                  {user?.role === "ADMIN" && (
                    <button
                      type="button"
                      className="review-delete-btn"
                      onClick={() => handleDelete(review.id)}
                      title={language === "vi" ? "Xóa đánh giá (Admin)" : "Delete review (Admin)"}
                      aria-label={language === "vi" ? "Xóa đánh giá" : "Delete review"}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <blockquote>“{review.content}”</blockquote>

                <footer>
                  <div className="review-author-info">
                    <div className="review-author-avatar">
                      {getInitials(review.userName)}
                    </div>
                    <div className="review-author-meta">
                      <span className="review-author-name">
                        {review.userName}
                      </span>
                      {review.isVerified && (
                        <small className="review-verified-tag">
                          <UserCheck size={11} /> {language === "vi" ? "Đã xác thực" : "Verified"}
                        </small>
                      )}
                    </div>
                  </div>
                  <div className="review-recipe-meta">
                    <b>{review.recipeName}</b>
                    <time dateTime={review.createdAt}>
                      {formatDate(review.createdAt)}
                    </time>
                  </div>
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
