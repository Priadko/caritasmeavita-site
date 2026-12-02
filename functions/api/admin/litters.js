import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema } from "../../_lib/db.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const { results } = await DB.prepare("SELECT * FROM litters ORDER BY sort_order ASC, id DESC").all();
  return jsonResponse({
    litters: (results || []).map((l) => ({ ...l, puppies: JSON.parse(l.puppies_json || "[]") })),
  });
}

export async function onRequestPost(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  const res = await DB.prepare(
    `INSERT INTO litters (code, title_uk, title_en, dob, sire, dam, status, summary_uk, summary_en, pedigree_image, puppies_json, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      b.code || "", b.title_uk || "", b.title_en || "", b.dob || "",
      b.sire || "", b.dam || "", b.status || "planned",
      b.summary_uk || "", b.summary_en || "", b.pedigree_image || "",
      JSON.stringify(Array.isArray(b.puppies) ? b.puppies : []),
      Number(b.sort_order || 0)
    )
    .run();
  return jsonResponse({ ok: true, id: res.meta?.last_row_id }, 201);
}

export async function onRequestPut(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  if (!b.id) return jsonResponse({ error: "Litter id required" }, 400);
  await DB.prepare(
    `UPDATE litters SET
       code=?, title_uk=?, title_en=?, dob=?, sire=?, dam=?, status=?,
       summary_uk=?, summary_en=?, pedigree_image=?, puppies_json=?, sort_order=?
     WHERE id=?`
  )
    .bind(
      b.code || "", b.title_uk || "", b.title_en || "", b.dob || "",
      b.sire || "", b.dam || "", b.status || "planned",
      b.summary_uk || "", b.summary_en || "", b.pedigree_image || "",
      JSON.stringify(Array.isArray(b.puppies) ? b.puppies : []),
      Number(b.sort_order || 0), b.id
    )
    .run();
  return jsonResponse({ ok: true });
}

export async function onRequestDelete(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  const id = new URL(context.request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "id required" }, 400);
  await DB.prepare("DELETE FROM litters WHERE id = ?").bind(id).run();
  return jsonResponse({ ok: true });
}
