import { createApiError } from "./errors.js";

export type SupportedLanguage = "zh-CN" | "id-ID";

export interface LanguageDirection {
  source: SupportedLanguage;
  target: SupportedLanguage;
}

export const MAX_VOICE_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_PHOTO_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TTS_TEXT_LENGTH = 1000;

const SUPPORTED_DIRECTIONS: LanguageDirection[] = [
  { source: "zh-CN", target: "id-ID" },
  { source: "id-ID", target: "zh-CN" }
];

function isSupportedLanguage(value: string): value is SupportedLanguage {
  return value === "zh-CN" || value === "id-ID";
}

function isSupportedDirection(direction: LanguageDirection) {
  return SUPPORTED_DIRECTIONS.some(
    (supported) =>
      supported.source === direction.source && supported.target === direction.target
  );
}

function getSingleString(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    return getSingleString(value[0]);
  }

  return typeof value === "string" ? value.trim() : undefined;
}

export function parseSupportedLanguage(
  value: unknown,
  code: string,
  message: string
): SupportedLanguage {
  const language = getSingleString(value);

  if (!language || !isSupportedLanguage(language)) {
    throw createApiError(400, code, message);
  }

  return language;
}

export function validateLanguagePair(sourceLang: unknown, targetLang: unknown): LanguageDirection {
  const source = parseSupportedLanguage(
    sourceLang,
    "INVALID_LANGUAGE_PAIR",
    "请选择有效的源语言和目标语言。"
  );
  const target = parseSupportedLanguage(
    targetLang,
    "INVALID_LANGUAGE_PAIR",
    "请选择有效的源语言和目标语言。"
  );
  const direction = { source, target };

  if (!isSupportedDirection(direction)) {
    throw createApiError(400, "INVALID_LANGUAGE_PAIR", "当前仅支持中文和印尼语互译。");
  }

  return direction;
}

export function validateVoiceUpload(
  file: Express.Multer.File | undefined
): asserts file is Express.Multer.File {
  if (!file) {
    throw createApiError(400, "AUDIO_REQUIRED", "请上传音频文件。");
  }

  if (!file.mimetype.startsWith("audio/")) {
    throw createApiError(400, "INVALID_AUDIO_TYPE", "请上传有效的音频文件。");
  }
}

export function validatePhotoUpload(
  file: Express.Multer.File | undefined
): asserts file is Express.Multer.File {
  if (!file) {
    throw createApiError(400, "IMAGE_REQUIRED", "请上传图片文件。");
  }

  if (!file.mimetype.startsWith("image/")) {
    throw createApiError(400, "INVALID_IMAGE_TYPE", "请上传有效的图片文件。");
  }
}

export function validateTtsRequest(body: unknown) {
  const payload = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const text = getSingleString(payload.text);

  if (!text) {
    throw createApiError(400, "TEXT_REQUIRED", "请输入要朗读的文本。");
  }

  if (text.length > MAX_TTS_TEXT_LENGTH) {
    throw createApiError(
      400,
      "TEXT_TOO_LONG",
      `文本太长，请控制在 ${MAX_TTS_TEXT_LENGTH} 个字符以内。`
    );
  }

  const language = parseSupportedLanguage(
    payload.language,
    "INVALID_TTS_LANGUAGE",
    "请选择有效的朗读语言。"
  );

  return { text, language };
}
