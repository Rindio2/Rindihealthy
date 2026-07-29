import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/http/api-response";
import { calculateRecipeUnitPrice } from "@/lib/pricing";

const schema = z.object({
  productSlug: z.string().min(1),
  ingredientSlugs: z.array(z.string()).max(5),
  bottleCount: z.number().int().min(1).max(30),
  deliveryType: z.enum(["ONCE", "SUBSCRIPTION"]),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Cấu hình giá chưa hợp lệ.");
  try {
    return apiSuccess({
      unitPrice: calculateRecipeUnitPrice(parsed.data),
    });
  } catch {
    return apiError("Không thể tính giá cho cấu hình này.");
  }
}
