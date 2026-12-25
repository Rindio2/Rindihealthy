import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { getSessionFromRequest, requireAuth } from "../lib/auth/session.js";
import { sendError, sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler, HttpError } from "../lib/http/errors.js";
import { createOrderSchema, phonePattern } from "../lib/validation/checkout.js";
import { orderService } from "../services/order-service.js";
import { userRepository } from "../repositories/user-repository.js";
import type { OrderRecord } from "../types/order.js";

const router = Router();
const orderCodeSchema = z.string().trim().toUpperCase().regex(/^GS\d{6}-[A-Z0-9]{4,8}$/, "Mã đơn hàng chưa hợp lệ.");
const idempotencyKeySchema = z.string().uuid("Idempotency-Key phải là UUID hợp lệ.");
const guestPhoneSchema = z.string().trim().regex(phonePattern, "Số điện thoại chưa hợp lệ.");
const cancelSchema = z.object({
  reason: z.string().trim().min(3).max(500).default("Khách hàng yêu cầu huỷ đơn"),
  phone: guestPhoneSchema.optional(),
});

function secureStringEqual(left: string, right: string) {
  const leftHash = crypto.createHash("sha256").update(left).digest();
  const rightHash = crypto.createHash("sha256").update(right).digest();
  return crypto.timingSafeEqual(leftHash, rightHash);
}

function canAccessOrder(
  order: OrderRecord,
  session: ReturnType<typeof getSessionFromRequest>,
  guestPhone?: string,
) {
  if (session?.role === "ADMIN") return true;
  if (session && order.userId === session.userId) return true;
  if (guestPhone && secureStringEqual(order.phone, guestPhone)) return true;
  return false;
}

function toPublicOrder(order: OrderRecord) {
  const publicOrder = { ...order };
  delete publicOrder.idempotencyKey;
  delete publicOrder.idempotencyHash;
  return publicOrder;
}

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const idempotencyKey = idempotencyKeySchema.parse(
      req.get("idempotency-key"),
    );
    const parsed = createOrderSchema.parse(req.body);
    const session = getSessionFromRequest(req);
    let userId: string | undefined;
    if (session?.role === "CUSTOMER") {
      if (!(await userRepository.findById(session.userId))) {
        throw new HttpError(401, "Phiên đăng nhập không còn hợp lệ.");
      }
      userId = session.userId;
    }
    const order = await orderService.createOrder(
      {
        ...parsed.checkout,
        userId,
      },
      parsed.items,
      idempotencyKey,
    );
    res.setHeader("Idempotency-Key", idempotencyKey);
    return sendSuccess(res, toPublicOrder(order), 201);
  }),
);

router.get(
  "/my-orders",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user!.role === "ADMIN") {
      throw new HttpError(403, "Tài khoản quản trị không có danh sách đơn cá nhân.");
    }
    const orders = await orderService.listUserOrders(req.user!.userId);
    return sendSuccess(res, { orders: orders.map(toPublicOrder) });
  }),
);

router.post(
  "/lookup",
  asyncHandler(async (req, res) => {
    const lookup = z.object({ code: orderCodeSchema, phone: guestPhoneSchema }).parse(req.body);
    const order = await orderService.getOrder(lookup.code);
    if (!order || !secureStringEqual(order.phone, lookup.phone)) {
      throw new HttpError(404, "Không tìm thấy đơn hàng với thông tin đã cung cấp.");
    }
    return sendSuccess(res, toPublicOrder(order));
  }),
);

router.post(
  "/:code/cancel",
  asyncHandler(async (req, res) => {
    const code = orderCodeSchema.parse(req.params.code);
    const payload = cancelSchema.parse(req.body ?? {});
    const order = await orderService.getOrder(code);
    const session = getSessionFromRequest(req);
    if (!order || !canAccessOrder(order, session, payload.phone)) {
      throw new HttpError(404, "Không tìm thấy đơn hàng với thông tin đã cung cấp.");
    }
    const cancelledOrder = await orderService.cancelOrder(code, payload.reason);
    if (!cancelledOrder) {
      throw new HttpError(409, "Trạng thái đơn vừa thay đổi. Vui lòng tải lại.");
    }
    return sendSuccess(res, {
      message: "Đơn hàng đã được huỷ thành công.",
      order: toPublicOrder(cancelledOrder),
    });
  }),
);

router.get(
  "/:code",
  asyncHandler(async (req, res) => {
    const code = orderCodeSchema.parse(req.params.code);
    const order = await orderService.getOrder(code);
    const session = getSessionFromRequest(req);
    if (!order || !canAccessOrder(order, session)) {
      return sendError(res, "Không tìm thấy đơn hàng với thông tin đã cung cấp.", 404, "NOT_FOUND");
    }
    return sendSuccess(res, toPublicOrder(order));
  }),
);

export default router;
