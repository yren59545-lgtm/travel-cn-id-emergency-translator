# Travel CN-ID Emergency Translator

## Project Notes

- Keep API keys on the server only. Never expose `OPENAI_API_KEY` to browser code.
- V0 should stay focused on Chinese-Indonesian emergency travel translation.
- Use mocked OpenAI responses in tests.
- Avoid logging raw audio, images, transcripts, translations, or other private user content by default.

## Planned Stack

- Frontend: React, TypeScript, Vite
- Backend: Node, Express, TypeScript
- Shared package: language constants and shared types
- Tests: Vitest
