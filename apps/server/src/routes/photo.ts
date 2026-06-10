import { Router } from "express";
import multer from "multer";
import { asyncHandler } from "../lib/errors.js";
import { getOpenAiService } from "../lib/openai.js";
import {
  MAX_PHOTO_FILE_BYTES,
  parseSupportedLanguage,
  validatePhotoUpload
} from "../lib/validation.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PHOTO_FILE_BYTES,
    files: 1
  }
});

export const photoRouter = Router();

photoRouter.post(
  "/translate",
  upload.single("image"),
  asyncHandler(async (request, response) => {
    validatePhotoUpload(request.file);
    const targetLanguage = parseSupportedLanguage(
      request.body.targetLang,
      "INVALID_TARGET_LANGUAGE",
      "请选择有效的目标语言。"
    );
    const result = await getOpenAiService(request).translatePhoto({
      targetLanguage,
      image: request.file
    });

    response.json(result);
  })
);
