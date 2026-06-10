import OpenAI, { toFile } from "openai";
import type { Request } from "express";
import { createApiError } from "./errors.js";
import type { SupportedLanguage } from "./validation.js";

export interface VoiceTranslationResponse {
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  transcript: string;
  translation: string;
  notes: string;
}

export interface PhotoTranslationResponse {
  detectedText: string;
  translation: string;
  context: string;
  warnings: string[];
}

export interface VoiceTranslationInput {
  sourceLanguage: SupportedLanguage;
  targetLanguage: SupportedLanguage;
  audio: Express.Multer.File;
}

export interface PhotoTranslationInput {
  targetLanguage: SupportedLanguage;
  image: Express.Multer.File;
}

export interface TtsInput {
  text: string;
  language: SupportedLanguage;
}

export interface TtsAudioResponse {
  audio: Buffer;
  contentType: string;
  generatedBy: "openai" | "mock";
}

export interface OpenAiService {
  translateVoice(input: VoiceTranslationInput): Promise<VoiceTranslationResponse>;
  translatePhoto(input: PhotoTranslationInput): Promise<PhotoTranslationResponse>;
  synthesizeSpeech(input: TtsInput): Promise<TtsAudioResponse>;
}

export interface OpenAiServiceConfig {
  apiKey: string;
  textModel: string;
  transcribeModel: string;
  ttsModel: string;
  ttsVoice: string;
}

interface OpenAiClientLike {
  audio: {
    transcriptions: {
      create(input: unknown): Promise<{ text?: string }>;
    };
    speech: {
      create(input: unknown): Promise<{ arrayBuffer(): Promise<ArrayBuffer> }>;
    };
  };
  responses: {
    create(input: unknown): Promise<{ output_text?: string }>;
  };
}

const DEFAULT_TEXT_MODEL = "gpt-4o-mini";
const DEFAULT_TRANSCRIBE_MODEL = "gpt-4o-mini-transcribe";
const DEFAULT_TTS_MODEL = "gpt-4o-mini-tts";
const DEFAULT_TTS_VOICE = "coral";

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  "zh-CN": "简体中文",
  "id-ID": "印尼语"
};

const voiceTranslationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    translation: { type: "string" },
    notes: { type: "string" }
  },
  required: ["translation", "notes"]
};

const photoTranslationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    detectedText: { type: "string" },
    translation: { type: "string" },
    context: { type: "string" },
    warnings: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["detectedText", "translation", "context", "warnings"]
};

function createMockWav() {
  const sampleRate = 8000;
  const dataSize = 16;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  buffer.fill(128, 44);

  return buffer;
}

function getEnvValue(env: NodeJS.ProcessEnv, key: string, fallback: string) {
  return env[key]?.trim() || fallback;
}

function parseJsonObject(value: string, message: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw createApiError(502, "OPENAI_RESPONSE_INVALID", message);
  }
}

function getOutputText(response: { output_text?: string }, message: string) {
  const text = response.output_text?.trim();

  if (!text) {
    throw createApiError(502, "OPENAI_RESPONSE_INVALID", message);
  }

  return text;
}

function assertStringProperty(value: unknown, key: string): string {
  if (
    typeof value === "object" &&
    value !== null &&
    key in value &&
    typeof (value as Record<string, unknown>)[key] === "string"
  ) {
    return (value as Record<string, string>)[key];
  }

  throw createApiError(502, "OPENAI_RESPONSE_INVALID", "AI 返回格式无效，请稍后再试。");
}

function parseVoiceTranslation(value: string) {
  const parsed = parseJsonObject(value, "AI 翻译响应格式无效，请稍后再试。");

  return {
    translation: assertStringProperty(parsed, "translation"),
    notes: assertStringProperty(parsed, "notes")
  };
}

