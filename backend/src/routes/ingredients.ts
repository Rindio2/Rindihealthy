import { Router } from "express";
import { sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler } from "../lib/http/errors.js";
import { catalogService } from "../services/catalog-service.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return sendSuccess(res, await catalogService.listIngredients());
  }),
);

export default router;

