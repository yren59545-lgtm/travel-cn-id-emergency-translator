import type {
  HealthResponse,
  PhotoTranslationResponse,
  SupportedLanguage,
  VoiceTranslationResponse
} from "@travel-translator/shared";

interface BackendErrorPayload {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

interface TranslateVoiceInput {
  audio: Blob;
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
}

interface TranslatePhotoInput {
  image: Blob;
  targetLang: SupportedLanguage;
}

interface SynthesizeSpeechInput {
  text: string;
  language: SupportedLanguage;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = "REQUEST_FAILED", status = 0) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

export function parseBackendErrorPayload(
  payload: unknown,
  status = 0,
  fallbackMessage = "请求失败，请稍后再试。"
) {
  const maybeError = payload as Partial<BackendErrorPayload>;

  if (
    maybeError &&
    maybeError.ok === false &&
    maybeError.error &&
    typeof maybeError.error.code === "string" &&
    typeof maybeError.error.message === "string"
  ) {
    return new ApiClientError(maybeError.error.message, maybeError.error.code, status);
  }

  return new ApiClientError(fallbackMessage, "REQUEST_FAILED", status);
}

function getNetworkErrorMessage(defaultMessage: string) {
  return navigator.onLine ? defaultMessage : "当前离线，请连接网络后再试。";
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T;
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  throw parseBackendErrorPayload(payload, response.status);
}

async function parseBlobResponse(response: Response): Promise<Blob> {
  if (response.ok) {
    return response.blob();
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  throw parseBackendErrorPayload(payload, response.status, "语音生成失败，请稍后再试。");
}

export async function checkHealth() {
  try {
    const response = await fetch("/api/health");
    return parseJsonResponse<HealthResponse>(response);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    throw new ApiClientError(getNetworkErrorMessage("无法连接服务器，请稍后再试。"));
  }
}

export async function translateVoice(input: TranslateVoiceInput) {
  const formData = new FormData();
  formData.append("sourceLang", input.sourceLang);
  formData.append("targetLang", input.targetLang);
  formData.append("audio", input.audio, "recording.webm");

  try {
    const response = await fetch("/api/voice/translate", {
      method: "POST",
      body: formData
    });

    return parseJsonResponse<VoiceTranslationResponse>(response);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    throw new ApiClientError(getNetworkErrorMessage("音频上传失败，请稍后再试。"));
  }
}

export async function translatePhoto(input: TranslatePhotoInput) {
  const formData = new FormData();
  formData.append("targetLang", input.targetLang);
  formData.append("image", input.image, "photo.jpg");

  try {
    const response = await fetch("/api/photo/translate", {
      method: "POST",
      body: formData
    });

    return parseJsonResponse<PhotoTranslationResponse>(response);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    throw new ApiClientError(getNetworkErrorMessage("图片上传失败，请稍后再试。"));
  }
}

export async function synthesizeSpeech(input: SynthesizeSpeechInput) {
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(input)
    });

    return parseBlobResponse(response);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    throw new ApiClientError(getNetworkErrorMessage("语音生成失败，请稍后再试。"));
  }
}
