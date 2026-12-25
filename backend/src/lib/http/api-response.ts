import type { Response } from "express";

export function sendSuccess<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ ok: true, data });
}

export function sendError(
  res: Response,
  message: string,
  status = 400,
  code?: string,
) {
  return res.status(status).json({
    ok: false,
    error: { message, ...(code ? { code } : {}) },
  });
}
