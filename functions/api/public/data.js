import { ensureSchema, getSettingsMap, seedDatabase } from "../../_lib/db.js";

const SECRET_KEYS = new Set([
  "admin_password_hash",
  "telegram_bot_token",
  "telegram_chat_id",
  "resend_api_key",
  "brevo_api_key",
]);

export async function onRequestGet(context) {
  const { env, request } = context;

  try {
    if (!env.DB) {
      // Fallback if D1 binding is not yet attached
      const assetResp = await env.ASSETS.fetch(new URL("/data/seed.json", request.url));
      return new Response(assetResp.body, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=60",
          "X-Data-Source": "seed-fallback",
        },
      });
    }

    await ensureSchema(env.DB);
    const postCount = await env.DB.prepare("SELECT COUNT(*) as c FROM posts").first();
    if (!postCount || postCount.c === 0) {
      try {
        const seedResp = await env.ASSETS.fetch(new URL("/data/seed.json", request.url));
        if (seedResp.ok) {
          const seedData = await seedResp.json();
          await seedDatabase(env.DB, seedData);
        }
      } catch (seedErr) {
        console.error("Auto-seed error:", seedErr);
      }
    }

    const [rawSettings, dogsRes, littersRes, postsRes] = await Promise.all([
      getSettingsMap(env.DB),
      env.DB.prepare("SELECT * FROM dogs WHERE visible = 1 ORDER BY sort_order ASC, id ASC").all(),
      env.DB.prepare("SELECT * FROM litters ORDER BY sort_order ASC, id DESC").all(),
      env.DB.prepare("SELECT * FROM posts WHERE published = 1 ORDER BY id ASC").all(),
    ]);

    const settings = {};
    for (const [k, v] of Object.entries(rawSettings)) {
      if (!SECRET_KEYS.has(k)) {
        try {
          settings[k] = v.startsWith("[") || v.startsWith("{") ? JSON.parse(v) : v;
        } catch {
          settings[k] = v;
        }
      }
    }

    const dogs = (dogsRes.results || []).map((d) => ({
      ...d,
      gallery: JSON.parse(d.gallery_json || "[]"),
    }));

    const litters = (littersRes.results || []).map((l) => ({
      ...l,
      puppies: JSON.parse(l.puppies_json || "[]"),
    }));

    const posts = (postsRes.results || []).map((p) => ({
      ...p,
      images: JSON.parse(p.images_json || "[]"),
    }));

    return new Response(JSON.stringify({ settings, dogs, litters, posts }), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
        "X-Data-Source": "d1",
      },
    });
  } catch (err) {
    console.error("GET /api/public/data error:", err);
    return new Response(JSON.stringify({ error: "Failed to load site data", detail: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}
