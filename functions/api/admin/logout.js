import { clearSessionCookie, jsonResponse } from "../../_lib/auth.js";

export async function onRequestPost(context) {
  return jsonResponse({ ok: true }, 200, {
    "Set-Cookie": clearSessionCookie(context.request),
  });
}
