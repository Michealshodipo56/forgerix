import { decode, encode } from "jpeg-js";
import { describe, expect, it } from "vitest";

import { MAX_AVATAR_BYTES, normalizeAvatar } from "./avatar-thumbnail";

function sample(width = 256, height = 256) {
  return encode({ width, height, data: Buffer.alloc(width * height * 4, 150), comments: ["synthetic private camera note"] }, 70).data;
}

describe("bounded durable profile thumbnail", () => {
  it("decodes and re-encodes a real valid image without private metadata", () => {
    const url = normalizeAvatar(sample(), "image/jpeg");
    expect(url).toMatch(/^data:image\/jpeg;base64,/);
    const result = Buffer.from(url.split(",")[1], "base64");
    expect(result.length).toBeLessThanOrEqual(MAX_AVATAR_BYTES);
    const image = decode(result);
    expect(image.width).toBe(256);
    expect(image.height).toBe(256);
    expect(image.comments ?? []).not.toContain("synthetic private camera note");
  });
  it("rejects arbitrary bytes, wrong MIME, overlong data, and malformed JPEGs", () => {
    expect(() => normalizeAvatar(Buffer.from("not an image"), "image/jpeg")).toThrow();
    expect(() => normalizeAvatar(sample(), "image/svg+xml")).toThrow();
    expect(() => normalizeAvatar(Buffer.alloc(MAX_AVATAR_BYTES + 1), "image/jpeg")).toThrow();
    expect(() => normalizeAvatar(Buffer.from([0xff,0xd8,0x12,0x34,0xff,0xd9]), "image/jpeg")).toThrow();
  });
  it("rejects dimensions above 256 even if compressed bytes are small", () => {
    expect(() => normalizeAvatar(sample(257, 100), "image/jpeg")).toThrow();
    expect(() => normalizeAvatar(sample(1024, 1024), "image/jpeg")).toThrow();
  });
});
