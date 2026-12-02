import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema } from "../../_lib/db.js";

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const { results } = await DB.prepare("SELECT id, filename, content_type, size, created_at FROM media ORDER BY created_at DESC").all();
  return jsonResponse({
    media: (results || []).map((m) => ({ ...m, url: `/api/media/${m.id}` })),
  });
}

export async function onRequestPost(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB, MEDIA_BUCKET } = context.env;
  await ensureSchema(DB);

  try {
    const contentType = context.request.headers.get("Content-Type") || "";
    let filename = `photo-${Date.now()}.jpg`;
    let mime = "image/jpeg";
    let base64 = "";
    let size = 0;

    if (contentType.includes("multipart/form-data")) {
      const form = await context.request.formData();
      const file = form.get("file");
      if (!file || typeof file === "string") {
        return jsonResponse({ error: "No file uploaded" }, 400);
      }
      filename = file.name || filename;
      mime = file.type || mime;
      const buf = await file.arrayBuffer();
      size = buf.byteLength;
      if (size > 2 * 1024 * 1024 && !MEDIA_BUCKET) {
        return jsonResponse({ error: "Файл завеликий (макс. 2 МБ). Будь ласка, зменшіть розмір фото." }, 413);
      }
      base64 = arrayBufferToBase64(buf);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      if (MEDIA_BUCKET) {
        await MEDIA_BUCKET.put(id, buf, { httpMetadata: { contentType: mime } });
      }
      await DB.prepare("INSERT INTO media (id, filename, content_type, size, data_base64) VALUES (?, ?, ?, ?, ?)")
        .bind(id, filename, mime, size, MEDIA_BUCKET ? "" : base64)
        .run();
      return jsonResponse({ ok: true, id, url: `/api/media/${id}`, filename, size }, 201);
    } else {
      const b = await context.request.json();
      filename = b.filename || filename;
      mime = b.content_type || mime;
      base64 = String(b.data_base64 || "").replace(/^data:[^;]+;base64,/, "");
      size = Math.floor((base64.length * 3) / 4);
      if (size > 2 * 1024 * 1024 && !MEDIA_BUCKET) {
        return jsonResponse({ error: "Файл завеликий (макс. 2 МБ)" }, 413);
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      await DB.prepare("INSERT INTO media (id, filename, content_type, size, data_base64) VALUES (?, ?, ?, ?, ?)")
        .bind(id, filename, mime, size, base64)
        .run();
      return jsonResponse({ ok: true, id, url: `/api/media/${id}`, filename, size }, 201);
    }
  } catch (err) {
    return jsonResponse({ error: "Upload failed", detail: String(err) }, 500);
  }
}

export async function onRequestDelete(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB, MEDIA_BUCKET } = context.env;
  const id = new URL(context.request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "id required" }, 400);
  if (MEDIA_BUCKET) {
    await MEDIA_BUCKET.delete(id).catch(() => {});
  }
  await DB.prepare("DELETE FROM media WHERE id = ?").bind(id).run();
  return jsonResponse({ ok: true });
}
