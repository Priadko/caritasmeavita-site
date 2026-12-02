import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { seedDatabase } from "../../_lib/db.js";

export async function onRequestPost(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { env, request } = context;
  if (!env.DB) return jsonResponse({ error: "D1 database not bound" }, 500);
  const seedResp = await env.ASSETS.fetch(new URL("/data/seed.json", request.url));
  if (!seedResp.ok) return jsonResponse({ error: "seed.json not found" }, 500);
  const seedData = await seedResp.json();
  const res = await seedDatabase(env.DB, seedData);
  return jsonResponse({ ok: true, ...res });
}
