import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../lib/auth/session.js";
import { sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler, HttpError } from "../lib/http/errors.js";
import { catalogService } from "../services/catalog-service.js";
import type { Review } from "../types/catalog.js";

const router = Router();
const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(3).max(1_000),
  recipeName: z.string().trim().min(1).max(100).optional(),
});

function toPublicReview(review: Review) {
  return {
    id: review.id,
    userName: review.userName,
    rating: review.rating,
    content: review.content,
    recipeName: review.recipeName,
    isVerified: review.isVerified,
    createdAt: review.createdAt,
  };
}

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const reviews = await catalogService.listReviews();
    const total = reviews.length;
    const sum = reviews.reduce((accumulator, review) => accumulator + review.rating, 0);
    const starCounts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const review of reviews) starCounts[review.rating as keyof typeof starCounts] += 1;
    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    return sendSuccess(res, {
      reviews: reviews.map((review) => toPublicReview(review)),
      stats: {
        total,
        averageRating: total > 0 ? Number((sum / total).toFixed(1)) : null,
        starCounts,
      },
    });
  }),
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = createReviewSchema.parse(req.body);
    const review = await catalogService.createReview({
      userId: req.user!.role === "CUSTOMER" ? req.user!.userId : undefined,
      userName: req.user!.name,
      rating: data.rating,
      content: data.content,
      recipeName: data.recipeName ?? "Đánh giá chung",
      isVerified: false,
    });
    return sendSuccess(res, toPublicReview(review), 201);
  }),
);

router.delete(
  "/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = z.string().trim().min(1).max(150).parse(req.params.id);
    const review = await catalogService.getReview(id);
    if (!review) throw new HttpError(404, "Không tìm thấy bình luận cần xóa.");
    if (req.user!.role !== "ADMIN" && review.userId !== req.user!.userId) {
      throw new HttpError(403, "Bạn không có quyền xóa bình luận này.");
    }
    await catalogService.deleteReview(id);
    return sendSuccess(res, { deleted: true });
  }),
);

export default router;
