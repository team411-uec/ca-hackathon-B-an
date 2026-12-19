import { hc } from "hono/client";
import type { AppType } from "../../backend/src/app";

export const apiClient = hc<AppType>("/api");

export type RegistrationProgress = {
  areaImageId?: string;
  areaId?: number;
  locationDetailId?: number;
  itemImageId?: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type ApiResponse = Pick<Response, "ok" | "status">;

export function assertApiSuccess(
  response: ApiResponse,
  message: string,
): asserts response is ApiResponse & { ok: true } {
  if (response.ok) return;
  const { status } = response;
  throw new ApiError(status, status === 401 ? "ログインが必要です。" : message);
}
