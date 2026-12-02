// Notification delivery for Buyer Questionnaires: Telegram Bot API + Email (Resend / Brevo)

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatAnswersText(record, answersList) {
  const lines = [
    `🐾 <b>Нова Анкета майбутнього власника #${record.id || ""}</b>`,
    `📅 ${new Date().toISOString().replace("T", " ").slice(0, 16)} UTC (${(record.lang || "uk").toUpperCase()})`,
    `━━━━━━━━━━━━━━━━━━`,
    `👤 <b>Ім'я:</b> ${escapeHtml(record.name)}`,
    `📧 <b>Email:</b> ${escapeHtml(record.email)}`,
    `📱 <b>Телефон:</b> ${escapeHtml(record.phone)}`,
    `💬 <b>Зв'язок:</b> ${escapeHtml(record.preferred_contact)}`,
    `🗓 <b>Коли планує:</b> ${escapeHtml(record.timeline)}`,
    `━━━━━━━━━━━━━━━━━━`,
  ];
  for (const item of answersList) {
    if (!item.answer) continue;
    lines.push(`<b>${item.step}. ${escapeHtml(item.question)}</b>\n${escapeHtml(item.answer)}`);
  }
  return lines.join("\n\n");
}

function formatAnswersEmailHtml(record, answersList, siteUrl) {
  const rows = answersList
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;background:#f8fafc;width:42%;vertical-align:top;font-weight:700;color:#00243f;">
          ${item.step}. ${escapeHtml(item.question)}
        </td>
        <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;vertical-align:top;color:#1e293b;">
          ${escapeHtml(item.answer || "—").replace(/\n/g, "<br>")}
        </td>
      </tr>`
    )
    .join("");

  return `
  <div style="font-family:Arial,sans-serif;max-width:720px;margin:0 auto;color:#00243f;">
    <div style="background:#00243f;color:#ffffff;padding:24px 28px;border-radius:10px 10px 0 0;">
      <h2 style="margin:0;letter-spacing:1px;">CARITAS MEA VITA — Нова Анкета #${record.id || ""}</h2>
      <p style="margin:6px 0 0;color:#e8e8e8;font-size:14px;">Анкета майбутнього власника цуценяти (${(record.lang || "uk").toUpperCase()})</p>
    </div>
    <div style="border:1px solid #cbd5e1;border-top:none;border-radius:0 0 10px 10px;overflow:hidden;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        ${rows}
      </table>
      <div style="padding:18px 24px;background:#f1f5f9;text-align:center;">
        <a href="${escapeHtml(siteUrl)}/admin" style="display:inline-block;background:#00243f;color:#fff;text-decoration:none;padding:10px 22px;border-radius:24px;font-weight:700;">Відкрити в адмін-панелі</a>
      </div>
    </div>
  </div>`;
}

export async function sendTelegramNotification(env, settings, record, answersList) {
  const token = settings.telegram_bot_token || env.TELEGRAM_BOT_TOKEN;
  const chatId = settings.telegram_chat_id || env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return { sent: false, reason: "Telegram bot token or chat ID not configured" };
  }

  const fullText = formatAnswersText(record, answersList);
  // Telegram message max length is 4096 chars; split cleanly if needed
  const chunks = [];
  let cur = "";
  for (const part of fullText.split("\n\n")) {
    if ((cur + "\n\n" + part).length > 3800) {
      if (cur) chunks.push(cur);
      cur = part;
    } else {
      cur = cur ? cur + "\n\n" + part : part;
    }
  }
  if (cur) chunks.push(cur);

  try {
    for (const text of chunks) {
      const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        return { sent: false, reason: `Telegram HTTP ${resp.status}: ${errText.slice(0, 200)}` };
      }
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, reason: String(err) };
  }
}

export async function sendEmailNotification(env, settings, record, answersList) {
  const toEmail = settings.notify_email || env.NOTIFY_EMAIL || "caritasmeavita@gmail.com";
  const resendKey = settings.resend_api_key || env.RESEND_API_KEY;
  const fromEmail = settings.email_from || env.EMAIL_FROM || "Caritas Mea Vita <onboarding@resend.dev>";
  const siteUrl = env.SITE_URL || "https://caritasmeavita.com";
  const subject = `🐾 Нова анкета власника: ${record.name || "Без імені"} (#${record.id || "new"})`;
  const html = formatAnswersEmailHtml(record, answersList, siteUrl);

  // 1. Primary: Resend API (free 3,000 emails/month, works seamlessly on Cloudflare Workers)
  if (resendKey) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: record.email || undefined,
          subject,
          html,
        }),
      });
      if (resp.ok) return { sent: true, provider: "resend" };
      const err = await resp.text();
      return { sent: false, reason: `Resend HTTP ${resp.status}: ${err.slice(0, 200)}` };
    } catch (err) {
      return { sent: false, reason: String(err) };
    }
  }

  // 2. Alternative: Brevo (Sendinblue) API (free 300 emails/day)
  const brevoKey = settings.brevo_api_key || env.BREVO_API_KEY;
  if (brevoKey) {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Caritas Mea Vita Website", email: toEmail },
          to: [{ email: toEmail }],
          replyTo: record.email ? { email: record.email, name: record.name || "" } : undefined,
          subject,
          htmlContent: html,
        }),
      });
      if (resp.ok) return { sent: true, provider: "brevo" };
      const err = await resp.text();
      return { sent: false, reason: `Brevo HTTP ${resp.status}: ${err.slice(0, 200)}` };
    } catch (err) {
      return { sent: false, reason: String(err) };
    }
  }

  return { sent: false, reason: "Email provider API key (Resend or Brevo) not configured yet" };
}
