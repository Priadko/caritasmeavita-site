import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema } from "../../_lib/db.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const { results } = await DB.prepare("SELECT * FROM questionnaires ORDER BY id DESC").all();
  return jsonResponse({
    questionnaires: (results || []).map((q) => ({
      ...q,
      answers: JSON.parse(q.answers_json || "[]"),
    })),
  });
}

export async function onRequestPatch(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const b = await context.request.json();
  if (!b.id) return jsonResponse({ error: "id required" }, 400);
  await DB.prepare("UPDATE questionnaires SET status = ?, notes = ? WHERE id = ?")
    .bind(b.status || "new", b.notes ?? "", b.id)
    .run();
  return jsonResponse({ ok: true });
}

export async function onRequestDelete(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  const id = new URL(context.request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "id required" }, 400);
  await DB.prepare("DELETE FROM questionnaires WHERE id = ?").bind(id).run();
  return jsonResponse({ ok: true });
}
