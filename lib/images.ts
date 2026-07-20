import crypto from "node:crypto";
import sharp from "sharp";
import type { ProcessedPhoto } from "@/lib/types";

async function averageHash(bytes: Buffer): Promise<string> {
  const pixels = await sharp(bytes).resize(8, 8, { fit: "fill" }).greyscale().raw().toBuffer();
  const average = pixels.reduce((sum, value) => sum + value, 0) / pixels.length;
  let bits = "";
  for (const pixel of pixels) bits += pixel >= average ? "1" : "0";
  return BigInt(`0b${bits}`).toString(16).padStart(16, "0");
}

export function hamming(a: string, b: string): number {
  let value = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  while (value) {
    count += Number(value & 1n);
    value >>= 1n;
  }
  return count;
}

export async function processPhoto(
  croppedFile: File,
  participantIndex: number,
  participantName: string,
  originalFile?: File,
): Promise<ProcessedPhoto> {
  const sourceFile = originalFile || croppedFile;
  if (!sourceFile.type.startsWith("image/") || !croppedFile.type.startsWith("image/")) {
    throw new Error(`${participantName}: select an image file.`);
  }
  if (sourceFile.size > 10 * 1024 * 1024) {
    throw new Error(`${participantName}: original image exceeds 10 MB.`);
  }

  const originalRaw = Buffer.from(await sourceFile.arrayBuffer());
  const cropRaw = Buffer.from(await croppedFile.arrayBuffer());
  const originalSource = sharp(originalRaw, { failOn: "warning" }).rotate();
  const originalMeta = await originalSource.metadata();
  if (!originalMeta.width || !originalMeta.height) throw new Error(`${participantName}: unreadable image.`);
  if (Math.min(originalMeta.width, originalMeta.height) < 600) {
    throw new Error(`${participantName}: image is too small; minimum shorter side is 600 px.`);
  }

  const printBytes = await sharp(cropRaw, { failOn: "warning" })
    .rotate()
    .resize(1200, 1500, { fit: "cover", position: "centre" })
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();
  const originalBytes = await originalSource.jpeg({ quality: 94, mozjpeg: true }).toBuffer();

  return {
    participantIndex,
    participantName,
    originalBytes,
    printBytes,
    sha256: crypto.createHash("sha256").update(originalRaw).digest("hex"),
    perceptualHash: await averageHash(printBytes),
    width: 1200,
    height: 1500,
  };
}

export function ensureDistinctPhotos(photos: ProcessedPhoto[]): void {
  for (let first = 0; first < photos.length; first += 1) {
    for (let second = first + 1; second < photos.length; second += 1) {
      if (
        photos[first].sha256 === photos[second].sha256 ||
        hamming(photos[first].perceptualHash, photos[second].perceptualHash) <= 5
      ) {
        throw new Error(
          "Doubles require two different participant photographs. The two uploads appear identical or nearly identical.",
        );
      }
    }
  }
}
