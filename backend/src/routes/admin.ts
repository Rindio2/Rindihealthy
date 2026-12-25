import { Router } from "express";
import { z } from "zod";
import {
  ADMIN_EMAIL,
  generateSessionToken,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "../lib/auth/admin-auth.js";
import {
  ADMIN_SESSION_COOKIE,
  clearSessionCookies,
  requireAdmin,
  sessionCookieOptions,
} from "../lib/auth/session.js";
import { sendError, sendSuccess } from "../lib/http/api-response.js";
import { asyncHandler, HttpError } from "../lib/http/errors.js";
import { catalogService } from "../services/catalog-service.js";
import { orderService } from "../services/order-service.js";
import { receiveProductImage, saveProductImage } from "../lib/uploads/product-images.js";
import { phonePattern } from "../lib/validation/checkout.js";

const router = Router();
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "Mã màu không hợp lệ.");
const slug = z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug không hợp lệ.");
const imageUrl = z
  .string()
  .trim()
  .max(2_048)
  .refine(
    (value) =>
      value.startsWith("/") &&
      !value.startsWith("//") &&
      !value.split("/").includes(".."),
    "Hình ảnh phải là đường dẫn nội bộ bắt đầu bằng /.",
  );
const idSchema = z.string().trim().min(1).max(150);
const orderCodeSchema = z.string().trim().toUpperCase().regex(/^GS\d{6}-[A-Z0-9]{4,8}$/);

const adminLoginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

const productFields = {
  name: z.string().trim().min(2).max(120),
  slug,
  description: z.string().trim().min(5).max(5_000),
  basePrice: z.number().int().min(1_000).max(10_000_000),
  imageUrl,
  liquidColor: hexColor,
  spiceLevel: z.number().int().min(1).max(5),
  accent: hexColor,
  ingredients: z.array(z.string().trim().min(1).max(100)).max(30),
  featured: z.boolean(),
  isActive: z.boolean(),
};
const productSchema = z.object({
  ...productFields,
  imageUrl: productFields.imageUrl.default("/og.jpg"),
  liquidColor: productFields.liquidColor.default("#F59E0B"),
  spiceLevel: productFields.spiceLevel.default(3),
  accent: productFields.accent.default("#F59E0B"),
  ingredients: productFields.ingredients.default([]),
  featured: productFields.featured.default(false),
  isActive: productFields.isActive.default(true),
});
const productUpdateSchema = z
  .object(productFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Không có dữ liệu để cập nhật.");

const ingredientFields = {
  slug,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(3).max(2_000),
  benefits: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  additionalPrice: z.number().int().min(0).max(1_000_000),
  imageUrl,
  accent: hexColor,
  isActive: z.boolean(),
};
const ingredientSchema = z.object({
  ...ingredientFields,
  accent: ingredientFields.accent.default("#F59E0B"),
  isActive: ingredientFields.isActive.default(true),
});
const ingredientUpdateSchema = z
  .object(ingredientFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Không có dữ liệu để cập nhật.");

const orderStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "SHIPPING",
  "COMPLETED",
  "CANCELLED",
]);
const paymentStatusSchema = z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]);
const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
}).refine((value) => value.status !== undefined || value.paymentStatus !== undefined, "Thiếu trạng thái cần cập nhật.");

const addressSchema = z.object({
  line1: z.string().trim().min(3).max(200),
  ward: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  province: z.string().trim().min(2).max(100),
  note: z.string().trim().max(500).optional(),
});
const adminOrderUpdateSchema = z.object({
  customerName: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
  phone: z.string().trim().regex(phonePattern).optional(),
  shippingAddressSnapshot: addressSchema.optional(),
  deliveryDate: z.iso.date().optional(),
}).refine((value) => Object.keys(value).length > 0, "Không có dữ liệu để cập nhật.");

router.post("/login", (req, res) => {
  if (!isAdminAuthConfigured()) {
    return sendError(res, "Đăng nhập quản trị chưa được cấu hình.", 503, "ADMIN_NOT_CONFIGURED");
  }
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success || !verifyAdminCredentials(parsed.data.username, parsed.data.password)) {
    return sendError(res, "Tên đăng nhập hoặc mật khẩu không chính xác.", 401, "INVALID_CREDENTIALS");
  }
  const token = generateSessionToken();
  clearSessionCookies(res);
  res.cookie(ADMIN_SESSION_COOKIE, token, sessionCookieOptions());
  return sendSuccess(res, {
    authenticated: true,
    user: { name: "Quản trị viên", email: ADMIN_EMAIL, role: "ADMIN" },
    message: "Đăng nhập thành công!",
  });
});

