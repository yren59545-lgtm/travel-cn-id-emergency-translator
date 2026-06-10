import type { NextFunction, Request, Response } from "express";
import { createApiError } from "./errors.js";

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function createRateLimit(options: RateLimitOptions) {
  return (request: Request, _response: Response, next: NextFunction) => {
    const now = Date.now();
    const key = request.ip || "unknown";
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (bucket.count >= options.maxRequests) {
      next(createApiError(429, "RATE_LIMITED", "请求过于频繁，请稍后再试。"));
      return;
    }

    bucket.count += 1;
    next();
  };
}

export function clearRateLimitBucketsForTests() {
  buckets.clear();
}
