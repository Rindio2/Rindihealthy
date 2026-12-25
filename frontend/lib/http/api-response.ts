export type ApiError = {
  message: string;
  code?: string;
};

export type ApiEnvelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

const SERVER_ERROR_MESSAGE =
  "Dịch vụ đang tạm thời gián đoạn. Vui lòng thử lại sau.";
const CONNECTION_ERROR_MESSAGE =
  "Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function fallbackError(status: number, fallbackMessage: string): ApiEnvelope<never> {
  return {
    ok: false,
    error: {
      message: status >= 500 ? SERVER_ERROR_MESSAGE : fallbackMessage,
      code: "INVALID_API_RESPONSE",
    },
  };
}

export async function readApiResponse<T>(
  response: Response,
  fallbackMessage: string,
): Promise<ApiEnvelope<T>> {
  const body = await response.text();
  if (!body.trim()) return fallbackError(response.status, fallbackMessage);

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return fallbackError(response.status, fallbackMessage);
  }

  if (!isRecord(payload)) return fallbackError(response.status, fallbackMessage);

  if (response.ok && payload.ok === true && "data" in payload) {
    return { ok: true, data: payload.data as T };
  }

  if (payload.ok === false && isRecord(payload.error)) {
    const message = payload.error.message;
    const code = payload.error.code;
    if (typeof message === "string" && message.trim()) {
      return {
        ok: false,
        error: {
          message,
          ...(typeof code === "string" ? { code } : {}),
        },
      };
    }
  }

  return fallbackError(response.status, fallbackMessage);
}

export function requestErrorMessage() {
  return CONNECTION_ERROR_MESSAGE;
}
