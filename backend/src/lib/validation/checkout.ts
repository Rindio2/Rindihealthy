import { z } from "zod";

export const phonePattern = /^(0|\+84)(3|5|7|8|9)\d{8}$/;
const slugSchema = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const isoDate = z.iso.date();

export function getMinimumDeliveryDate(now: number | Date = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return new Date(
    Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day) + 2,
    ),
  )
    .toISOString()
    .slice(0, 10);
}

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên.").max(100),
  phone: z.string().trim().regex(phonePattern, "Số điện thoại Việt Nam chưa hợp lệ."),
  email: z.string().trim().email("Email chưa hợp lệ.").max(254).transform((value) => value.toLowerCase()),
  line1: z.string().trim().min(5, "Vui lòng nhập địa chỉ cụ thể.").max(200),
  ward: z.string().trim().min(2, "Vui lòng nhập phường/xã.").max(100),
  district: z.string().trim().min(2, "Vui lòng nhập quận/huyện.").max(100),
  province: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành.").max(100),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional(),
  deliveryDate: isoDate,
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
  discountCode: z.string().trim().max(30).optional(),
});

const cartItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  productSlug: slugSchema,
  productName: z.string().trim().min(1).max(100),
  recipeName: z.string().trim().min(1).max(60),
  ingredientSlugs: z.array(slugSchema).max(5).refine(
    (values) => new Set(values).size === values.length,
    "Nguyên liệu không được trùng lặp.",
  ),
  ingredientNames: z.array(z.string().trim().min(1).max(100)).max(5),
  spiceLevel: z.number().int().min(1).max(5),
  sourLevel: z.number().int().min(1).max(5),
  sweetLevel: z.number().int().min(1).max(5),
  intensityLevel: z.number().int().min(1).max(5),
  liquidColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  bottleCount: z.number().int().min(1).max(30),
  quantity: z.number().int().min(1).max(20),
  deliveryType: z.literal("ONCE", {
    error: "Giao định kỳ chưa được hỗ trợ trong phiên bản này.",
  }),
  deliveryDate: isoDate,
  unitPrice: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});

export const createOrderSchema = z.object({
  checkout: checkoutSchema,
  items: z.array(cartItemSchema).min(1, "Giỏ hàng đang trống.").max(20),
});
