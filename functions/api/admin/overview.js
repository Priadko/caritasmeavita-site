import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema } from "../../_lib/db.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  if (!DB) return jsonResponse({ error: "D1 database not bound" }, 500);

  await ensureSchema(DB);
  const [postsByCat, dogsCount, littersCount, qTotal, qNew, mediaCount] = await Promise.all([
    DB.prepare("SELECT category, COUNT(*) as c FROM posts GROUP BY category").all(),
    DB.prepare("SELECT COUNT(*) as c FROM dogs").first(),
    DB.prepare("SELECT COUNT(*) as c FROM litters").first(),
    DB.prepare("SELECT COUNT(*) as c FROM questionnaires").first(),
    DB.prepare("SELECT COUNT(*) as c FROM questionnaires WHERE status = 'new'").first(),
    DB.prepare("SELECT COUNT(*) as c FROM media").first(),
  ]);

  const cats = {};
  for (const r of postsByCat.results || []) cats[r.category] = r.c;

  return jsonResponse({
    posts_blog: cats.blog || 0,
    posts_news: cats.news || 0,
    posts_photo: (cats.photo || 0) + (cats.litter || 0),
    dogs: dogsCount?.c || 0,
    litters: littersCount?.c || 0,
    questionnaires_total: qTotal?.c || 0,
    questionnaires_new: qNew?.c || 0,
    media_count: mediaCount?.c || 0,
  });
}
