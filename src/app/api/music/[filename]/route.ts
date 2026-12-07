import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { MUSIC_DIR, getAudioMimeType, isSupportedAudioFile } from "@/lib/music";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename: rawFilename } = await params;

  let decodedFilename: string;
  try {
    decodedFilename = decodeURIComponent(rawFilename);
  } catch {
    return Response.json({ error: "잘못된 파일 이름입니다." }, { status: 400 });
  }

  // 경로 이탈 방지
  const safeName = path.basename(decodedFilename);
  if (!safeName || safeName !== decodedFilename || !isSupportedAudioFile(safeName)) {
    return Response.json({ error: "지원하지 않는 음악 파일입니다." }, { status: 400 });
  }

  const filePath = path.join(MUSIC_DIR, safeName);

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) {
      return Response.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
    }

    const totalSize = fileStat.size;
    const contentType = getAudioMimeType(safeName);
    const rangeHeader = request.headers.get("range");

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(Number.parseInt(match[2], 10), totalSize - 1) : totalSize - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const chunkSize = end - start + 1;
      const stream = createReadStream(filePath, { start, end });
      return new Response(Readable.toWeb(stream) as ReadableStream, {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkSize),
        },
      });
    }

    const stream = createReadStream(filePath);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Accept-Ranges": "bytes",
        "Content-Length": String(totalSize),
      },
    });
  } catch {
    return Response.json({ error: "음악 파일을 불러올 수 없습니다." }, { status: 404 });
  }
}
