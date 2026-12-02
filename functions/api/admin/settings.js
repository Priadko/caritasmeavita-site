import { requireAdmin, hashPassword, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema, getSettingsMap, setSetting } from "../../_lib/db.js";
import { sendTelegramNotification, sendEmailNotification } from "../../_lib/notify.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const raw = await getSettingsMap(DB);
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === "admin_password_hash") continue;
    out[k] = v;
  }
  out.has_telegram_env = Boolean(context.env.TELEGRAM_BOT_TOKEN && context.env.TELEGRAM_CHAT_ID);
  out.has_resend_env = Boolean(context.env.RESEND_API_KEY);
  return jsonResponse({ settings: out });
}

export async function onRequestPut(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const body = await context.request.json();

  if (body.new_password && String(body.new_password).length >= 6) {
    const hashed = await hashPassword(String(body.new_password));
    await setSetting(DB, "admin_password_hash", hashed);
  }

  const updates = body.settings || {};
  for (const [k, v] of Object.entries(updates)) {
    if (k === "admin_password_hash" || k === "has_telegram_env" || k === "has_resend_env") continue;
    await setSetting(DB, k, typeof v === "string" ? v : JSON.stringify(v));
  }

  return jsonResponse({ ok: true });
}

export async function onRequestPost(context) {
  if (!(await requireAdmin(context))) return jsonResponse({ error: "Unauthorized" }, 401);
  const { DB } = context.env;
  await ensureSchema(DB);
  const body = await context.request.json();
  const settings = await getSettingsMap(DB);

  const sampleRecord = {
    id: "TEST",
    name: "Тестова заявка (Caritas Mea Vita)",
    email: "test@caritasmeavita.com",
    phone: "+380503362863",
    preferred_contact: "Telegram, E-mail",
    timeline: "Тестова перевірка сповіщень",
    lang: "uk",
  };
  const sampleAnswers = [
    { step: 1, question: "Статус", answer: "Це тестове повідомлення з адмін-панелі Caritas Mea Vita." },
  ];

  if (body.action === "test_telegram") {
    const res = await sendTelegramNotification(context.env, settings, sampleRecord, sampleAnswers);
    return jsonResponse(res, res.sent ? 200 : 400);
  }
  if (body.action === "test_email") {
    const res = await sendEmailNotification(context.env, settings, sampleRecord, sampleAnswers);
    return jsonResponse(res, res.sent ? 200 : 400);
  }

  return jsonResponse({ error: "Unknown action" }, 400);
}
