import path from "node:path";

export const MUSIC_FOLDER_NAME = "COCO Gallery - 음악 카페";

export const MUSIC_DIR = path.join(process.cwd(), MUSIC_FOLDER_NAME);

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
