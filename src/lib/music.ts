import path from "node:path";

export const MUSIC_FOLDER_NAME = "COCO Gallery - 음악 카페";

export const MUSIC_DIR = path.join(process.cwd(), MUSIC_FOLDER_NAME);

export const YOUTUBE_LIST_FILENAME = "유튜브 음악 목록.txt";

export interface YoutubeTrackEntry {
  id: string;
  videoId: string;
  title: string;
  artist?: string;
  watchUrl: string;
  embedUrl: string;
}

export const AUDIO_MIME_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
};

export function isSupportedAudioFile(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return ext in AUDIO_MIME_TYPES;
}

export function getAudioMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return AUDIO_MIME_TYPES[ext] || "application/octet-stream";
}

export function parseTrackDisplayName(filename: string): {
  title: string;
  artist: string;
} {
  const baseName = path.basename(filename, path.extname(filename)).trim();
  const dashIndex = baseName.indexOf(" - ");
  if (dashIndex > 0) {
    return {
      title: baseName.slice(0, dashIndex).trim(),
      artist: baseName.slice(dashIndex + 3).trim() || "COCO Music Cafe",
    };
  }
  return {
    title: baseName || filename,
    artist: "COCO Music Cafe",
  };
}

export function extractYoutubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();

    if (host === "youtu.be") {
      const candidate = url.pathname.split("/").filter(Boolean)[0];
      return candidate && /^[A-Za-z0-9_-]{6,20}$/.test(candidate) ? candidate : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && /^[A-Za-z0-9_-]{6,20}$/.test(vParam)) {
        return vParam;
      }

      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length >= 2 && ["embed", "shorts", "live", "v"].includes(parts[0])) {
        const candidate = parts[1];
        return candidate && /^[A-Za-z0-9_-]{6,20}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function parseYoutubeListText(content: string): YoutubeTrackEntry[] {
  const entries: YoutubeTrackEntry[] = [];
  const lines = content.split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) return;

    const parts = line
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const urlCandidate = parts[parts.length - 1];
    const videoId = extractYoutubeVideoId(urlCandidate);
    if (!videoId) return;

    let title = `유튜브 추천 곡 ${entries.length + 1}`;
    let artist: string | undefined;

    if (parts.length >= 3) {
      title = parts[0];
      artist = parts[1];
    } else if (parts.length === 2) {
      title = parts[0];
    }

    entries.push({
      id: `${videoId}-${index}`,
      videoId,
      title,
      artist,
      watchUrl: urlCandidate,
      embedUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
    });
  });

  return entries;
}
