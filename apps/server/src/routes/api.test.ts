import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { mockOpenAiService } from "../lib/openai.js";
import { clearRateLimitBucketsForTests } from "../lib/rateLimit.js";
import { MAX_PHOTO_FILE_BYTES, MAX_VOICE_FILE_BYTES } from "../lib/validation.js";

const app = createApp({ openAiService: mockOpenAiService });

function expectFriendlyError(body: unknown, code: string) {
  expect(body).toEqual({
    ok: false,
    error: {
      code,
      message: expect.any(String)
    }
  });
  expect(JSON.stringify(body)).not.toContain("stack");
  expect(JSON.stringify(body)).not.toContain("Error:");
}

describe("API routes", () => {
  beforeEach(() => {
    clearRateLimitBucketsForTests();
  });

  it("returns health status", async () => {
    const response = await request(app).get("/api/health").expect(200);

    expect(response.body).toMatchObject({
      ok: true,
      service: "travel-cn-id-emergency-translator",
      version: "0.1.0"
    });
  });

  it("validates missing voice upload", async () => {
    const response = await request(app)
      .post("/api/voice/translate")
      .field("sourceLang", "zh-CN")
      .field("targetLang", "id-ID")
      .expect(400);

    expectFriendlyError(response.body, "AUDIO_REQUIRED");
    expect(response.body.error.message).toBe("请上传音频文件。");
  });

  it("validates voice MIME type", async () => {
    const response = await request(app)
      .post("/api/voice/translate")
      .field("sourceLang", "zh-CN")
      .field("targetLang", "id-ID")
      .attach("audio", Buffer.from("not audio"), {
        filename: "note.txt",
        contentType: "text/plain"
      })
      .expect(400);

    expectFriendlyError(response.body, "INVALID_AUDIO_TYPE");
  });

  it("validates voice upload max size", async () => {
    const response = await request(app)
      .post("/api/voice/translate")
      .field("sourceLang", "zh-CN")
      .field("targetLang", "id-ID")
      .attach("audio", Buffer.alloc(MAX_VOICE_FILE_BYTES + 1), {
        filename: "voice.webm",
        contentType: "audio/webm"
      })
      .expect(413);

    expectFriendlyError(response.body, "FILE_TOO_LARGE");
    expect(response.body.error.message).toContain("25 MB");
  });

  it("validates voice language pair", async () => {
    const response = await request(app)
      .post("/api/voice/translate")
      .field("sourceLang", "zh-CN")
      .field("targetLang", "zh-CN")
      .attach("audio", Buffer.from("audio bytes"), {
        filename: "voice.webm",
        contentType: "audio/webm"
      })
      .expect(400);

    expectFriendlyError(response.body, "INVALID_LANGUAGE_PAIR");
  });

  it("returns mocked voice translation response", async () => {
    const response = await request(app)
      .post("/api/voice/translate")
      .field("sourceLang", "zh-CN")
      .field("targetLang", "id-ID")
      .attach("audio", Buffer.from("audio bytes"), {
        filename: "voice.webm",
        contentType: "audio/webm"
      })
      .expect(200);

    expect(response.body).toEqual({
      sourceLanguage: "zh-CN",
      targetLanguage: "id-ID",
      transcript: "我需要帮助。",
      translation: "Saya perlu bantuan.",
      notes: "模拟响应：真实 OpenAI 语音转写和翻译将在后续阶段接入。"
    });
  });

  it("returns mocked reverse voice translation response", async () => {
    const response = await request(app)
      .post("/api/voice/translate")
      .field("sourceLang", "id-ID")
      .field("targetLang", "zh-CN")
      .attach("audio", Buffer.from("audio bytes"), {
        filename: "voice.webm",
        contentType: "audio/webm"
      })
      .expect(200);

    expect(response.body).toMatchObject({
      sourceLanguage: "id-ID",
      targetLanguage: "zh-CN",
      transcript: "Saya perlu bantuan.",
      translation: "我需要帮助。"
    });
  });

  it("validates missing photo upload", async () => {
    const response = await request(app)
      .post("/api/photo/translate")
      .field("targetLang", "zh-CN")
      .expect(400);

    expectFriendlyError(response.body, "IMAGE_REQUIRED");
    expect(response.body.error.message).toBe("请上传图片文件。");
  });

  it("validates photo MIME type", async () => {
    const response = await request(app)
      .post("/api/photo/translate")
      .field("targetLang", "zh-CN")
      .attach("image", Buffer.from("not image"), {
        filename: "note.txt",
        contentType: "text/plain"
      })
      .expect(400);

    expectFriendlyError(response.body, "INVALID_IMAGE_TYPE");
  });

  it("validates photo upload max size", async () => {
    const response = await request(app)
      .post("/api/photo/translate")
      .field("targetLang", "zh-CN")
      .attach("image", Buffer.alloc(MAX_PHOTO_FILE_BYTES + 1), {
        filename: "sign.png",
        contentType: "image/png"
      })
      .expect(413);

    expectFriendlyError(response.body, "FILE_TOO_LARGE");
    expect(response.body.error.message).toContain("10 MB");
  });

  it("validates photo target language", async () => {
    const response = await request(app)
      .post("/api/photo/translate")
      .field("targetLang", "en-US")
      .attach("image", Buffer.from("image bytes"), {
        filename: "sign.png",
        contentType: "image/png"
      })
      .expect(400);

    expectFriendlyError(response.body, "INVALID_TARGET_LANGUAGE");
  });

  it("returns mocked photo translation response", async () => {
    const response = await request(app)
      .post("/api/photo/translate")
      .field("targetLang", "id-ID")
      .attach("image", Buffer.from("image bytes"), {
        filename: "sign.png",
        contentType: "image/png"
      })
      .expect(200);

    expect(response.body).toEqual({
      detectedText: "出口",
      translation: "Pintu keluar",
      context: "模拟响应：检测到旅行场景中的标识文字。",
      warnings: []
    });
  });

  it("returns mocked Chinese photo translation response", async () => {
    const response = await request(app)
      .post("/api/photo/translate")
      .field("targetLang", "zh-CN")
      .attach("image", Buffer.from("image bytes"), {
        filename: "sign.png",
        contentType: "image/png"
      })
      .expect(200);

    expect(response.body).toMatchObject({
      detectedText: "Keluar",
      translation: "出口",
      warnings: []
    });
  });

  it("validates TTS request shape", async () => {
    const missingText = await request(app).post("/api/tts").send({ language: "zh-CN" }).expect(400);
    expectFriendlyError(missingText.body, "TEXT_REQUIRED");

    const invalidLanguage = await request(app)
      .post("/api/tts")
      .send({ text: "你好", language: "en-US" })
      .expect(400);
    expectFriendlyError(invalidLanguage.body, "INVALID_TTS_LANGUAGE");

    const tooLong = await request(app)
      .post("/api/tts")
      .send({ text: "x".repeat(1001), language: "id-ID" })
      .expect(400);
    expectFriendlyError(tooLong.body, "TEXT_TOO_LONG");
  });

  it("returns deterministic mocked TTS audio", async () => {
    const response = await request(app)
      .post("/api/tts")
      .send({ text: "你好", language: "zh-CN" })
      .expect(200);

    expect(response.headers["content-type"]).toContain("audio/wav");
    expect(response.headers["x-ai-generated"]).toBe("mock");
    expect(response.body.subarray(0, 4).toString("ascii")).toBe("RIFF");
  });

  it("rate limits repeated requests", async () => {
    for (let index = 0; index < 60; index += 1) {
      await request(app).get("/api/health").expect(200);
    }

    const response = await request(app).get("/api/health").expect(429);

    expectFriendlyError(response.body, "RATE_LIMITED");
  });
});
