import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import {
  MUSIC_DIR,
  MUSIC_FOLDER_NAME,
  isSupportedAudioFile,
  parseTrackDisplayName,
} from "@/lib/music";

export interface MusicTrackInfo {
  filename: string;
  title: string;
  artist: string;
  sizeBytes: number;
  url: string;
}

export async function GET(request: Request) {
  // request.url 참조로 Cache Components 환경에서도 동적 목록 스캔 유지
  void request.url;

  try {
    const entries = await readdir(MUSIC_DIR, { withFileTypes: true });
    const audioFiles = entries
      .filter((entry) => entry.isFile() && isSupportedAudioFile(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));

    const tracks: MusicTrackInfo[] = await Promise.all(
      audioFiles.map(async (filename) => {
        const info = await stat(path.join(MUSIC_DIR, filename));
        const { title, artist } = parseTrackDisplayName(filename);
        return {
          filename,
          title,
          artist,
          sizeBytes: info.size,
          url: `/api/music/${encodeURIComponent(filename)}`,
        };
      })
    );

    return Response.json(
      {
        folderName: MUSIC_FOLDER_NAME,
        tracks,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return Response.json(
      {
        folderName: MUSIC_FOLDER_NAME,
        tracks: [] as MusicTrackInfo[],
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
