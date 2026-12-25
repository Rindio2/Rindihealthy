import { Router } from "express";
import { z } from "zod";
import { sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler, HttpError } from "../lib/http/errors.js";
import { catalogService } from "../services/catalog-service.js";

const router = Router();
const slugSchema = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return sendSuccess(res, await catalogService.listProducts());
  }),
);

router.get(
  "/:slug",
  asyncHandler(async (req, res) => {
    const product = await catalogService.getProduct(slugSchema.parse(req.params.slug));
    if (!product) throw new HttpError(404, "Không tìm thấy sản phẩm.");
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return sendSuccess(res, product);
  }),
);

export default router;

