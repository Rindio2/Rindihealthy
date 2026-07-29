import { z } from "zod";
import { discountCodes } from "@/data/catalog";
import { apiError, apiSuccess } from "@/lib/http/api-response";

const schema = z.object({
  code: z.string().trim().min(1).max(30),
  subtotal: z.number().int().nonnegative(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Mã giảm giá chưa hợp lệ.");

  const code = parsed.data.code.toUpperCase();
  const discount =
    code === discountCodes.GINGER10.code
      ? discountCodes.GINGER10
      : undefined;

  if (!discount?.isActive) return apiError("Mã giảm giá không tồn tại.", 404);
  if (parsed.data.subtotal < discount.minimumOrder) {
    return apiError("Đơn hàng chưa đạt giá trị tối thiểu 300.000₫.");
  }
  return apiSuccess({
    code: discount.code,
    amount: Math.round((parsed.data.subtotal * discount.value) / 100),
  });
}
