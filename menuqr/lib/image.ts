/** Shared client-side image handling for menu photos and logos. */

export const MAX_DIM = 1200;
export const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Downscale an image file to at most MAX_DIM on its longest edge and re-encode
 * it as WebP. Runs in the browser (canvas). Falls back to the original file if
 * the canvas isn't available.
 */
export async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob ?? file), "image/webp", 0.82),
  );
}
