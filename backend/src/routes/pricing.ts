import { Router } from "express";
import { z } from "zod";
import { sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler } from "../lib/http/errors.js";
import { pricingService } from "../services/pricing-service.js";

const router = Router();
const slug = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const schema = z.object({
  productSlug: slug,
  ingredientSlugs: z.array(slug).max(5).refine((values) => new Set(values).size === values.length),
  bottleCount: z.number().int().min(1).max(30),
  deliveryType: z.literal("ONCE", {
    error: "Giao định kỳ chưa được hỗ trợ trong phiên bản này.",
  }),
});

const calculate = asyncHandler(async (req, res) => {
  const priced = await pricingService.priceRecipe(schema.parse(req.body));
  return sendSuccess(res, { unitPrice: priced.unitPrice });
});

router.post("/calculate", calculate);
router.post("/", calculate);

export default router;
