import { Router } from "express";
import multer from "multer";
import { asyncHandler } from "../lib/errors.js";
import { getOpenAiService } from "../lib/openai.js";
import {
  MAX_VOICE_FILE_BYTES,
  validateLanguagePair,
  validateVoiceUpload
} from "../lib/validation.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_VOICE_FILE_BYTES,
    files: 1
  }
});

export const voiceRouter = Router();

voiceRouter.post(
  "/translate",
  upload.single("audio"),
  asyncHandler(async (request, response) => {
    validateVoiceUpload(request.file);
    const direction = validateLanguagePair(request.body.sourceLang, request.body.targetLang);
    const result = await getOpenAiService(request).translateVoice({
      sourceLanguage: direction.source,
      targetLanguage: direction.target,
      audio: request.file
    });

    response.json(result);
  })
);