function parsePhotoTranslation(value: string): PhotoTranslationResponse {
  const parsed = parseJsonObject(value, "AI 图片翻译响应格式无效，请稍后再试。");
  const warnings = (parsed as Record<string, unknown>).warnings;

  if (!Array.isArray(warnings) || !warnings.every((warning) => typeof warning === "string")) {
    throw createApiError(502, "OPENAI_RESPONSE_INVALID", "AI 图片翻译响应格式无效，请稍后再试。");
  }

  return {
    detectedText: assertStringProperty(parsed, "detectedText"),
    translation: assertStringProperty(parsed, "translation"),
    context: assertStringProperty(parsed, "context"),
    warnings
  };
}

async function toUploadableFile(file: Express.Multer.File, fallbackName: string) {
  return toFile(file.buffer, file.originalname || fallbackName, { type: file.mimetype });
}

function toDataUrl(file: Express.Multer.File) {
  return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
}

function wrapOpenAiError(error: unknown, code: string, message: string): never {
  if (error && typeof error === "object" && "statusCode" in error) {
    throw error;
  }

  throw createApiError(502, code, message);
}

export function getOpenAiConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env
): OpenAiServiceConfig | null {
  const apiKey = env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    return null;
  }

  return {
    apiKey,
    textModel: getEnvValue(env, "OPENAI_TEXT_MODEL", DEFAULT_TEXT_MODEL),
    transcribeModel: getEnvValue(env, "OPENAI_TRANSCRIBE_MODEL", DEFAULT_TRANSCRIBE_MODEL),
    ttsModel: getEnvValue(env, "OPENAI_TTS_MODEL", DEFAULT_TTS_MODEL),
    ttsVoice: getEnvValue(env, "OPENAI_TTS_VOICE", DEFAULT_TTS_VOICE)
  };
}

export function createOpenAiServiceFromEnv(env: NodeJS.ProcessEnv = process.env): OpenAiService {
  const config = getOpenAiConfigFromEnv(env);

  if (!config) {
    return mockOpenAiService;
  }

  return createSdkOpenAiService(config);
}

