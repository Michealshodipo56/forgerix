import { decode, encode } from "jpeg-js";

// Keep a single small, normalized profile image in the shared account row.
// This never stores the original upload or depends on a host's local disk.
export const MAX_AVATAR_BYTES = 32 * 1024;
const MAX_AVATAR_SIDE = 256;

export class AvatarValidationError extends Error {}

export function normalizeAvatar(buffer: Buffer, mime: string): string {
  if (mime !== "image/jpeg" || buffer.length < 4 || buffer.length > MAX_AVATAR_BYTES) {
    throw new AvatarValidationError("Please upload a JPEG thumbnail of 32 KB or less. Refresh the app if needed.");
  }
  if (buffer.readUInt16BE(0) !== 0xffd8 || buffer.readUInt16BE(buffer.length - 2) !== 0xffd9) {
    throw new AvatarValidationError("Invalid JPEG image");
  }
  try {
    const image = decode(buffer, {
      useTArray: true,
      formatAsRGBA: true,
      tolerantDecoding: false,
      maxResolutionInMP: 0.066,
      maxMemoryUsageInMB: 8,
    });
    if (!image.width || !image.height || image.width > MAX_AVATAR_SIDE || image.height > MAX_AVATAR_SIDE) {
      throw new Error("Invalid dimensions");
    }
    // Re-encoding removes all uploaded metadata and non-image payloads.
    for (const quality of [80, 65, 50]) {
      const normalized = encode({ width: image.width, height: image.height, data: image.data }, quality).data;
      if (normalized.length <= MAX_AVATAR_BYTES) {
        return `data:image/jpeg;base64,${normalized.toString("base64")}`;
      }
    }
  } catch {
    throw new AvatarValidationError("Invalid JPEG thumbnail; choose another image (up to 256 × 256 pixels)");
  }
  throw new AvatarValidationError("This thumbnail is too detailed; choose another image");
}
