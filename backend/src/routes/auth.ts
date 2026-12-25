import { Router } from "express";
import { z } from "zod";
import {
  clearSessionCookies,
  generateToken,
  getSessionFromRequest,
  requireAuth,
  sessionCookieOptions,
  USER_SESSION_COOKIE,
} from "../lib/auth/session.js";
import { verifyGoogleAuthPayload } from "../lib/auth/google-auth.js";
import { asyncHandler, HttpError } from "../lib/http/errors.js";
import { sendError, sendSuccess } from "../lib/http/api-response.js";
import {
  hashPassword,
  toProfile,
  userRepository,
  verifyPassword,
} from "../repositories/user-repository.js";
import { phonePattern } from "../lib/validation/checkout.js";

const router = Router();
let dummyPasswordHashPromise: Promise<string> | undefined;

function getDummyPasswordHash() {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = hashPassword("timing-equalization-dummy-secret");
  }
  return dummyPasswordHashPromise;
}
const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, message);

const addressSchema = z.object({
  line1: text(3, 200, "Địa chỉ không hợp lệ."),
  ward: text(2, 100, "Phường/xã không hợp lệ."),
  district: text(2, 100, "Quận/huyện không hợp lệ."),
  province: text(2, 100, "Tỉnh/thành không hợp lệ."),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional(),
});

const registerSchema = z.object({
  name: text(2, 100, "Họ và tên phải từ 2 đến 100 ký tự."),
  email: z.string().trim().email("Email không hợp lệ").max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(10, "Mật khẩu tối thiểu 10 ký tự").max(128),
  phone: z.string().trim().regex(phonePattern, "Số điện thoại chưa hợp lệ.").optional(),
  address: addressSchema.optional(),
});

const loginSchema = z.object({
  emailOrUsername: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(128),
});

const googleSchema = z
  .object({
    credential: z.string().min(20).max(10_000).optional(),
    accessToken: z.string().min(20).max(10_000).optional(),
  })
  .refine((value) => Number(Boolean(value.credential)) + Number(Boolean(value.accessToken)) === 1, {
    message: "Chỉ cung cấp một thông tin xác thực Google.",
  });

const updateProfileSchema = z.object({
  name: text(2, 100, "Họ và tên phải từ 2 đến 100 ký tự.").optional(),
  phone: z.union([
    z.string().trim().regex(phonePattern, "Số điện thoại chưa hợp lệ."),
    z.literal(""),
  ]).optional(),
  address: addressSchema.optional(),
}).refine((value) => Object.keys(value).length > 0, "Không có dữ liệu để cập nhật.");

function issueUserSession(res: Parameters<typeof sendSuccess>[0], user: Parameters<typeof toProfile>[0]) {
  const token = generateToken({
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
  clearSessionCookies(res);
  res.cookie(USER_SESSION_COOKIE, token, sessionCookieOptions());
}

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    if (await userRepository.findByEmail(data.email)) {
      return sendError(res, "Email này đã được đăng ký tài khoản.", 409, "EMAIL_EXISTS");
    }
    if (data.phone && (await userRepository.findByPhone(data.phone))) {
      return sendError(res, "Số điện thoại đã được liên kết với tài khoản khác.", 409, "PHONE_EXISTS");
    }
    const user = await userRepository.create({
      ...data,
      passwordHash: await hashPassword(data.password),
      role: "CUSTOMER",
    });
    issueUserSession(res, user);
    return sendSuccess(res, { user: toProfile(user), message: "Đăng ký tài khoản thành công!" }, 201);
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { emailOrUsername, password } = loginSchema.parse(req.body);
    const user = await userRepository.findByEmailOrUsername(emailOrUsername);
    const hashToCheck = user?.passwordHash ?? (await getDummyPasswordHash());
    const passwordValid = await verifyPassword(password, hashToCheck);
    if (!user || !user.passwordHash || !passwordValid) {
      return sendError(res, "Tài khoản hoặc mật khẩu không chính xác.", 401, "INVALID_CREDENTIALS");
    }
    issueUserSession(res, user);
    return sendSuccess(res, {
      user: toProfile(user),
      role: user.role,
      message: "Đăng nhập thành công!",
    });
  }),
);

router.post(
  "/google",
  asyncHandler(async (req, res) => {
    const payload = googleSchema.parse(req.body);
    const googleUser = await verifyGoogleAuthPayload(payload);
    let user = await userRepository.findByEmail(googleUser.email);
    if (user?.passwordHash) {
      return sendError(
        res,
        "Email này đã đăng ký bằng mật khẩu. Hãy đăng nhập bằng mật khẩu; hệ thống không tự động liên kết tài khoản Google.",
        409,
        "ACCOUNT_PROVIDER_MISMATCH",
      );
    }
    if (!user) {
      user = await userRepository.create({
        name: googleUser.name,
        email: googleUser.email,
        role: "CUSTOMER",
      });
    }
    issueUserSession(res, user);
    return sendSuccess(res, {
      user: toProfile(user),
      role: user.role,
      message: "Đăng nhập với Google thành công!",
    });
  }),
);

router.post("/logout", (_req, res) => {
  clearSessionCookies(res);
  return sendSuccess(res, { authenticated: false, message: "Đã đăng xuất thành công." });
});

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session) return sendError(res, "Chưa đăng nhập.", 401, "UNAUTHENTICATED");
    if (session.role === "ADMIN" && session.userId.startsWith("admin:")) {
      return sendSuccess(res, {
        authenticated: true,
        user: {
          id: session.userId,
          name: session.name,
          email: session.email,
          role: session.role,
          createdAt: new Date(session.timestamp).toISOString(),
        },
      });
    }
    const user = await userRepository.findById(session.userId);
    if (!user) {
      clearSessionCookies(res);
      throw new HttpError(401, "Phiên đăng nhập không còn hợp lệ.", "UNAUTHENTICATED");
    }
    return sendSuccess(res, { authenticated: true, user: toProfile(user) });
  }),
);

router.put(
  "/profile",
  requireAuth,
  asyncHandler(async (req, res) => {
    const updates = updateProfileSchema.parse(req.body);
    const updated = await userRepository.updateProfile(req.user!.userId, updates);
    if (!updated) throw new HttpError(404, "Không tìm thấy người dùng.");
    return sendSuccess(res, { user: toProfile(updated), message: "Cập nhật thông tin thành công!" });
  }),
);

export default router;
