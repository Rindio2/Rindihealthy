import { apiError, apiSuccess } from "@/lib/http/api-response";
import { createOrderSchema } from "@/lib/validation/checkout";
import { orderService } from "@/server/services/order-service";

const attempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  current.count += 1;
  return current.count > 5;
}

export async function POST(request: Request) {
  const clientKey =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for") ??
    "local";
  if (isRateLimited(clientKey)) {
    return apiError("Bạn thao tác hơi nhanh. Vui lòng thử lại sau một phút.", 429);
  }

  const parsed = createOrderSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message ?? "Dữ liệu chưa hợp lệ.");
  }

  try {
    const order = await orderService.createOrder(
      parsed.data.checkout,
      parsed.data.items,
    );
    return apiSuccess(order, 201);
  } catch {
    return apiError("Không thể tạo đơn hàng lúc này. Vui lòng thử lại.", 500);
  }
}
