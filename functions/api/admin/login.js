import {
  verifyPassword,
  createSessionToken,
  makeSessionCookie,
  jsonResponse,
} from "../../_lib/auth.js";
import { ensureSchema, getSettingsMap } from "../../_lib/db.js";

export async function onRequestPost(context) {
  const { env, request } = context;
  try {
    const body = await request.json();
    const password = String(body.password || "");
    if (!password) {
      return jsonResponse({ error: "Password is required" }, 400);
    }

    let storedHash = null;
    if (env.DB) {
      await ensureSchema(env.DB);
      const settings = await getSettingsMap(env.DB);
      storedHash = settings.admin_password_hash || null;
    }

    const expected = storedHash || env.ADMIN_PASSWORD || "caritas2026";
    const ok = await verifyPassword(password, expected);
    if (!ok) {
      return jsonResponse({ error: "Невірний пароль / Invalid password" }, 401);
    }

    const token = await createSessionToken(env, "admin");
    return jsonResponse(
      { ok: true, using_default_password: !storedHash && !env.ADMIN_PASSWORD },
      200,
      { "Set-Cookie": makeSessionCookie(token, request) }
    );
  } catch (err) {
    return jsonResponse({ error: "Login failed", detail: String(err) }, 500);
  }
}
