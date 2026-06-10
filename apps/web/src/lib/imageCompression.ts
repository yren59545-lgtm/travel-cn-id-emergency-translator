export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;

export interface FileLikeForValidation {
  name?: string;
  size: number;
  type: string;
}

export type FileValidationResult =
  | { ok: true }
  | { ok: false; code: "NOT_IMAGE" | "IMAGE_TOO_LARGE"; message: string };

export function validateImageFile(file: FileLikeForValidation): FileValidationResult {
  if (!file.type.startsWith("image/")) {
    return { ok: false, code: "NOT_IMAGE", message: "请选择图片文件。" };
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, code: "IMAGE_TOO_LARGE", message: "图片太大，请选择 10 MB 以内的图片。" };
  }

  return { ok: true };
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("image-load-failed"));
    };
    image.src = objectUrl;
  });
}

function getScaledSize(width: number, height: number) {
  const longestSide = Math.max(width, height);

  if (longestSide <= MAX_IMAGE_DIMENSION) {
    return { width, height };
  }

  const scale = MAX_IMAGE_DIMENSION / longestSide;
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale)
  };
}

export async function compressImageForUpload(file: File): Promise<File> {
  const validation = validateImageFile(file);

  if (!validation.ok) {
    throw new Error(validation.message);
  }

  if (file.type === "image/gif") {
    return file;
  }

  try {
    const image = await loadImage(file);
    const size = getScaledSize(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("canvas-unavailable");
    }

    context.drawImage(image, 0, 0, size.width, size.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
    });

    if (!blob) {
      throw new Error("compression-failed");
    }

    if (blob.size >= file.size && file.size <= MAX_IMAGE_UPLOAD_BYTES) {
      return file;
    }

    return new File([blob], file.name.replace(/\.[^.]+$/, "") || "photo.jpg", {
      type: "image/jpeg"
    });
  } catch {
    throw new Error("图片压缩失败，请重新选择图片。");
  }
}
