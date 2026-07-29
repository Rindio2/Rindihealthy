import { apiError, apiSuccess } from "@/lib/http/api-response";
import { orderService } from "@/server/services/order-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  if (!/^GS\d{6}-[A-Z0-9]{4}$/.test(code)) {
    return apiError("Mã đơn hàng chưa hợp lệ.");
  }
  const order = await orderService.getOrder(code);
  return order ? apiSuccess(order) : apiError("Không tìm thấy đơn hàng.", 404);
}
