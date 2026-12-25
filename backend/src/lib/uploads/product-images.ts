import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import type { RequestHandler } from "express";
import { env } from "../../config/env.js";
import { HttpError } from "../http/errors.js";

type SupportedImage = {
  extension: "avif" | "jpg" | "png" | "webp";
};

const acceptedMimeTypes = new Set([
  "image/avif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const productImageDirectory = path.resolve(env.UPLOAD_DIR, "products");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.UPLOAD_MAX_BYTES,
    files: 1,
    fields: 0,
  },
  fileFilter: (_req, file, callback) => {
    if (!acceptedMimeTypes.has(file.mimetype.toLowerCase())) {
      callback(new HttpError(415, "Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc AVIF.", "UNSUPPORTED_IMAGE"));
      return;
    }
    callback(null, true);
  },
});

const maxUploadMb = Math.max(1, Math.round(env.UPLOAD_MAX_BYTES / (1024 * 1024)));

export const receiveProductImage: RequestHandler = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(
          new HttpError(
            413,
            `Ảnh vượt quá giới hạn ${maxUploadMb} MB.`,
            "IMAGE_TOO_LARGE",
          ),
        );
        return;
      }
      next(new HttpError(400, "Dữ liệu tải ảnh không hợp lệ.", "INVALID_IMAGE_UPLOAD"));
      return;
    }
    next(error);
  });
};

function detectImage(buffer: Buffer): SupportedImage | undefined {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { extension: "png" };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: "jpg" };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { extension: "webp" };
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return { extension: "avif" };
  }
  return undefined;
}

export async function saveProductImage(file: Express.Multer.File | undefined) {
  if (!file) throw new HttpError(400, "Vui lòng chọn ảnh chai cần tải lên.", "IMAGE_REQUIRED");
  const detected = detectImage(file.buffer);
  if (!detected) {
    throw new HttpError(415, "Nội dung tệp không phải ảnh PNG, JPG, WEBP hoặc AVIF hợp lệ.", "INVALID_IMAGE");
  }

  await mkdir(productImageDirectory, { recursive: true });
  const filename = `${Date.now()}-${randomUUID()}.${detected.extension}`;
  await writeFile(path.join(productImageDirectory, filename), file.buffer, {
    flag: "wx",
    mode: 0o644,
  });
  return {
    url: `/api/uploads/products/${filename}`,
    filename,
  };
}
