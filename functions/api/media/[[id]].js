import { ensureSchema } from "../../_lib/db.js";

export async function onRequestGet(context) {
  const { env, params } = context;
  const id = Array.isArray(params.id) ? params.id.join("/") : params.id;
  if (!id) return new Response("Not Found", { status: 404 });

  try {
    if (env.MEDIA_BUCKET) {
      const obj = await env.MEDIA_BUCKET.get(id);
      if (obj) {
        return new Response(obj.body, {
          headers: {
            "Content-Type": obj.httpMetadata?.contentType || "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    }

    if (env.DB) {
      await ensureSchema(env.DB);
      const row = await env.DB.prepare("SELECT content_type, data_base64 FROM media WHERE id = ?").bind(id).first();
      if (row) {
        const binaryStr = atob(row.data_base64);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        return new Response(bytes, {
          headers: {
            "Content-Type": row.content_type || "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    }

    return new Response("Not Found", { status: 404 });
  } catch (err) {
    return new Response("Error loading media", { status: 500 });
  }
}
