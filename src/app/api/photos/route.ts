import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import {
  PHOTO_ARCHIVE_DIR,
  PHOTO_ARCHIVE_FOLDER_NAME,
  PHOTO_CATEGORY_LABEL_MAP,
  PHOTO_SUBFOLDER_PRESETS,
  PhotoArchiveCategory,
  isSupportedPhotoFile,
  parsePhotoDisplayName,
  readPhotoDimensions,
  resolvePhotoCategoryFromFolder,
} from "@/lib/photos";

export interface PhotoArchiveItem {
  id: string;
  filename: string;
  relativePath: string;
  folderLabel: string;
  category: PhotoArchiveCategory;
  categoryLabel: string;
  title: string;
  author: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  modifiedAt: string;
  url: string;
}

const MAX_SCAN_DEPTH = 3;

async function collectPhotoFiles(
  currentDir: string,
  topFolderName: string | null,
  relativeSegments: string[],
  depth: number
): Promise<PhotoArchiveItem[]> {
  if (depth > MAX_SCAN_DEPTH) return [];

  let entries;
  try {
    entries = await readdir(currentDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const sorted = entries
    .filter((entry) => !entry.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }));

  const results: PhotoArchiveItem[] = [];

  for (const entry of sorted) {
    const fullPath = path.join(currentDir, entry.name);
    const nextSegments = [...relativeSegments, entry.name];

    if (entry.isDirectory()) {
      const nextTopFolder = topFolderName ?? entry.name;
      const nested = await collectPhotoFiles(fullPath, nextTopFolder, nextSegments, depth + 1);
      results.push(...nested);
      continue;
    }

    if (!entry.isFile() || !isSupportedPhotoFile(entry.name)) {
      continue;
    }

    try {
      const [fileStat, dimensions] = await Promise.all([
        stat(fullPath),
        readPhotoDimensions(fullPath),
      ]);
      const category = resolvePhotoCategoryFromFolder(topFolderName);
      const { title, author } = parsePhotoDisplayName(entry.name);
      const relativePath = nextSegments.join("/");

      results.push({
        id: relativePath,
        filename: entry.name,
        relativePath,
        folderLabel: topFolderName || "기본(전체)",
        category,
        categoryLabel: PHOTO_CATEGORY_LABEL_MAP[category],
        title,
        author,
        sizeBytes: fileStat.size,
        width: dimensions.width,
        height: dimensions.height,
        modifiedAt: fileStat.mtime.toISOString(),
        url: `/api/photos/${nextSegments.map((seg) => encodeURIComponent(seg)).join("/")}`,
      });
    } catch {
      // Skip unreadable file entry
    }
  }

  return results;
}

export async function GET(request: Request) {
  // request.url 참조로 Cache Components 환경에서도 동적 목록 스캔 유지
  void request.url;

  const photos = await collectPhotoFiles(PHOTO_ARCHIVE_DIR, null, [], 0);

  const counts: Record<PhotoArchiveCategory, number> = {
    All: photos.length,
    Mirrorless: 0,
    Pocket: 0,
  };

  for (const photo of photos) {
    if (photo.category !== "All") {
      counts[photo.category] += 1;
    }
  }

  return Response.json(
    {
      folderName: PHOTO_ARCHIVE_FOLDER_NAME,
      subfolders: PHOTO_SUBFOLDER_PRESETS.map(({ folderName, category, label, icon }) => ({
        folderName,
        category,
        label,
        icon,
      })),
      counts,
      photos,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
