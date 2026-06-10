import { useEffect, useReducer, useRef, useState } from "react";
import type { LanguageDirection, VoiceTranslationResponse } from "@travel-translator/shared";
import { ApiClientError, synthesizeSpeech, translateVoice } from "../lib/api";
import { browserSupportsAudioRecording, getSupportedAudioMimeType } from "../lib/audioRecorder";
import { DIRECTION_OPTIONS } from "../lib/languages";
import { OFFLINE_AI_MESSAGE, useOnlineStatus } from "../lib/useOnlineStatus";
import { initialVoiceUiState, voiceUiReducer } from "../lib/voiceState";
import { LanguageDirectionToggle } from "./LanguageDirectionToggle";
import { ResultCard } from "./ResultCard";

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiClientError || error instanceof Error ? error.message : fallback;
}

function isPermissionDenied(error: unknown) {
  return error instanceof DOMException && ["NotAllowedError", "SecurityError"].includes(error.name);
}

export function VoiceTranslator() {
  const isOnline = useOnlineStatus();
  const [direction, setDirection] = useState<LanguageDirection>(DIRECTION_OPTIONS[0]);
  const [state, dispatch] = useReducer(voiceUiReducer, initialVoiceUiState);
  const [result, setResult] = useState<VoiceTranslationResponse | null>(null);
  const [lastRecording, setLastRecording] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [ttsMessage, setTtsMessage] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function uploadRecording(audio: Blob) {
    if (!isOnline) {
      dispatch({ type: "error", message: OFFLINE_AI_MESSAGE });
      return;
    }

    try {
      const response = await translateVoice({
        audio,
        sourceLang: direction.source,
        targetLang: direction.target
      });
      setResult(response);
      setCopied(false);
      setTtsMessage(null);
      dispatch({ type: "success" });
    } catch (error) {
      dispatch({ type: "error", message: getErrorMessage(error, "音频上传失败，请稍后再试。") });
    }
  }

  async function startRecording() {
    setResult(null);
    setTtsError(null);
    setTtsMessage(null);

    if (!isOnline) {
      dispatch({ type: "error", message: OFFLINE_AI_MESSAGE });
      return;
    }

    if (!browserSupportsAudioRecording()) {
      dispatch({ type: "error", message: "当前浏览器不支持录音功能。" });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedAudioMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      streamRef.current = stream;
      chunksRef.current = [];
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      recorder.onerror = () => {
        stopTracks();
        dispatch({ type: "error", message: "录音失败，请重新尝试。" });
      };
      recorder.onstop = () => {
        const audio = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm"
        });
        stopTracks();

        if (audio.size === 0) {
          dispatch({ type: "error", message: "没有录到声音，请重新尝试。" });
          return;
        }

        setLastRecording(audio);
        void uploadRecording(audio);
      };

      recorder.start();
      dispatch({ type: "start-recording" });
    } catch (error) {
      stopTracks();
      dispatch({
        type: "error",
        message: isPermissionDenied(error)
          ? "无法使用麦克风，请在浏览器设置中允许麦克风权限。"
          : "录音失败，请重新尝试。"
      });
    }
  }

  function stopAndTranslate() {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state !== "recording") {
      dispatch({ type: "error", message: "录音尚未开始，请重新尝试。" });
      return;
    }

    dispatch({ type: "submit-recording" });
    recorder.stop();
  }

  function resetRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    stopTracks();
    setResult(null);
    setLastRecording(null);
    setCopied(false);
    setTtsError(null);
    setTtsMessage(null);
    dispatch({ type: "reset" });
  }

  function retryLastRecording() {
    if (lastRecording) {
      dispatch({ type: "submit-recording" });
      void uploadRecording(lastRecording);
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

  async function playTranslation() {
    if (!result?.translation) {
      return;
    }

    if (!isOnline) {
      setTtsError("当前离线，无法生成语音。");
      return;
    }

    setTtsLoading(true);
    setTtsError(null);
    setTtsMessage(null);

    try {
      const audioBlob = await synthesizeSpeech({
        text: result.translation,
        language: result.targetLanguage
      });
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.onended = () => URL.revokeObjectURL(audioUrl);
      audio.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        setTtsError("播放失败，请稍后再试。");
      };
      await audio.play();
      setTtsMessage("已播放 AI 生成的模拟语音。");
    } catch (error) {
      setTtsError(getErrorMessage(error, "播放失败，请稍后再试。"));
    } finally {
      setTtsLoading(false);
    }
  }

  const isRecording = state.status === "recording";
  const isUploading = state.status === "uploading";
  const isBusy = isUploading || ttsLoading;
  const canRetry = Boolean(lastRecording) && state.status === "error" && isOnline && !isBusy;

  return (
    <section className="tool-panel" aria-labelledby="voice-title">
      <div className="section-heading">
        <div>
          <h2 id="voice-title">语音翻译</h2>
          <p>录音后上传到本地后端模拟翻译，适合旅行和应急场景。</p>
        </div>
      </div>

      {!isOnline ? <p className="error-text">{OFFLINE_AI_MESSAGE}</p> : null}

      <LanguageDirectionToggle value={direction} disabled={isRecording || isBusy} onChange={setDirection} />

      <div className="action-grid">
        <button type="button" onClick={startRecording} disabled={!isOnline || isRecording || isBusy}>
          开始录音
        </button>
        <button type="button" onClick={stopAndTranslate} disabled={!isRecording}>
          停止并翻译
        </button>
        <button type="button" className="secondary-button" onClick={resetRecording} disabled={isBusy}>
          重新录音
        </button>
        {canRetry ? (
          <button type="button" className="secondary-button" onClick={retryLastRecording}>
            重试翻译
          </button>
        ) : null}
      </div>

      <div className={`status-line ${state.status}`} role="status">
        {state.status === "idle" ? "准备录音。" : null}
        {state.status === "recording" ? "正在录音..." : null}
        {state.status === "uploading" ? "正在上传并翻译..." : null}
        {state.status === "success" ? "翻译完成。" : null}
        {state.status === "error" ? state.error : null}
      </div>

      {result ? (
        <ResultCard title="语音翻译结果">
          <div className="result-block">
            <span>原文转写</span>
            <p>{result.transcript}</p>
          </div>
          <div className="result-block highlight">
            <span>译文</span>
            <p>{result.translation}</p>
          </div>
          {result.notes ? (
            <div className="result-block">
              <span>备注</span>
              <p>{result.notes}</p>
            </div>
          ) : null}
          <p className="ai-note">译文和播放语音由 AI 模拟服务生成，真实接入将在后续阶段完成。</p>
          <div className="action-grid">
            <button type="button" onClick={copyTranslation}>
              {copied ? "已复制" : "复制译文"}
            </button>
            <button type="button" onClick={playTranslation} disabled={!isOnline || ttsLoading}>
              {ttsLoading ? "生成语音中..." : "播放译文"}
            </button>
          </div>
          {ttsMessage ? <p className="status-line success">{ttsMessage}</p> : null}
          {ttsError ? <p className="error-text">{ttsError}</p> : null}
        </ResultCard>
      ) : null}
    </section>
  );
}
