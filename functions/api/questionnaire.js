import { jsonResponse } from "../_lib/auth.js";
import { ensureSchema, getSettingsMap } from "../_lib/db.js";
import { sendTelegramNotification, sendEmailNotification } from "../_lib/notify.js";

export async function onRequestPost(context) {
  const { env, request } = context;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const preferredContact = Array.isArray(body.preferred_contact)
      ? body.preferred_contact.join(", ")
      : String(body.preferred_contact || "").trim();
    const timeline = String(body.timeline || "").trim();
    const lang = body.lang === "en" ? "en" : "uk";
    const answers = Array.isArray(body.answers) ? body.answers : [];

    if (!name || (!email && !phone)) {
      return jsonResponse({ error: "Name and contact info (email or phone) are required" }, 400);
    }

    let insertedId = null;
    let settings = {};

    if (env.DB) {
      await ensureSchema(env.DB);
      settings = await getSettingsMap(env.DB);
      const res = await env.DB.prepare(
        `INSERT INTO questionnaires (name, email, phone, preferred_contact, timeline, answers_json, lang, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`
      )
        .bind(name, email, phone, preferredContact, timeline, JSON.stringify(answers), lang)
        .run();
      insertedId = res.meta?.last_row_id || null;
    }

    const record = {
      id: insertedId,
      name,
      email,
      phone,
      preferred_contact: preferredContact,
      timeline,
      lang,
    };

    const [tgRes, emailRes] = await Promise.all([
      sendTelegramNotification(env, settings, record, answers),
      sendEmailNotification(env, settings, record, answers),
    ]);

    if (env.DB && insertedId) {
      await env.DB.prepare("UPDATE questionnaires SET telegram_sent = ?, email_sent = ? WHERE id = ?")
        .bind(tgRes.sent ? 1 : 0, emailRes.sent ? 1 : 0, insertedId)
        .run();
    }

    return jsonResponse({
      ok: true,
      id: insertedId,
      telegram_sent: tgRes.sent,
      email_sent: emailRes.sent,
    });
  } catch (err) {
    console.error("POST /api/questionnaire error:", err);
    return jsonResponse({ error: "Failed to submit questionnaire", detail: String(err) }, 500);
  }
}
