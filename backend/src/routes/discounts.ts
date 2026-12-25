import { Router } from "express";
import { z } from "zod";
import { sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler } from "../lib/http/errors.js";
import { pricingService } from "../services/pricing-service.js";

const router = Router();
const schema = z.object({
  code: z.string().trim().min(1).max(30),
  subtotal: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

router.post(
  "/validate",
  asyncHandler(async (req, res) => {
    const data = schema.parse(req.body);
    return sendSuccess(res, await pricingService.validateDiscount(data.code, data.subtotal));
  }),
);

export default router;