export function createSdkOpenAiService(
  config: OpenAiServiceConfig,
  client: OpenAiClientLike = new OpenAI({ apiKey: config.apiKey })
): OpenAiService {
  return {
    async translateVoice(input: VoiceTranslationInput): Promise<VoiceTranslationResponse> {
      try {
        const audioFile = await toUploadableFile(input.audio, "voice.webm");
        const transcription = await client.audio.transcriptions.create({
          file: audioFile,
          model: config.transcribeModel,
          language: input.sourceLanguage === "zh-CN" ? "zh" : "id"
        });
        const transcript = transcription.text?.trim();

        if (!transcript) {
          throw createApiError(502, "TRANSCRIPTION_EMPTY", "未能识别音频内容，请重新录制。");
        }

        const translationResponse = await client.responses.create({
          model: config.textModel,
          instructions:
            "You are an emergency travel translator. Translate faithfully. Return only JSON matching the schema. Do not include private content in explanations.",
          input: [
            {
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: [
                    `Translate this transcript from ${LANGUAGE_NAMES[input.sourceLanguage]} to ${LANGUAGE_NAMES[input.targetLanguage]}.`,
                    "Keep the translation concise and useful for travel or emergency communication.",
                    "If there is uncertainty, put it in notes. Otherwise notes can be brief.",
                    "",
                    transcript
                  ].join("\n")
                }
              ]
            }
          ],
          text: {
            format: {
              type: "json_schema",
              name: "voice_translation",
              strict: true,
              schema: voiceTranslationSchema
            }
          }
        });
        const parsed = parseVoiceTranslation(
          getOutputText(translationResponse, "AI 翻译响应格式无效，请稍后再试。")
        );

        return {
          sourceLanguage: input.sourceLanguage,
          targetLanguage: input.targetLanguage,
          transcript,
          translation: parsed.translation,
          notes: parsed.notes
        };
      } catch (error) {
        wrapOpenAiError(error, "OPENAI_VOICE_FAILED", "AI 语音翻译暂时不可用，请稍后再试。");
      }
    },

    async translatePhoto(input: PhotoTranslationInput): Promise<PhotoTranslationResponse> {
      try {
        const imageDataUrl = toDataUrl(input.image);
        const response = await client.responses.create({
          model: config.textModel,
          instructions:
            "You detect and translate travel-relevant text from images. Return only valid JSON matching the schema.",
          input: [
            {
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: [
                    "Extract travel-relevant text from the image and translate it.",
                    "Focus on signs, menus, receipts, tickets, warning labels, medical labels, hotel messages, transport notices, and immigration notices.",
                    `Translate detected text into ${LANGUAGE_NAMES[input.targetLanguage]}.`,
                    "If no relevant text is visible, return empty detectedText and translation with a short context explanation."
                  ].join("\n")
                },
                {
                  type: "input_image",
                  image_url: imageDataUrl,
                  detail: "auto"
                }
              ]
            }
          ],
          text: {
            format: {
              type: "json_schema",
              name: "photo_translation",
              strict: true,
              schema: photoTranslationSchema
            }
          }
        });

        return parsePhotoTranslation(
          getOutputText(response, "AI 图片翻译响应格式无效，请稍后再试。")
        );
      } catch (error) {
        wrapOpenAiError(error, "OPENAI_PHOTO_FAILED", "AI 图片翻译暂时不可用，请稍后再试。");
      }
    },

    async synthesizeSpeech(input: TtsInput): Promise<TtsAudioResponse> {
      try {
        const speech = await client.audio.speech.create({
          model: config.ttsModel,
          voice: config.ttsVoice,
          input: input.text,
          response_format: "mp3",
          instructions:
            input.language === "zh-CN"
              ? "Speak clearly in Mandarin Chinese for emergency travel communication."
              : "Speak clearly in Indonesian for emergency travel communication."
        });
        const audio = Buffer.from(await speech.arrayBuffer());

        return {
          audio,
          contentType: "audio/mpeg",
          generatedBy: "openai"
        };
      } catch (error) {
        wrapOpenAiError(error, "OPENAI_TTS_FAILED", "AI 语音生成暂时不可用，请稍后再试。");
      }
    }
  };
}

function createMockOpenAiService(): OpenAiService {
  return {
    async translateVoice(input: VoiceTranslationInput): Promise<VoiceTranslationResponse> {
      void input.audio;

      if (input.targetLanguage === "id-ID") {
        return {
          sourceLanguage: input.sourceLanguage,
          targetLanguage: input.targetLanguage,
          transcript: "我需要帮助。",
          translation: "Saya perlu bantuan.",
          notes: "模拟响应：真实 OpenAI 语音转写和翻译将在后续阶段接入。"
        };
      }

      return {
        sourceLanguage: input.sourceLanguage,
        targetLanguage: input.targetLanguage,
        transcript: "Saya perlu bantuan.",
        translation: "我需要帮助。",
        notes: "模拟响应：真实 OpenAI 语音转写和翻译将在后续阶段接入。"
      };
    },

    async translatePhoto(input: PhotoTranslationInput): Promise<PhotoTranslationResponse> {
      void input.image;

      return {
        detectedText: input.targetLanguage === "zh-CN" ? "Keluar" : "出口",
        translation: input.targetLanguage === "zh-CN" ? "出口" : "Pintu keluar",
        context: "模拟响应：检测到旅行场景中的标识文字。",
        warnings: []
      };
    },

    async synthesizeSpeech(input: TtsInput): Promise<TtsAudioResponse> {
      void input;

      return {
        audio: createMockWav(),
        contentType: "audio/wav",
        generatedBy: "mock"
      };
    }
  };
}

export function getOpenAiService(request: Request): OpenAiService {
  return request.app.locals.openAiService as OpenAiService;
}

export const mockOpenAiService: OpenAiService = createMockOpenAiService();
