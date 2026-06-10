import { Router } from "express";
import { asyncHandler } from "../lib/errors.js";
import { getOpenAiService } from "../lib/openai.js";
import { validateTtsRequest } from "../lib/validation.js";

export const ttsRouter = Router();

ttsRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const input = validateTtsRequest(request.body);
    const result = await getOpenAiService(request).synthesizeSpeech(input);

    response
      .status(200)
      .setHeader("Content-Type", result.contentType)
      .setHeader("X-AI-Generated", result.generatedBy)
      .send(result.audio);
  })
);
