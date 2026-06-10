import { describe, expect, it } from "vitest";
import { MAX_IMAGE_UPLOAD_BYTES, validateImageFile } from "./imageCompression";

describe("photo file validation", () => {
  it("accepts image files under the upload limit", () => {
    expect(validateImageFile({ name: "sign.jpg", type: "image/jpeg", size: 1024 })).toEqual({
      ok: true
    });
  });

  it("rejects non-image files", () => {
    expect(validateImageFile({ name: "note.txt", type: "text/plain", size: 100 })).toEqual({
      ok: false,
      code: "NOT_IMAGE",
      message: "请选择图片文件。"
    });
  });

  it("rejects images over 10 MB", () => {
    expect(
      validateImageFile({
        name: "large.jpg",
        type: "image/jpeg",
        size: MAX_IMAGE_UPLOAD_BYTES + 1
      })
    ).toEqual({
      ok: false,
      code: "IMAGE_TOO_LARGE",
      message: "图片太大，请选择 10 MB 以内的图片。"
    });
  });
});
