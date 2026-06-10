const PREFERRED_AUDIO_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

export function browserSupportsAudioRecording() {
  return Boolean(
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
      typeof MediaRecorder !== "undefined"
  );
}

export function getSupportedAudioMimeType() {
  if (typeof MediaRecorder === "undefined") {
    return undefined;
  }

  return PREFERRED_AUDIO_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}
