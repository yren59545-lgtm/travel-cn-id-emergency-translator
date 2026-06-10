import { useEffect, useRef, useState } from "react";
import type { PhotoTranslationResponse, SupportedLanguage } from "@travel-translator/shared";
import { ApiClientError, translatePhoto } from "../lib/api";
import {
  compressImageForUpload,
  MAX_IMAGE_UPLOAD_BYTES,
  validateImageFile
} from "../lib/imageCompression";
import { TARGET_LANGUAGE_OPTIONS } from "../lib/languages";
import { OFFLINE_AI_MESSAGE, useOnlineStatus } from "../lib/useOnlineStatus";
import { ResultCard } from "./ResultCard";

type PhotoStatus = "idle" | "compressing" | "ready" | "uploading" | "success" | "error";

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiClientError || error instanceof Error ? error.message : fallback;
}

export function PhotoTranslator() {
  const isOnline = useOnlineStatus();
  const [targetLang, setTargetLang] = useState<SupportedLanguage>("id-ID");
  const [status, setStatus] = useState<PhotoStatus>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadImage, setUploadImage] = useState<File | null>(null);
  const [result, setResult] = useState<PhotoTranslationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function resetPhoto() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setUploadImage(null);
    setResult(null);
    setError(null);
    setCopied(false);
    setStatus("idle");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFile(file: File | undefined) {
    setResult(null);
    setCopied(false);
    setError(null);

    if (!file) {
      return;
    }

    const validation = validateImageFile(file);

    if (!validation.ok) {
      setError(validation.message);
      setUploadImage(null);
      setStatus("error");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl(URL.createObjectURL(file));
    setStatus("compressing");

    try {
      const compressed = await compressImageForUpload(file);

      if (compressed.size > MAX_IMAGE_UPLOAD_BYTES) {
        throw new Error("图片太大，请选择 10 MB 以内的图片。");
      }

      setUploadImage(compressed);
      setStatus("ready");
    } catch (compressError) {
      setUploadImage(null);
      setError(getErrorMessage(compressError, "图片压缩失败，请重新选择图片。"));
      setStatus("error");
    }
  }

  async function translateSelectedPhoto() {
    if (!uploadImage) {
      setError("请先拍照或选择图片。");
      setStatus("error");
      return;
    }

    if (!isOnline) {
      setError(OFFLINE_AI_MESSAGE);
      setStatus("error");
      return;
    }

    setStatus("uploading");
    setError(null);

    try {
      const response = await translatePhoto({
        image: uploadImage,
        targetLang
      });
      setResult(response);
      setCopied(false);
      setStatus("success");
    } catch (uploadError) {
      setError(getErrorMessage(uploadError, "图片上传失败，请稍后再试。"));
      setStatus("error");
    }
  }

  async function copyTranslation() {
    if (!result?.translation || !navigator.clipboard) {
      return;
    }

    await navigator.clipboard.writeText(result.translation);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  const isBusy = status === "compressing" || status === "uploading";
  const canTranslate = Boolean(uploadImage) && !isBusy && isOnline;
  const canRetry = Boolean(uploadImage) && status === "error" && !isBusy && isOnline;

  return (
    <section className="tool-panel" aria-labelledby="photo-title">
      <div className="section-heading">
        <div>
          <h2 id="photo-title">拍照翻译</h2>
          <p>适合标识、菜单、票据、警示、酒店和交通通知。</p>
        </div>
      </div>

      {!isOnline ? <p className="error-text">{OFFLINE_AI_MESSAGE}</p> : null}

      <label className="field-label">
        <span>目标语言</span>
        <select
          value={targetLang}
          onChange={(event) => setTargetLang(event.target.value as SupportedLanguage)}
          disabled={isBusy}
        >
          {TARGET_LANGUAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <div className="photo-picker">
        <input
          ref={fileInputRef}
          id="photo-input"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => void handleFile(event.target.files?.[0])}
          disabled={isBusy}
        />
        <label className="button-like" htmlFor="photo-input">
          拍照 / 选择图片
        </label>
      </div>

      {previewUrl ? (
        <div className="image-preview">
          <img src={previewUrl} alt="待翻译图片预览" />
        </div>
      ) : null}

      <div className="action-grid">
        <button type="button" onClick={translateSelectedPhoto} disabled={!canTranslate}>
          {status === "uploading" ? "翻译中..." : "翻译图片"}
        </button>
        {canRetry ? (
          <button type="button" className="secondary-button" onClick={translateSelectedPhoto}>
            重试翻译
          </button>
        ) : null}
        <button type="button" className="secondary-button" onClick={resetPhoto} disabled={isBusy}>
          重新拍照
        </button>
      </div>

      <div className={`status-line ${status}`} role="status">
        {status === "idle" ? "请选择或拍摄一张图片。" : null}
        {status === "compressing" ? "正在压缩图片..." : null}
        {status === "ready" ? "图片已准备好。" : null}
        {status === "uploading" ? "正在上传并翻译..." : null}
        {status === "success" ? "翻译完成。" : null}
        {status === "error" ? error : null}
      </div>

      {result ? (
        <ResultCard title="图片翻译结果">
          <div className="result-block">
            <span>识别到的文字</span>
            <p>{result.detectedText || "未识别到旅行相关文字。"}</p>
          </div>
          <div className="result-block highlight">
            <span>译文</span>
            <p>{result.translation || "暂无译文。"}</p>
          </div>
          <div className="result-block">
            <span>场景说明</span>
            <p>{result.context}</p>
          </div>
          {result.warnings.length > 0 ? (
            <div className="result-block">
              <span>提醒</span>
              <ul>
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="ai-note">图片识别和翻译由 AI 模拟服务生成，真实接入将在后续阶段完成。</p>
          <button type="button" onClick={copyTranslation}>
            {copied ? "已复制" : "复制译文"}
          </button>
        </ResultCard>
      ) : null}
    </section>
  );
}
