import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const mimeTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;

  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return NextResponse.json({ error: "Nama file tidak valid" }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = mimeTypes[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Format file tidak didukung" }, { status: 400 });
  }

  try {
    const filePath = path.join(process.cwd(), "public", "vehicles", filename);
    const buffer = await readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gambar tidak ditemukan" }, { status: 404 });
  }
}
