import "server-only";

import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { PHOTO_MAX_BYTES, PHOTO_STORED_SIZE } from "@/lib/profile";

/** 128 random bits: a photo's address can't be guessed from the user's name. */
export function newPhotoId() {
  return randomBytes(16).toString("base64url");
}

/**
 * Turns an uploaded file into the square WebP we store, or returns null if it
 * isn't a usable picture. The upload itself is never stored or served: decoding
 * it and drawing a new image drops everything else in the file, such as the GPS
 * position phones add or a script hidden in it.
 */
export async function toProfilePhoto(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0 || file.size > PHOTO_MAX_BYTES) return null;
  const input = Buffer.from(await file.arrayBuffer());
  if (!isPicture(input)) return null;
  try {
    // The pixel limit stops "decompression bombs": tiny files that unpack to gigabytes.
    const output = await sharp(input, { limitInputPixels: 2048 * 2048, failOn: "error" })
      .autoOrient()
      .resize(PHOTO_STORED_SIZE, PHOTO_STORED_SIZE, { fit: "cover" })
      .flatten({ background: "#27272a" })
      .webp({ quality: 82 })
      .toBuffer();
    return new Uint8Array(output);
  } catch {
    return null; // damaged or too large
  }
}

// Looks at the first bytes, not at the name or type the browser claims. Only
// these three formats get as far as the image library (no SVG, which can load
// other files, and no rarely used formats).
function isPicture(bytes: Buffer) {
  const jpeg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP";
  return jpeg || png || webp;
}
