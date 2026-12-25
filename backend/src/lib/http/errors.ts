import type { ErrorRequestHandler, RequestHandler } from "express";
import { MongoServerError } from "mongodb";
import { ZodError } from "zod";
import { sendError } from "./api-response.js";
import { logError, requestLogContext } from "../logger.js";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function asyncHandler(
  handler: (req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  void _next;
  if (res.headersSent) return _next(error);

  if (error instanceof HttpError) {
    sendError(res, error.message, error.status, error.code);
    return;
  }

  if (error instanceof ZodError) {
    sendError(res, error.issues[0]?.message ?? "Dữ liệu không hợp lệ.", 400, "VALIDATION_ERROR");
    return;
  }

  if (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as SyntaxError & { status?: number }).status === 400
  ) {
    sendError(res, "JSON trong request không hợp lệ.", 400, "INVALID_JSON");
    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    sendError(res, "Nội dung request vượt quá giới hạn cho phép.", 413, "PAYLOAD_TOO_LARGE");
    return;
  }

  if (error instanceof MongoServerError && error.code === 11_000) {
    sendError(res, "Dữ liệu đã tồn tại.", 409, "CONFLICT");
    return;
  }

  logError("unhandled_request_error", error, requestLogContext(req));
  sendError(res, "Máy chủ gặp lỗi. Vui lòng thử lại sau.", 500, "INTERNAL_ERROR");
};
