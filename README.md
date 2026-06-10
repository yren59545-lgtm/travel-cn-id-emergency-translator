# Travel CN-ID Emergency Translator

Mobile-first Progressive Web App for emergency Chinese-Indonesian travel translation.

## Current Status

This repository is at Phase 6 preparation. The frontend voice, photo, and TTS flows call the Express backend API. The backend can use real OpenAI services when `OPENAI_API_KEY` is configured, and it falls back to deterministic mocks when no key is present. Tests use mocks and do not require a real API key.

- `apps/web`: Vite React TypeScript PWA frontend
- `apps/server`: Express TypeScript API for health, voice translation, photo translation, and TTS
- `packages/shared`: shared language constants, direction helpers, and API types
- Offline Chinese-Indonesian emergency phrasebook
- Basic PWA manifest and service worker app-shell caching
- Server-side OpenAI integration for transcription, text translation, vision/photo translation, and TTS

Deployment and real mobile testing guidance lives in [DEPLOYMENT.md](./DEPLOYMENT.md).

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Local Setup

```bash
npm install
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Put your real API key only in the local `.env` file:

```env
OPENAI_API_KEY=your-local-openai-api-key
OPENAI_TEXT_MODEL=gpt-4o-mini
OPENAI_TRANSCRIBE_MODEL=gpt-4o-mini-transcribe
OPENAI_TTS_MODEL=gpt-4o-mini-tts
OPENAI_TTS_VOICE=coral
WEB_ORIGIN=http://localhost:5173
SERVER_PORT=8787
```

Never put `OPENAI_API_KEY` in `apps/web`, browser code, checked-in files, screenshots, or prompts. The browser only talks to backend routes.

## Run Locally

Use two terminals:

```bash
npm run dev:server
```

```bash
npm run dev
```

The web app runs at `http://localhost:5173`.
The API server runs at `http://localhost:8787`.

If `OPENAI_API_KEY` is set in the server environment, the backend uses real OpenAI calls. If it is blank or missing, the backend uses deterministic mock responses.

## Checks

```bash
npm run typecheck
npm run test
npm run build
```

Tests inject mocks and do not require network access or a real API key. In the Codex Windows sandbox, Vite and Vitest may need escalation because esbuild/Vitest spawn helper processes.

## Manual Local Testing

Voice:

1. Start the backend with a local `.env` containing `OPENAI_API_KEY`.
2. Open the app and choose a direction.
3. Tap `开始录音`, speak a short travel phrase, then tap `停止并翻译`.
4. Confirm transcript, translation, and notes appear.
5. Tap `复制译文`.

TTS:

1. Complete a voice translation.
2. Tap `播放译文`.
3. Confirm playable audio returns from `/api/tts`.
4. Confirm failures show Chinese errors instead of stack traces.

Photo:

1. Open the `拍照` tab.
2. Tap `拍照 / 选择图片`.
3. Capture or select a sign, menu, receipt, ticket, warning label, medical label, hotel message, transport notice, or immigration notice.
4. Confirm preview/compression completes.
5. Tap `翻译图片`.
6. Confirm detected text, translation, context, and warnings render.

## Offline Behavior

When offline, AI voice/photo/TTS features are disabled and the app shows:

```text
当前离线：AI 翻译不可用，应急短语仍可使用
```

The phrasebook remains available offline after the app shell and assets are cached by the service worker.

## Privacy And Security

- `OPENAI_API_KEY` is read only by the server.
- The frontend does not call OpenAI directly.
- The backend does not log raw audio, raw images, transcripts, translations, generated speech content, or other private user content by default.
- Uploaded files are processed transiently by the backend request flow.
- API errors returned to the frontend are friendly Chinese JSON errors.
- Stack traces and raw model output are not returned to the frontend.
- Keep real keys out of git. Use local `.env` files or deployment secret stores.

## Known Limitations

- Realtime translation is not implemented.
- Production launch still needs provider-specific deployment setup and real phone QA.
- Model output quality depends on audio/photo clarity and selected model configuration.
- `MediaRecorder` support varies by browser and embedded webview.
- Audio playback may require a direct user gesture.
- Camera capture behavior varies by browser and operating system.
- In-memory rate limiting is basic and not distributed.

## Next Phase

Phase 7 should focus on deployment execution, production monitoring, and post-launch hardening once a target hosting provider is selected.
