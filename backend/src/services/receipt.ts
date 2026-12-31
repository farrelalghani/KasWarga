import { config } from "../config.js";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export interface ReceiptValidationResult {
  valid: boolean;
  error?: string;
}

export function validateReceiptFile(file?: { mimetype: string; size: number }): ReceiptValidationResult {
  if (!file) {
    return { valid: true };
  }
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return {
      valid: false,
      error: "Format bukti struk wajib berupa JPEG, PNG, atau WebP.",
    };
  }
  if (file.size > config.maxReceiptBytes) {
    return {
      valid: false,
      error: "Ukuran bukti struk melebihi batas maksimal 1 MB.",
    };
  }
  return { valid: true };
}
