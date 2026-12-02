import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema } from "../../_lib/db.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const { results } = await DB.prepare("SELECT * FROM dogs ORDER BY sort_order ASC, id ASC").all();
  return jsonResponse({
    dogs: (results || []).map((d) => ({ ...d, gallery: JSON.parse(d.gallery_json || "[]") })),
  });
}

export async function onRequestPost(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  const slug = String(b.slug || b.name || `dog-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9\-]+/g, "-")
    .replace(/^-|-$/g, "");
  const res = await DB.prepare(
    `INSERT INTO dogs (slug, name, call_name_uk, call_name_en, sire, dam, quote_uk, quote_en, home_excerpt_uk, home_excerpt_en, bio_uk, bio_en, titles_uk, titles_en, pedigree_text_uk, pedigree_text_en, cover_image, portrait_image, show_image, pedigree_image, gallery_json, sort_order, visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug, b.name || "", b.call_name_uk || "", b.call_name_en || "",
      b.sire || "", b.dam || "", b.quote_uk || "", b.quote_en || "",
      b.home_excerpt_uk || "", b.home_excerpt_en || "", b.bio_uk || "", b.bio_en || "",
      b.titles_uk || "", b.titles_en || "", b.pedigree_text_uk || "", b.pedigree_text_en || "",
      b.cover_image || "", b.portrait_image || "", b.show_image || "", b.pedigree_image || "",
      JSON.stringify(Array.isArray(b.gallery) ? b.gallery : []),
      Number(b.sort_order || 0), b.visible === 0 ? 0 : 1
    )
    .run();
  return jsonResponse({ ok: true, id: res.meta?.last_row_id, slug }, 201);
}

export async function onRequestPut(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  if (!b.id) return jsonResponse({ error: "Dog id required" }, 400);
  await DB.prepare(
    `UPDATE dogs SET
       slug=?, name=?, call_name_uk=?, call_name_en=?, sire=?, dam=?,
       quote_uk=?, quote_en=?, home_excerpt_uk=?, home_excerpt_en=?,
       bio_uk=?, bio_en=?, titles_uk=?, titles_en=?,
       pedigree_text_uk=?, pedigree_text_en=?,
       cover_image=?, portrait_image=?, show_image=?, pedigree_image=?,
       gallery_json=?, sort_order=?, visible=?
     WHERE id=?`
  )
    .bind(
      b.slug, b.name || "", b.call_name_uk || "", b.call_name_en || "",
      b.sire || "", b.dam || "", b.quote_uk || "", b.quote_en || "",
      b.home_excerpt_uk || "", b.home_excerpt_en || "", b.bio_uk || "", b.bio_en || "",
      b.titles_uk || "", b.titles_en || "", b.pedigree_text_uk || "", b.pedigree_text_en || "",
      b.cover_image || "", b.portrait_image || "", b.show_image || "", b.pedigree_image || "",
      JSON.stringify(Array.isArray(b.gallery) ? b.gallery : []),
      Number(b.sort_order || 0), b.visible ? 1 : 0, b.id
    )
    .run();
  return jsonResponse({ ok: true });
}

export async function onRequestDelete(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  const id = new URL(context.request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "id required" }, 400);
  await DB.prepare("DELETE FROM dogs WHERE id = ?").bind(id).run();
  return jsonResponse({ ok: true });
}
