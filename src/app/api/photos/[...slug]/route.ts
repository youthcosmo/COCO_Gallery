import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { PHOTO_ARCHIVE_DIR, getPhotoMimeType, isSupportedPhotoFile } from "@/lib/photos";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await params;

  if (!Array.isArray(slug) || slug.length === 0) {
    return Response.json({ error: "사진 경로가 올바르지 않습니다." }, { status: 400 });
  }

  const decodedSegments: string[] = [];
  for (const segment of slug) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return Response.json({ error: "잘못된 파일 경로입니다." }, { status: 400 });
    }

    if (
      !decoded ||
      decoded === "." ||
      decoded === ".." ||
      decoded.startsWith(".") ||
      decoded.includes("/") ||
      decoded.includes("\\")
    ) {
      return Response.json({ error: "허용되지 않는 경로입니다." }, { status: 400 });
    }
    decodedSegments.push(decoded);
  }

  const filename = decodedSegments[decodedSegments.length - 1];
  if (!isSupportedPhotoFile(filename)) {
    return Response.json({ error: "지원하지 않는 사진 형식입니다." }, { status: 400 });
  }

  const rootDir = path.resolve(PHOTO_ARCHIVE_DIR);
  const targetPath = path.resolve(rootDir, ...decodedSegments);
  if (!targetPath.startsWith(rootDir + path.sep)) {
    return Response.json({ error: "접근할 수 없는 경로입니다." }, { status: 403 });
  }

  try {
    const fileStat = await stat(targetPath);
    if (!fileStat.isFile()) {
      return Response.json({ error: "사진 파일을 찾을 수 없습니다." }, { status: 404 });
    }

    const contentType = getPhotoMimeType(filename);
    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Length": String(fileStat.size),
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      "X-Content-Type-Options": "nosniff",
    };

    if (contentType === "image/svg+xml") {
      headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
    }

    const stream = createReadStream(targetPath);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 200,
      headers,
    });
  } catch {
    return Response.json({ error: "사진 파일을 불러올 수 없습니다." }, { status: 404 });
  }
}
