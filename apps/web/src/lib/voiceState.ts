export type VoiceStatus = "idle" | "recording" | "uploading" | "success" | "error";

export interface VoiceUiState {
  status: VoiceStatus;
  error: string | null;
}

export type VoiceUiAction =
  | { type: "start-recording" }
  | { type: "submit-recording" }
  | { type: "success" }
  | { type: "error"; message: string }
  | { type: "reset" };

export const initialVoiceUiState: VoiceUiState = {
  status: "idle",
  error: null
};

export function voiceUiReducer(state: VoiceUiState, action: VoiceUiAction): VoiceUiState {
  switch (action.type) {
    case "start-recording":
      return { status: "recording", error: null };
    case "submit-recording":
      return { status: "uploading", error: null };
    case "success":
      return { status: "success", error: null };
    case "error":
      return { status: "error", error: action.message };
    case "reset":
      return initialVoiceUiState;
    default:
      return state;
  }
}
