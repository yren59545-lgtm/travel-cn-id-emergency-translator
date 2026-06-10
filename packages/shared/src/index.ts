export type SupportedLanguage = "zh-CN" | "id-ID";

export interface LanguageDirection {
  source: SupportedLanguage;
  target: SupportedLanguage;
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthResponse {
  ok: true;
  service: string;
  version: string;
}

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

export type ApiResponse<T> = T | ApiErrorResponse;

export const SUPPORTED_DIRECTIONS: LanguageDirection[] = [
  { source: "zh-CN", target: "id-ID" },
  { source: "id-ID", target: "zh-CN" }
];

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  "zh-CN": "中文",
  "id-ID": "Bahasa Indonesia"
};

export function isSupportedLanguage(value: string): value is SupportedLanguage {
  return value === "zh-CN" || value === "id-ID";
}

export function getTargetLanguage(source: SupportedLanguage): SupportedLanguage {
  return source === "zh-CN" ? "id-ID" : "zh-CN";
}

export function isSupportedDirection(direction: LanguageDirection): boolean {
  return SUPPORTED_DIRECTIONS.some(
    (supported) =>
      supported.source === direction.source && supported.target === direction.target
  );
}
