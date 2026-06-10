import { describe, expect, it } from "vitest";
import { ApiClientError, parseBackendErrorPayload } from "./api";

describe("API error parsing", () => {
  it("converts backend JSON errors into ApiClientError", () => {
    const error = parseBackendErrorPayload(
      {
        ok: false,
        error: {
          code: "INVALID_AUDIO_TYPE",
          message: "请上传有效的音频文件。"
        }
      },
      400
    );

    expect(error).toBeInstanceOf(ApiClientError);
    expect(error.code).toBe("INVALID_AUDIO_TYPE");
    expect(error.status).toBe(400);
    expect(error.message).toBe("请上传有效的音频文件。");
  });

  it("falls back for malformed backend errors", () => {
    const error = parseBackendErrorPayload({ nope: true }, 500, "服务器暂时不可用。");

    expect(error.code).toBe("REQUEST_FAILED");
    expect(error.status).toBe(500);
    expect(error.message).toBe("服务器暂时不可用。");
  });
});
