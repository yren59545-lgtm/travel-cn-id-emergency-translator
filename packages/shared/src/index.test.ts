import { describe, expect, it } from "vitest";
import {
  getTargetLanguage,
  isSupportedDirection,
  isSupportedLanguage,
  SUPPORTED_DIRECTIONS
} from "./index.js";

describe("language direction helpers", () => {
  it("recognizes supported languages", () => {
    expect(isSupportedLanguage("zh-CN")).toBe(true);
    expect(isSupportedLanguage("id-ID")).toBe(true);
    expect(isSupportedLanguage("en-US")).toBe(false);
  });

  it("returns the opposite target language", () => {
    expect(getTargetLanguage("zh-CN")).toBe("id-ID");
    expect(getTargetLanguage("id-ID")).toBe("zh-CN");
  });

  it("accepts only Chinese-Indonesian directions", () => {
    expect(SUPPORTED_DIRECTIONS).toHaveLength(2);
    expect(isSupportedDirection({ source: "zh-CN", target: "id-ID" })).toBe(true);
    expect(isSupportedDirection({ source: "id-ID", target: "zh-CN" })).toBe(true);
    expect(isSupportedDirection({ source: "zh-CN", target: "zh-CN" })).toBe(false);
  });
});
