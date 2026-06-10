# Deployment And Mobile Testing

Phase 6 prepares the Travel CN-ID Emergency Translator PWA for production deployment and real-device QA. Do not deploy real secrets from this repository. Configure secrets only in the backend hosting provider.

## Recommended Hosting

Recommended simple production split:

- Frontend: static hosting such as Vercel, Netlify, Cloudflare Pages, Azure Static Web Apps, or any CDN-backed static host.
- Backend: Node/Express hosting such as Render, Fly.io, Railway, Azure App Service, Google Cloud Run, AWS App Runner, or a VPS with a process manager.

For the least friction, choose a provider pair that gives both HTTPS and environment-variable management. A practical default is Cloudflare Pages for the frontend plus Render, Fly.io, or Cloud Run for the backend.

## Build Outputs

Frontend:

```bash
npm run build --workspace @travel-translator/web
```

Deploy `apps/web/dist` as static assets.

Backend:

```bash
npm run build --workspace @travel-translator/server
```

Run `apps/server/dist/index.js` with Node.js 20 or newer.

## Environment Variables

Set these only in the backend environment:

```env
OPENAI_API_KEY=your-server-side-secret
OPENAI_TEXT_MODEL=gpt-4o-mini
OPENAI_TRANSCRIBE_MODEL=gpt-4o-mini-transcribe
OPENAI_TTS_MODEL=gpt-4o-mini-tts
OPENAI_TTS_VOICE=coral
WEB_ORIGIN=https://your-frontend.example
SERVER_PORT=8787
```

Rules:

- Never expose `OPENAI_API_KEY` to frontend code.
- Never commit real `.env` files.
- Use the hosting provider secret manager for production values.
- Keep `.env.example` as documentation only.

## CORS And API Routing

The backend allows requests from `WEB_ORIGIN`. In production, set `WEB_ORIGIN` to the exact HTTPS frontend origin, including protocol and host.

Recommended routing options:

- Same-origin proxy: serve the frontend at `https://app.example` and proxy `/api/*` to the backend. This is easiest for cookies, CORS, and mobile testing.
- Separate origins: host frontend and backend separately, then set `WEB_ORIGIN=https://app.example` on the backend.

If the frontend host supports rewrites, route:

```text
/api/* -> https://api.example/*
```

## HTTPS Requirement

Real mobile microphone access requires a secure context. Use HTTPS for the frontend in any phone test or production deployment. Camera capture is also more reliable on HTTPS.

`http://localhost` can work on desktop, but phones should use HTTPS through a tunnel, preview deployment, or trusted certificate.

## Health Check

Use the backend health route:

```text
GET /api/health
```

Expected response:

```json
{
  "ok": true,
  "service": "travel-cn-id-emergency-translator",
  "version": "0.1.0"
}
```

Configure hosting health checks to call `/api/health`.

## Production Safety

- Rate limiting: the current backend has basic in-memory rate limiting. Use provider or edge rate limiting before public launch.
- Upload size limits: keep audio at 25 MB and images at 10 MB unless product requirements change.
- Error handling: API responses should stay friendly Chinese JSON errors and should not include stack traces.
- Cost control: configure OpenAI usage limits, alerts, and provider-level request limits before opening public traffic.
- Logging: do not log raw audio, raw images, transcripts, translations, generated speech content, or private user content by default.
- Secrets: rotate keys if a secret is ever pasted into an unsafe channel or committed.

## Privacy Notes

- Uploaded audio and images are processed transiently by the backend request flow.
- The backend sends media/text to OpenAI only from server-side code.
- The frontend never reads `OPENAI_API_KEY`.
- Avoid storing uploaded files unless a future product requirement explicitly adds audited storage.

## Manual Mobile Testing Checklist

Before testing:

- Confirm frontend is served over HTTPS.
- Confirm backend is reachable over HTTPS or through a same-origin `/api` proxy.
- Confirm `WEB_ORIGIN` matches the frontend origin.
- Confirm `/api/health` returns `ok: true`.
- Confirm production secrets are set only in the backend host.

PWA install:

- Open the app on iOS Safari and Android Chrome.
- Add/install the PWA to the home screen.
- Launch from the installed icon.
- Confirm the app shell loads and bottom navigation works.

Microphone permission:

- Open the voice tab.
- Tap `开始录音`.
- Allow microphone access.
- Confirm denied permission shows a clear Chinese error.
- Confirm recording can be retried after permission is fixed.

Voice translation:

- Test `中文 -> 印尼语`.
- Test `印尼语 -> 中文`.
- Speak short emergency/travel phrases.
- Confirm transcript, translation, and notes render.
- Confirm copy translation works.
- Confirm slow requests show loading state and do not duplicate submissions.

TTS playback:

- Complete a voice translation.
- Tap `播放译文`.
- Confirm audio plays.
- Confirm playback failure shows a Chinese error.
- Confirm the UI says audio is AI-generated.

Photo upload and camera capture:

- Open the photo tab.
- Tap `拍照 / 选择图片`.
- Test rear camera capture where available.
- Test selecting an existing image.
- Confirm image preview appears.
- Confirm large/non-image files are rejected.
- Confirm detected text, translation, context, and warnings render.
- Confirm copy translation works.

Offline phrasebook:

- Open the app once while online.
- Switch the phone to airplane mode.
- Relaunch the installed PWA.
- Confirm the offline banner appears.
- Confirm AI translation is disabled.
- Confirm emergency phrasebook search and categories still work.

Slow network behavior:

- Use browser devtools or phone network throttling where available.
- Confirm loading states appear for voice/photo/TTS.
- Confirm retry buttons are usable after failures.
- Confirm no stack traces or raw provider errors appear in the UI.

## Troubleshooting

Microphone button fails:

- Confirm HTTPS.
- Confirm the browser supports `MediaRecorder`.
- Reset site permissions and allow microphone access again.

Photo capture does not open camera:

- Confirm mobile browser support for `capture="environment"`.
- Try selecting an existing image.
- Test another mobile browser.

API requests fail with CORS:

- Confirm backend `WEB_ORIGIN` exactly matches the frontend origin.
- Prefer a same-origin `/api` proxy if the host supports it.

OpenAI calls fail:

- Confirm `OPENAI_API_KEY` exists only on the backend host.
- Confirm model environment variables are set.
- Check provider usage limits and billing.
- Confirm API responses return friendly Chinese errors, not stack traces.

PWA does not install:

- Confirm HTTPS.
- Confirm `manifest.webmanifest` and service worker are served.
- Confirm icons are reachable.
- Test the production build, not only the dev server.
