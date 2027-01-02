const MAX_SOURCE_BYTES = 2 * 1024 * 1024;
const MAX_AVATAR_BYTES = 32 * 1024;
const SIDE = 256;

/** Decode locally and upload only a small square JPEG, never the original. */
export async function prepareAvatar(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > MAX_SOURCE_BYTES) {
    throw new Error("Choose a JPEG, PNG, or WebP image of 2 MB or less.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Invalid image");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIDE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image processing is not supported by this browser.");
    const crop = Math.min(image.naturalWidth, image.naturalHeight);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.drawImage(image, (image.naturalWidth - crop) / 2, (image.naturalHeight - crop) / 2, crop, crop, 0, 0, SIDE, SIDE);
    for (const quality of [0.85, 0.7, 0.55, 0.4]) {
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (jpeg && jpeg.size > 0 && jpeg.size <= MAX_AVATAR_BYTES) {
        return new File([jpeg], "avatar.jpg", { type: "image/jpeg" });
      }
    }
    throw new Error("Could not optimize this image. Choose another photo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
