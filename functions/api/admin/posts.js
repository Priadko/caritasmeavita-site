import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema } from "../../_lib/db.js";

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || `post-${Date.now()}`;
}

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const url = new URL(context.request.url);
  const cat = url.searchParams.get("category");
  const stmt = cat && cat !== "all"
    ? DB.prepare("SELECT * FROM posts WHERE category = ? ORDER BY id DESC").bind(cat)
    : DB.prepare("SELECT * FROM posts ORDER BY id DESC");
  const { results } = await stmt.all();
  return jsonResponse({
    posts: (results || []).map((p) => ({ ...p, images: JSON.parse(p.images_json || "[]") })),
  });
}

export async function onRequestPost(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  const slug = slugify(b.slug || b.title_en || b.title_uk);
  const category = b.category || "blog";
  const origPath = b.orig_path || (category === "news" ? `/news/tpost/${slug}` : category === "photo" ? `/photo/tpost/${slug}` : `/tpost/${slug}`);
  const images = Array.isArray(b.images) ? b.images : [];

  const res = await DB.prepare(
    `INSERT INTO posts (slug, orig_path, category, date, cover_image, images_json, title_uk, excerpt_uk, body_html_uk, title_en, excerpt_en, body_html_en, published)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug,
      origPath,
      category,
      b.date || new Date().toLocaleDateString("uk-UA"),
      b.cover_image || images[0] || "",
      JSON.stringify(images),
      b.title_uk || "",
      b.excerpt_uk || "",
      b.body_html_uk || "",
      b.title_en || "",
      b.excerpt_en || "",
      b.body_html_en || "",
      b.published ? 1 : 0
    )
    .run();
  return jsonResponse({ ok: true, id: res.meta?.last_row_id, slug }, 201);
}

export async function onRequestPut(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  if (!b.id) return jsonResponse({ error: "Post id is required" }, 400);
  const images = Array.isArray(b.images) ? b.images : [];

  await DB.prepare(
    `UPDATE posts SET
       slug = ?, category = ?, date = ?, cover_image = ?, images_json = ?,
       title_uk = ?, excerpt_uk = ?, body_html_uk = ?,
       title_en = ?, excerpt_en = ?, body_html_en = ?,
       published = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      b.slug,
      b.category || "blog",
      b.date || "",
      b.cover_image || "",
      JSON.stringify(images),
      b.title_uk || "",
      b.excerpt_uk || "",
      b.body_html_uk || "",
      b.title_en || "",
      b.excerpt_en || "",
      b.body_html_en || "",
      b.published ? 1 : 0,
      b.id
    )
    .run();
  return jsonResponse({ ok: true });
}

export async function onRequestDelete(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  const url = new URL(context.request.url);
  const id = url.searchParams.get("id");
  if (!id) return jsonResponse({ error: "id required" }, 400);
  await DB.prepare("DELETE FROM posts WHERE id = ?").bind(id).run();
  return jsonResponse({ ok: true });
}
