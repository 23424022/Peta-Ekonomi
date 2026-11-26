export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "MAPS_RESOLVE_FAILED"
  | "OUT_OF_SIDOARJO_BOUNDS"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "WHATSAPP_REQUIRED"
  | "MAX_BUSINESSES_REACHED"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, string[]>;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
