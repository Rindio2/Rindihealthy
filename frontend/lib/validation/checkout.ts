import { z } from "zod";

const phonePattern = /^(0|\+84)(3|5|7|8|9)\d{8}$/;

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên."),
  phone: z
    .string()
    .trim()
    .regex(phonePattern, "Số điện thoại Việt Nam chưa hợp lệ."),
  email: z.email("Email chưa hợp lệ."),
  line1: z.string().trim().min(5, "Vui lòng nhập địa chỉ cụ thể."),
  ward: z.string().trim().min(2, "Vui lòng nhập phường/xã."),
  district: z.string().trim().min(2, "Vui lòng nhập quận/huyện."),
  province: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành."),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional(),
  deliveryDate: z
    .string()
    .min(1, "Vui lòng chọn ngày giao.")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Ngày giao chưa hợp lệ."),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
  discountCode: z.string().trim().max(30).optional(),
});

export const cartItemSchema = z.object({
  id: z.string().min(1),
  productSlug: z.string().min(1),
  productName: z.string().min(1).max(100),
  recipeName: z.string().min(1).max(60),
  ingredientSlugs: z.array(z.string()).max(5),
  ingredientNames: z.array(z.string()).max(5),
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
  deliveryDate: z.string(),
  unitPrice: z.number().int().nonnegative(),
});

export const createOrderSchema = z.object({
  checkout: checkoutSchema,
  items: z.array(cartItemSchema).min(1, "Giỏ hàng đang trống.").max(20),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
