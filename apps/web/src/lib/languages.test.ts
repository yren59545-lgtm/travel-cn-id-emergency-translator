import { describe, expect, it } from "vitest";
import { DIRECTION_OPTIONS, getDirectionLabel, getNextDirection } from "./languages";

describe("language direction UI helpers", () => {
  it("defines the two supported voice translation directions", () => {
    expect(DIRECTION_OPTIONS).toEqual([
      { source: "zh-CN", target: "id-ID", label: "中文 → 印尼语" },
      { source: "id-ID", target: "zh-CN", label: "印尼语 → 中文" }
    ]);
  });

  it("toggles between Chinese-Indonesian directions", () => {
    expect(getNextDirection({ source: "zh-CN", target: "id-ID" })).toMatchObject({
      source: "id-ID",
      target: "zh-CN"
    });
    expect(getNextDirection({ source: "id-ID", target: "zh-CN" })).toMatchObject({
      source: "zh-CN",
      target: "id-ID"
    });
  });

  it("returns display labels for directions", () => {
    expect(getDirectionLabel({ source: "zh-CN", target: "id-ID" })).toBe("中文 → 印尼语");
  });
});
