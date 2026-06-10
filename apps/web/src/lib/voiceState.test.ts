import { describe, expect, it } from "vitest";
import { initialVoiceUiState, voiceUiReducer } from "./voiceState";

describe("voice UI state transitions", () => {
  it("moves through recording, uploading, and success states", () => {
    const recording = voiceUiReducer(initialVoiceUiState, { type: "start-recording" });
    expect(recording).toEqual({ status: "recording", error: null });

    const uploading = voiceUiReducer(recording, { type: "submit-recording" });
    expect(uploading).toEqual({ status: "uploading", error: null });

    const success = voiceUiReducer(uploading, { type: "success" });
    expect(success).toEqual({ status: "success", error: null });
  });

  it("stores friendly error messages and can reset", () => {
    const failed = voiceUiReducer(initialVoiceUiState, {
      type: "error",
      message: "录音失败，请重新尝试。"
    });
    expect(failed).toEqual({ status: "error", error: "录音失败，请重新尝试。" });
    expect(voiceUiReducer(failed, { type: "reset" })).toEqual(initialVoiceUiState);
  });
});