router.post("/logout", (_req, res) => {
  clearSessionCookies(res);
  return sendSuccess(res, { authenticated: false, message: "Đã đăng xuất thành công." });
});

router.use(requireAdmin);

router.get("/me", (req, res) =>
  sendSuccess(res, {
    authenticated: true,
    user: { name: req.user!.name, email: req.user!.email, role: "ADMIN" },
  }),
);

router.post(
  "/uploads/product-image",
  receiveProductImage,
  asyncHandler(async (req, res) => {
    const uploaded = await saveProductImage(req.file);
    return sendSuccess(res, uploaded, 201);
  }),
);

router.get(
  "/products",
  asyncHandler(async (_req, res) => sendSuccess(res, await catalogService.listProducts(true))),
);

router.post(
  "/products",
  asyncHandler(async (req, res) => {
    const created = await catalogService.createProduct(productSchema.parse(req.body));
    return sendSuccess(res, created, 201);
  }),
);

router.put(
  "/products/:id",
  asyncHandler(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const updates = productUpdateSchema.parse(req.body);
    const updated = await catalogService.updateProduct(id, updates);
    if (!updated) throw new HttpError(404, "Không tìm thấy sản phẩm để cập nhật.");
    return sendSuccess(res, updated);
  }),
);

router.delete(
  "/products/:id",
  asyncHandler(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    if (!(await catalogService.deleteProduct(id))) throw new HttpError(404, "Không tìm thấy sản phẩm.");
    return sendSuccess(res, { deleted: true, id });
  }),
);

router.get(
  "/ingredients",
  asyncHandler(async (_req, res) => sendSuccess(res, await catalogService.listIngredients(true))),
);

router.post(
  "/ingredients",
  asyncHandler(async (req, res) => {
    const created = await catalogService.createIngredient(ingredientSchema.parse(req.body));
    return sendSuccess(res, created, 201);
  }),
);

router.put(
  "/ingredients/:id",
  asyncHandler(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const updates = ingredientUpdateSchema.parse(req.body);
    const updated = await catalogService.updateIngredient(id, updates);
    if (!updated) throw new HttpError(404, "Không tìm thấy nguyên liệu.");
    return sendSuccess(res, updated);
  }),
);

router.delete(
  "/ingredients/:id",
  asyncHandler(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    if (!(await catalogService.deleteIngredient(id))) throw new HttpError(404, "Không tìm thấy nguyên liệu.");
    return sendSuccess(res, { deleted: true, id });
  }),
);

router.get(
  "/orders",
  asyncHandler(async (req, res) => {
    const querySchema = z.object({
      q: z.string().trim().max(100).optional(),
      status: z.union([z.literal("ALL"), orderStatusSchema]).default("ALL"),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(50),
    });
    const query = querySchema.parse(req.query);
    const start = (query.page - 1) * query.pageSize;
    const page = await orderService.listOrdersPage({
      query: query.q,
      status: query.status === "ALL" ? undefined : query.status,
      skip: start,
      take: query.pageSize,
    });
    return sendSuccess(res, {
      ...page,
      page: query.page,
      pageSize: query.pageSize,
    });
  }),
);

router.get(
  "/orders/:code",
  asyncHandler(async (req, res) => {
    const code = orderCodeSchema.parse(req.params.code);
    const order = await orderService.getOrder(code);
    if (!order) throw new HttpError(404, "Không tìm thấy đơn hàng.");
    return sendSuccess(res, order);
  }),
);

router.patch(
  "/orders/:code",
  asyncHandler(async (req, res) => {
    const code = orderCodeSchema.parse(req.params.code);
    const updates = orderStatusUpdateSchema.parse(req.body);
    const current = await orderService.getOrder(code);
    if (!current) throw new HttpError(404, "Không tìm thấy đơn hàng để cập nhật.");
    const updated = await orderService.updateOrderStatus(
      code,
      updates.status ?? current.status,
      updates.paymentStatus,
    );
    return sendSuccess(res, updated);
  }),
);

router.put(
  "/orders/:code",
  asyncHandler(async (req, res) => {
    const code = orderCodeSchema.parse(req.params.code);
    const updates = adminOrderUpdateSchema.parse(req.body);
    const updated = await orderService.updateOrder(code, updates);
    if (!updated) throw new HttpError(404, "Không tìm thấy đơn hàng để cập nhật.");
    return sendSuccess(res, updated);
  }),
);

router.delete(
  "/orders/:code",
  asyncHandler(async (req, res) => {
    const code = orderCodeSchema.parse(req.params.code);
    if (!(await orderService.deleteOrder(code))) throw new HttpError(404, "Không tìm thấy đơn hàng.");
    return sendSuccess(res, { deleted: true, orderCode: code });
  }),
);

export default router;
