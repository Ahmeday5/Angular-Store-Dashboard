const MAX_SIDE = 1000;
/** Tried in turn until the picture is small enough for the server. */
const QUALITIES = [0.85, 0.7, 0.5];
const MAX_BYTES = 290_000;

/** Makes a chosen picture small enough to store. Returns null when it is not a picture. */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let smallest: Blob | null = null;
  for (const quality of QUALITIES) {
    // Browsers that cannot write WebP fall back to PNG.
    smallest = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (smallest && smallest.size <= MAX_BYTES) break;
  }
  return smallest;
}
