import { describe, expect, it } from "vitest";
import { ApiError } from "./errors.js";
import { validateLanguagePair, validateTtsRequest } from "./validation.js";

describe("backend validation helpers", () => {
  it("accepts only supported Chinese-Indonesian language pairs", () => {
    expect(validateLanguagePair("zh-CN", "id-ID")).toEqual({
      source: "zh-CN",
      target: "id-ID"
    });
    expect(validateLanguagePair("id-ID", "zh-CN")).toEqual({
      source: "id-ID",
      target: "zh-CN"
    });
    expect(() => validateLanguagePair("zh-CN", "zh-CN")).toThrow(ApiError);
    expect(() => validateLanguagePair("en-US", "id-ID")).toThrow(ApiError);
    expect(() => validateLanguagePair(undefined, "id-ID")).toThrow(ApiError);
  });

  it("validates TTS text and language", () => {
    expect(validateTtsRequest({ text: " 你好 ", language: "zh-CN" })).toEqual({
      text: "你好",
      language: "zh-CN"
    });
    expect(validateTtsRequest({ text: "Halo", language: "id-ID" })).toEqual({
      text: "Halo",
      language: "id-ID"
    });
    expect(() => validateTtsRequest({ language: "zh-CN" })).toThrow(ApiError);
    expect(() => validateTtsRequest({ text: "你好", language: "en-US" })).toThrow(ApiError);
    expect(() => validateTtsRequest({ text: "x".repeat(1001), language: "id-ID" })).toThrow(
      ApiError
    );
  });
});
