import type { ErrorRequestHandler, NextFunction, Request, Response } from "express";
import multer from "multer";

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function createApiError(
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
) {
  return new ApiError(statusCode, code, message, details);
}

export function asyncHandler(
  handler: (request: Request, response: Response, next: NextFunction) => Promise<void>
) {
  return (request: Request, response: Response, next: NextFunction) => {
    handler(request, response, next).catch(next);
  };
}

export function notFoundHandler(_request: Request, _response: Response, next: NextFunction) {
  next(createApiError(404, "NOT_FOUND", "未找到请求的接口。"));
}

function formatMulterError(error: multer.MulterError, request: Request) {
  if (error.code === "LIMIT_FILE_SIZE") {
    if (request.path.includes("/voice")) {
      return createApiError(413, "FILE_TOO_LARGE", "音频文件太大，请上传 25 MB 以内的文件。");
    }

    if (request.path.includes("/photo")) {
      return createApiError(413, "FILE_TOO_LARGE", "图片文件太大，请上传 10 MB 以内的文件。");
    }
  }

  if (error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE") {
    return createApiError(400, "UPLOAD_ERROR", "一次只能上传一个指定类型的文件。");
  }

  return createApiError(400, "UPLOAD_ERROR", "文件上传失败，请重新选择文件后再试。");
}

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  const apiError =
    error instanceof ApiError
      ? error
      : error instanceof multer.MulterError
        ? formatMulterError(error, request)
        : createApiError(500, "INTERNAL_ERROR", "服务器暂时无法处理请求，请稍后再试。");

  response.status(apiError.statusCode).json({
    ok: false,
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details === undefined ? {} : { details: apiError.details })
    }
  });
};
