import { open } from "node:fs/promises";
import path from "node:path";

export type PhotoArchiveCategory =
  | "All"
  | "Mirrorless"
  | "Pocket";

export const PHOTO_ARCHIVE_FOLDER_NAME = "COCO Gallery - 사진 보관소";

export const PHOTO_ARCHIVE_DIR = path.join(process.cwd(), PHOTO_ARCHIVE_FOLDER_NAME);

export const PHOTO_SUBFOLDER_PRESETS: Array<{
  folderName: string;
  category: Exclude<PhotoArchiveCategory, "All">;
  label: string;
  icon: string;
}> = [
  { folderName: "미러리스 앨범", category: "Mirrorless", label: "미러리스 앨범", icon: "📸" },
  { folderName: "포켓 갤러리", category: "Pocket", label: "포켓 갤러리", icon: "📱" },
];

export const PHOTO_CATEGORY_LABEL_MAP: Record<PhotoArchiveCategory, string> = {
  All: "전체",
  Mirrorless: "미러리스 앨범",
  Pocket: "포켓 갤러리",
};

export const PHOTO_MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
};

export function isSupportedPhotoFile(filename: string): boolean {
  const base = path.basename(filename);
  if (!base || base.startsWith(".")) return false;
  const ext = path.extname(base).toLowerCase();
  return ext in PHOTO_MIME_TYPES;
}

export function getPhotoMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return PHOTO_MIME_TYPES[ext] || "application/octet-stream";
}

export function resolvePhotoCategoryFromFolder(topFolderName: string | null): PhotoArchiveCategory {
  if (!topFolderName) return "All";
  const normalized = topFolderName.trim().normalize("NFC").toLowerCase();

  if (
    normalized === "미러리스 앨범" ||
    normalized === "미러리스앨범" ||
    normalized === "미러리스" ||
    normalized === "mirrorless"
  ) {
    return "Mirrorless";
  }
  if (
    normalized === "포켓 갤러리" ||
    normalized === "포켓갤러리" ||
    normalized === "포켓" ||
    normalized === "pocket"
  ) {
    return "Pocket";
  }

  return "All";
}

export function parsePhotoDisplayName(filename: string): {
  title: string;
  author: string;
} {
  const baseName = path.basename(filename, path.extname(filename)).trim();
  const dashIndex = baseName.indexOf(" - ");
  if (dashIndex > 0) {
    return {
      title: baseName.slice(0, dashIndex).trim(),
      author: baseName.slice(dashIndex + 3).trim() || "COCO",
    };
  }
  return {
    title: baseName || filename,
    author: "COCO",
  };
}

function parsePngDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    if (width > 0 && height > 0) return { width, height };
  }
  return null;
}

function parseGifDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 10) return null;
  const sig = buf.subarray(0, 6).toString("ascii");
  if (sig === "GIF87a" || sig === "GIF89a") {
    const width = buf.readUInt16LE(6);
    const height = buf.readUInt16LE(8);
    if (width > 0 && height > 0) return { width, height };
  }
  return null;
}

function parseWebpDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 30) return null;
  if (buf.subarray(0, 4).toString("ascii") !== "RIFF" || buf.subarray(8, 12).toString("ascii") !== "WEBP") {
    return null;
  }
  const chunkType = buf.subarray(12, 16).toString("ascii");
  if (chunkType === "VP8 " && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    if (width > 0 && height > 0) return { width, height };
  } else if (chunkType === "VP8L" && buf.length >= 25) {
    const b1 = buf[21];
    const b2 = buf[22];
    const b3 = buf[23];
    const b4 = buf[24];
    const width = 1 + (((b2 & 0x3f) << 8) | b1);
    const height = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
    if (width > 0 && height > 0) return { width, height };
  } else if (chunkType === "VP8X" && buf.length >= 30) {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    if (width > 0 && height > 0) return { width, height };
  }
  return null;
}

function parseJpegDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;
    // Standalone markers without length
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      if (marker === 0xd9 || marker === 0xda) break;
      continue;
    }
    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2) break;
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && offset + 7 < buf.length) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      if (width > 0 && height > 0) return { width, height };
    }
    offset += segLen;
  }
  return null;
}

export async function readPhotoDimensions(
  filePath: string
): Promise<{ width?: number; height?: number }> {
  const ext = path.extname(filePath).toLowerCase();
  if (ext !== ".png" && ext !== ".jpg" && ext !== ".jpeg" && ext !== ".webp" && ext !== ".gif") {
    return {};
  }

  let handle: Awaited<ReturnType<typeof open>> | null = null;
  try {
    handle = await open(filePath, "r");
    const buffer = Buffer.alloc(65536);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const slice = buffer.subarray(0, bytesRead);

    if (ext === ".png") return parsePngDimensions(slice) ?? {};
    if (ext === ".gif") return parseGifDimensions(slice) ?? {};
    if (ext === ".webp") return parseWebpDimensions(slice) ?? {};
    if (ext === ".jpg" || ext === ".jpeg") return parseJpegDimensions(slice) ?? {};
    return {};
  } catch {
    return {};
  } finally {
    await handle?.close().catch(() => {});
  }
}
