import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./errors.js";
import {
  createOpenAiServiceFromEnv,
  createSdkOpenAiService,
  getOpenAiConfigFromEnv,
  mockOpenAiService
} from "./openai.js";

function createUpload(overrides: Partial<Express.Multer.File> = {}): Express.Multer.File {
  return {
    fieldname: "file",
    originalname: "upload.bin",
    encoding: "7bit",
    mimetype: "application/octet-stream",
    size: 12,
    buffer: Buffer.from("mock bytes"),
    stream: undefined as never,
    destination: "",
    filename: "",
    path: "",
    ...overrides
  };
}

function createMockClient() {
  return {
    audio: {
      transcriptions: {
        create: vi.fn(async (_input: unknown) => ({ text: "我需要帮助。" }))
      },
      speech: {
        create: vi.fn(async (_input: unknown) => ({
          arrayBuffer: async () => Buffer.from("mock mp3").buffer
        }))
      }
    },
    responses: {
      create: vi.fn(async (_input: unknown) => ({
        output_text: JSON.stringify({
          translation: "Saya perlu bantuan.",
          notes: "无特殊备注。"
        })
      }))
    }
  };
}

const config = {
  apiKey: "test-key",
  textModel: "gpt-4o-mini",
  transcribeModel: "gpt-4o-mini-transcribe",
  ttsModel: "gpt-4o-mini-tts",
  ttsVoice: "coral"
};

describe("OpenAI service provider selection", () => {
  it("uses deterministic mocks when no API key is configured", () => {
    expect(getOpenAiConfigFromEnv({})).toBeNull();
    expect(createOpenAiServiceFromEnv({})).toBe(mockOpenAiService);
  });

  it("builds real provider config from server environment variables", () => {
    expect(
      getOpenAiConfigFromEnv({
        OPENAI_API_KEY: "server-only-key",
        OPENAI_TEXT_MODEL: "text-model",
        OPENAI_TRANSCRIBE_MODEL: "transcribe-model",
        OPENAI_TTS_MODEL: "tts-model",
        OPENAI_TTS_VOICE: "voice"
      })
    ).toEqual({
      apiKey: "server-only-key",
      textModel: "text-model",
      transcribeModel: "transcribe-model",
      ttsModel: "tts-model",
      ttsVoice: "voice"
    });
  });
});

describe("OpenAI SDK-backed service", () => {
  it("transcribes audio before translating voice text", async () => {
    const client = createMockClient();
    const service = createSdkOpenAiService(config, client);

    const result = await service.translateVoice({
      sourceLanguage: "zh-CN",
      targetLanguage: "id-ID",
      audio: createUpload({ mimetype: "audio/webm", originalname: "voice.webm" })
    });

    expect(client.audio.transcriptions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o-mini-transcribe",
        language: "zh"
      })
    );
    expect(client.responses.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o-mini"
      })
    );
    expect(result).toEqual({
      sourceLanguage: "zh-CN",
      targetLanguage: "id-ID",
      transcript: "我需要帮助。",
      translation: "Saya perlu bantuan.",
      notes: "无特殊备注。"
    });
  });

  it("sends image data URLs to the vision-capable text model", async () => {
    const client = createMockClient();
    client.responses.create.mockResolvedValueOnce({
      output_text: JSON.stringify({
        detectedText: "出口",
        translation: "Pintu keluar",
        context: "标识文字",
        warnings: []
      })
    });
    const service = createSdkOpenAiService(config, client);

    const result = await service.translatePhoto({
      targetLanguage: "id-ID",
      image: createUpload({ mimetype: "image/png", originalname: "sign.png" })
    });
    const request = client.responses.create.mock.calls[0]?.[0] as {
      input: Array<{ content: Array<{ image_url?: string }> }>;
    };

    expect(request.input[0].content[1].image_url).toMatch(/^data:image\/png;base64,/);
    expect(result).toEqual({
      detectedText: "出口",
      translation: "Pintu keluar",
      context: "标识文字",
      warnings: []
    });
  });

  it("returns playable OpenAI TTS audio metadata", async () => {
    const client = createMockClient();
    const service = createSdkOpenAiService(config, client);
    const result = await service.synthesizeSpeech({ text: "你好", language: "zh-CN" });

    expect(client.audio.speech.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o-mini-tts",
        voice: "coral",
        input: "你好",
        response_format: "mp3"
      })
    );
    expect(result.contentType).toBe("audio/mpeg");
    expect(result.generatedBy).toBe("openai");
    expect(result.audio.length).toBeGreaterThan(0);
  });

  it("wraps invalid model JSON in friendly Chinese errors", async () => {
    const client = createMockClient();
    client.responses.create.mockResolvedValueOnce({ output_text: "not-json" });
    const service = createSdkOpenAiService(config, client);

    await expect(
      service.translateVoice({
        sourceLanguage: "zh-CN",
        targetLanguage: "id-ID",
        audio: createUpload({ mimetype: "audio/webm" })
      })
    ).rejects.toMatchObject({
      statusCode: 502,
      code: "OPENAI_RESPONSE_INVALID",
      message: "AI 翻译响应格式无效，请稍后再试。"
    });
  });

  it("wraps OpenAI request failures in friendly Chinese errors", async () => {
    const client = createMockClient();
    client.audio.speech.create.mockRejectedValueOnce(new Error("upstream failed"));
    const service = createSdkOpenAiService(config, client);

    await expect(service.synthesizeSpeech({ text: "你好", language: "zh-CN" })).rejects.toMatchObject(
      {
        statusCode: 502,
        code: "OPENAI_TTS_FAILED",
        message: "AI 语音生成暂时不可用，请稍后再试。"
      }
    );
  });
});
