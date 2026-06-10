import cors from "cors";
import express from "express";
import { errorHandler, notFoundHandler } from "./lib/errors.js";
import { createOpenAiServiceFromEnv, type OpenAiService } from "./lib/openai.js";
import { createRateLimit } from "./lib/rateLimit.js";
import { healthRouter } from "./routes/health.js";
import { photoRouter } from "./routes/photo.js";
import { ttsRouter } from "./routes/tts.js";
import { voiceRouter } from "./routes/voice.js";

interface CreateAppOptions {
  openAiService?: OpenAiService;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:5173";

  app.locals.openAiService = options.openAiService ?? createOpenAiServiceFromEnv();

  app.use(cors({ origin: webOrigin }));
  app.use(express.json({ limit: "1mb" }));
  app.use(createRateLimit({ windowMs: 60_000, maxRequests: 60 }));

  app.use("/api/health", healthRouter);
  app.use("/api/voice", voiceRouter);
  app.use("/api/photo", photoRouter);
  app.use("/api/tts", ttsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
