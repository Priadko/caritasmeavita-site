import { requireAdmin, jsonResponse } from "../../_lib/auth.js";
import { ensureSchema, getSettingsMap } from "../../_lib/db.js";

export async function onRequestGet(context) {
  const session = await requireAdmin(context);
  if (!session) {
    return jsonResponse({ authenticated: false }, 200);
  }
  let hasCustomHash = false;
  if (context.env.DB) {
    await ensureSchema(context.env.DB);
    const settings = await getSettingsMap(context.env.DB);
    hasCustomHash = Boolean(settings.admin_password_hash);
  }
  return jsonResponse({
    authenticated: true,
    user: session.u,
    using_default_password: !hasCustomHash && !context.env.ADMIN_PASSWORD,
  });
}
