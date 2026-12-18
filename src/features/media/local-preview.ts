export const maxImageBytes = 5 * 1024 * 1024;
const previews = new Map<string, string>();

export function imageSignature(bytes: Uint8Array) {
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n))
    return "image/png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg";
  if (
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}
export async function inspectImage(file: File) {
  if (file.size < 1 || file.size > maxImageBytes) throw new RangeError();
  const mimeType = imageSignature(
    new Uint8Array(await file.slice(0, 12).arrayBuffer()),
  );
  if (!mimeType || file.type !== mimeType) throw new TypeError();
  const decoded = await createImageBitmap(file);
  const { width, height } = decoded;
  decoded.close();
  if (!width || !height || width * height > 40_000_000) throw new RangeError();
  return { mimeType, sizeBytes: file.size, width, height };
}
export function setPreview(id: string, file: File) {
  releasePreview(id);
  previews.set(id, URL.createObjectURL(file));
}
export function releasePreview(id: string) {
  const previous = previews.get(id);
  if (previous) URL.revokeObjectURL(previous);
  previews.delete(id);
}
export const previewUrl = (id: string) => previews.get(id);
// A full page reload releases the document's object URLs.
