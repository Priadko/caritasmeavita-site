"""
Local preview & integration test server for Caritas Mea Vita.
Emulates Cloudflare Pages clean URLs, legacy /tpost/* routes, and all /api/* Functions backed by local SQLite.
Usage: python _dev_server.py [port]
"""
import base64
import hashlib
import hmac
import http.cookies
import json
import mimetypes
import os
import re
import sqlite3
import sys
import time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent
PUB = ROOT / "public"
DB_PATH = ROOT / "local_dev.sqlite3"
SCHEMA_SQL = (ROOT / "schema.sql").read_text(encoding="utf-8")
SECRET = os.environ.get("SESSION_SECRET", "local-dev-secret-cmv")
DEFAULT_ADMIN_PASS = os.environ.get("ADMIN_PASSWORD", "caritas2026")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_and_seed():
    conn = get_db()
    conn.executescript(SCHEMA_SQL)
    c = conn.execute("SELECT COUNT(*) as c FROM posts").fetchone()["c"]
    if c == 0:
        seed = json.loads((PUB / "data" / "seed.json").read_text(encoding="utf-8"))
        for k, v in seed.get("settings", {}).items():
            conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
                (k, v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)),
            )
        for d in seed.get("dogs", []):
            conn.execute(
                """INSERT OR IGNORE INTO dogs (slug, name, call_name_uk, call_name_en, sire, dam, quote_uk, quote_en,
                   home_excerpt_uk, home_excerpt_en, bio_uk, bio_en, titles_uk, titles_en, pedigree_text_uk, pedigree_text_en,
                   cover_image, portrait_image, show_image, pedigree_image, gallery_json, sort_order, visible)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    d["slug"], d["name"], d["call_name_uk"], d["call_name_en"], d["sire"], d["dam"],
                    d["quote_uk"], d["quote_en"], d["home_excerpt_uk"], d["home_excerpt_en"],
                    d["bio_uk"], d["bio_en"], d["titles_uk"], d["titles_en"],
                    d["pedigree_text_uk"], d["pedigree_text_en"], d["cover_image"], d["portrait_image"],
                    d["show_image"], d["pedigree_image"], json.dumps(d.get("gallery", []), ensure_ascii=False),
                    d.get("sort_order", 0), d.get("visible", 1),
                ),
            )
        for l in seed.get("litters", []):
            conn.execute(
                """INSERT INTO litters (code, title_uk, title_en, dob, sire, dam, status, summary_uk, summary_en,
                   pedigree_image, puppies_json, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    l["code"], l["title_uk"], l["title_en"], l["dob"], l["sire"], l["dam"], l["status"],
                    l["summary_uk"], l["summary_en"], l["pedigree_image"], json.dumps(l.get("puppies", []), ensure_ascii=False),
                    l.get("sort_order", 0),
                ),
            )
        for p in seed.get("posts", []):
            conn.execute(
                """INSERT OR IGNORE INTO posts (slug, orig_path, category, date, cover_image, images_json,
                   title_uk, excerpt_uk, body_html_uk, title_en, excerpt_en, body_html_en, published)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)""",
                (
                    p["slug"], p.get("orig_path", ""), p["category"], p.get("date", ""), p.get("cover_image", ""),
                    json.dumps(p.get("images", []), ensure_ascii=False),
                    p["title_uk"], p.get("excerpt_uk", ""), p["body_html_uk"],
                    p["title_en"], p.get("excerpt_en", ""), p["body_html_en"],
                ),
            )
        conn.commit()
    conn.close()


def sign_token():
    payload = base64.b64encode(json.dumps({"u": "admin", "exp": int(time.time()) + 86400}).encode()).decode()
    sig = hmac.new(SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def verify_token(tok):
    if not tok or "." not in tok:
        return False
    payload, sig = tok.split(".", 1)
    exp_sig = hmac.new(SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, exp_sig):
        return False
    try:
        data = json.loads(base64.b64decode(payload))
        return data.get("exp", 0) > time.time()
    except Exception:
        return False


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        sys.stdout.write(f"[dev] {self.command} {self.path} -> {args[1] if len(args)>1 else ''}\n")

    def send_json(self, data, status=200, extra_headers=None):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self):
        n = int(self.headers.get("Content-Length", "0"))
        if n <= 0:
            return {}
        return json.loads(self.rfile.read(n).decode("utf-8"))

    def is_admin(self):
        ck = http.cookies.SimpleCookie(self.headers.get("Cookie") or "")
        m = ck.get("cmv_admin_session")
        return bool(m and verify_token(m.value))

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path == "/api/public/data":
            conn = get_db()
            settings = {}
            for r in conn.execute("SELECT key, value FROM settings").fetchall():
                if r["key"] in ("admin_password_hash", "telegram_bot_token", "telegram_chat_id", "resend_api_key", "brevo_api_key"):
                    continue
                v = r["value"]
                try:
                    settings[r["key"]] = json.loads(v) if v.startswith("[") or v.startswith("{") else v
                except Exception:
                    settings[r["key"]] = v
            dogs = [dict(r) | {"gallery": json.loads(r["gallery_json"] or "[]")} for r in conn.execute("SELECT * FROM dogs WHERE visible=1 ORDER BY sort_order, id").fetchall()]
            litters = [dict(r) | {"puppies": json.loads(r["puppies_json"] or "[]")} for r in conn.execute("SELECT * FROM litters ORDER BY sort_order, id DESC").fetchall()]
            posts = [dict(r) | {"images": json.loads(r["images_json"] or "[]")} for r in conn.execute("SELECT * FROM posts WHERE published=1 ORDER BY id").fetchall()]
            conn.close()
            return self.send_json({"settings": settings, "dogs": dogs, "litters": litters, "posts": posts})

        if path.startswith("/api/media/"):
            mid = path.split("/api/media/", 1)[1]
            conn = get_db()
            row = conn.execute("SELECT content_type, data_base64 FROM media WHERE id=?", (mid,)).fetchone()
            conn.close()
            if not row:
                return self.send_error(404)
            raw = base64.b64decode(row["data_base64"])
            self.send_response(200)
            self.send_header("Content-Type", row["content_type"])
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return

        if path == "/api/admin/me":
            return self.send_json({"authenticated": self.is_admin(), "using_default_password": True})

        if path.startswith("/api/admin/"):
            if not self.is_admin():
                return self.send_json({"error": "Unauthorized"}, 401)
            conn = get_db()
            if path == "/api/admin/overview":
                cats = {r["category"]: r["c"] for r in conn.execute("SELECT category, COUNT(*) as c FROM posts GROUP BY category").fetchall()}
                out = {
                    "posts_blog": cats.get("blog", 0),
                    "posts_news": cats.get("news", 0),
                    "posts_photo": cats.get("photo", 0) + cats.get("litter", 0),
                    "dogs": conn.execute("SELECT COUNT(*) FROM dogs").fetchone()[0],
                    "litters": conn.execute("SELECT COUNT(*) FROM litters").fetchone()[0],
                    "questionnaires_total": conn.execute("SELECT COUNT(*) FROM questionnaires").fetchone()[0],
                    "questionnaires_new": conn.execute("SELECT COUNT(*) FROM questionnaires WHERE status='new'").fetchone()[0],
                    "media_count": conn.execute("SELECT COUNT(*) FROM media").fetchone()[0],
                }
                conn.close()
                return self.send_json(out)
            if path == "/api/admin/questionnaires":
                rows = [dict(r) | {"answers": json.loads(r["answers_json"] or "[]")} for r in conn.execute("SELECT * FROM questionnaires ORDER BY id DESC").fetchall()]
                conn.close()
                return self.send_json({"questionnaires": rows})
            if path == "/api/admin/posts":
                rows = [dict(r) | {"images": json.loads(r["images_json"] or "[]")} for r in conn.execute("SELECT * FROM posts ORDER BY id DESC").fetchall()]
                conn.close()
                return self.send_json({"posts": rows})
            if path == "/api/admin/dogs":
                rows = [dict(r) | {"gallery": json.loads(r["gallery_json"] or "[]")} for r in conn.execute("SELECT * FROM dogs ORDER BY sort_order, id").fetchall()]
                conn.close()
                return self.send_json({"dogs": rows})
            if path == "/api/admin/litters":
                rows = [dict(r) | {"puppies": json.loads(r["puppies_json"] or "[]")} for r in conn.execute("SELECT * FROM litters ORDER BY sort_order, id DESC").fetchall()]
                conn.close()
                return self.send_json({"litters": rows})
            if path == "/api/admin/settings":
                s = {r["key"]: r["value"] for r in conn.execute("SELECT key, value FROM settings").fetchall() if r["key"] != "admin_password_hash"}
                conn.close()
                return self.send_json({"settings": s})
            if path == "/api/admin/upload":
                rows = [dict(r) | {"url": f"/api/media/{r['id']}"} for r in conn.execute("SELECT id, filename, content_type, size, created_at FROM media ORDER BY created_at DESC").fetchall()]
                conn.close()
                return self.send_json({"media": rows})
            conn.close()
            return self.send_json({"error": "Not found"}, 404)

        # Redirects
        if path == "/minischnauzer":
            self.send_response(301); self.send_header("Location", "/"); self.end_headers(); return
        if path.lower() == "/zayavka":
            self.send_response(302); self.send_header("Location", "/puppy#anketa"); self.end_headers(); return
        if path.lower() == "/pamyatka":
            self.send_response(301); self.send_header("Location", "/aboutbreed#faq"); self.end_headers(); return

        # Legacy post URLs -> post.html
        if re.match(r"^/(?:news/|photo/)?tpost/.+", path):
            return self.serve_file(PUB / "post.html")

        # Static files & clean URLs
        rel = path.lstrip("/")
        if not rel:
            return self.serve_file(PUB / "index.html")
        target = PUB / rel
        if target.is_file():
            return self.serve_file(target)
        html_target = PUB / f"{rel}.html"
        if html_target.is_file():
            return self.serve_file(html_target)
        self.send_error(404)

    def serve_file(self, fpath: Path):
        data = fpath.read_bytes()
        mime, _ = mimetypes.guess_type(str(fpath))
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/questionnaire":
            b = self.read_json()
            conn = get_db()
            cur = conn.execute(
                """INSERT INTO questionnaires (name, email, phone, preferred_contact, timeline, answers_json, lang, status)
                   VALUES (?,?,?,?,?,?,?,'new')""",
                (b.get("name", ""), b.get("email", ""), b.get("phone", ""), b.get("preferred_contact", ""), b.get("timeline", ""), json.dumps(b.get("answers", []), ensure_ascii=False), b.get("lang", "uk")),
            )
            conn.commit()
            qid = cur.lastrowid
            conn.close()
            return self.send_json({"ok": True, "id": qid, "telegram_sent": False, "email_sent": False})

        if path == "/api/admin/login":
            b = self.read_json()
            if b.get("password") != DEFAULT_ADMIN_PASS:
                return self.send_json({"error": "Невірний пароль"}, 401)
            tok = sign_token()
            return self.send_json({"ok": True, "using_default_password": True}, 200, {"Set-Cookie": f"cmv_admin_session={tok}; Path=/; HttpOnly; SameSite=Lax"})

        if path == "/api/admin/logout":
            return self.send_json({"ok": True}, 200, {"Set-Cookie": "cmv_admin_session=; Path=/; Max-Age=0"})

        if not self.is_admin():
            return self.send_json({"error": "Unauthorized"}, 401)

        if path == "/api/admin/posts":
            b = self.read_json()
            conn = get_db()
            slug = b.get("slug") or f"post-{int(time.time())}"
            cur = conn.execute(
                """INSERT INTO posts (slug, orig_path, category, date, cover_image, images_json, title_uk, excerpt_uk, body_html_uk, title_en, excerpt_en, body_html_en, published)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (slug, f"/tpost/{slug}", b.get("category", "blog"), b.get("date", ""), b.get("cover_image", ""), json.dumps(b.get("images", [])), b.get("title_uk", ""), b.get("excerpt_uk", ""), b.get("body_html_uk", ""), b.get("title_en", ""), b.get("excerpt_en", ""), b.get("body_html_en", ""), 1 if b.get("published") else 0),
            )
            conn.commit()
            pid = cur.lastrowid
            conn.close()
            return self.send_json({"ok": True, "id": pid, "slug": slug}, 201)

        if path == "/api/admin/seed":
            init_and_seed()
            return self.send_json({"ok": True})

        return self.send_json({"ok": True})

    def do_PUT(self):
        if not self.is_admin():
            return self.send_json({"error": "Unauthorized"}, 401)
        path = urlparse(self.path).path
        b = self.read_json()
        conn = get_db()
        if path == "/api/admin/settings":
            for k, v in (b.get("settings") or {}).items():
                conn.execute("INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (k, v if isinstance(v, str) else json.dumps(v)))
            conn.commit()
        elif path == "/api/admin/posts":
            conn.execute(
                """UPDATE posts SET slug=?, category=?, date=?, cover_image=?, images_json=?, title_uk=?, excerpt_uk=?, body_html_uk=?, title_en=?, excerpt_en=?, body_html_en=?, published=? WHERE id=?""",
                (b["slug"], b["category"], b["date"], b["cover_image"], json.dumps(b.get("images", [])), b["title_uk"], b["excerpt_uk"], b["body_html_uk"], b["title_en"], b["excerpt_en"], b["body_html_en"], 1 if b.get("published") else 0, b["id"]),
            )
            conn.commit()
        elif path == "/api/admin/dogs":
            conn.execute(
                """UPDATE dogs SET slug=?, name=?, call_name_uk=?, call_name_en=?, sire=?, dam=?, quote_uk=?, quote_en=?, home_excerpt_uk=?, home_excerpt_en=?, bio_uk=?, bio_en=?, titles_uk=?, titles_en=?, pedigree_text_uk=?, pedigree_text_en=?, cover_image=?, portrait_image=?, show_image=?, pedigree_image=?, gallery_json=? WHERE id=?""",
                (b["slug"], b["name"], b["call_name_uk"], b["call_name_en"], b["sire"], b["dam"], b["quote_uk"], b["quote_en"], b["home_excerpt_uk"], b["home_excerpt_en"], b["bio_uk"], b["bio_en"], b["titles_uk"], b["titles_en"], b["pedigree_text_uk"], b["pedigree_text_en"], b["cover_image"], b["portrait_image"], b["show_image"], b["pedigree_image"], json.dumps(b.get("gallery", [])), b["id"]),
            )
            conn.commit()
        elif path == "/api/admin/litters":
            conn.execute(
                """UPDATE litters SET code=?, title_uk=?, title_en=?, dob=?, sire=?, dam=?, status=?, summary_uk=?, summary_en=?, pedigree_image=?, puppies_json=? WHERE id=?""",
                (b["code"], b["title_uk"], b["title_en"], b["dob"], b["sire"], b["dam"], b["status"], b["summary_uk"], b["summary_en"], b["pedigree_image"], json.dumps(b.get("puppies", [])), b["id"]),
            )
            conn.commit()
        conn.close()
        return self.send_json({"ok": True})

    def do_PATCH(self):
        if not self.is_admin():
            return self.send_json({"error": "Unauthorized"}, 401)
        path = urlparse(self.path).path
        b = self.read_json()
        if path == "/api/admin/questionnaires":
            conn = get_db()
            conn.execute("UPDATE questionnaires SET status=?, notes=? WHERE id=?", (b["status"], b.get("notes", ""), b["id"]))
            conn.commit()
            conn.close()
            return self.send_json({"ok": True})
        return self.send_json({"error": "Not found"}, 404)

    def do_DELETE(self):
        if not self.is_admin():
            return self.send_json({"error": "Unauthorized"}, 401)
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        rid = (qs.get("id") or [None])[0]
        tbl = {
            "/api/admin/posts": "posts",
            "/api/admin/dogs": "dogs",
            "/api/admin/litters": "litters",
            "/api/admin/questionnaires": "questionnaires",
            "/api/admin/upload": "media",
        }.get(parsed.path)
        if tbl and rid:
            conn = get_db()
            conn.execute(f"DELETE FROM {tbl} WHERE id=?", (rid,))
            conn.commit()
            conn.close()
        return self.send_json({"ok": True})


if __name__ == "__main__":
    init_and_seed()
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8788
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Caritas Mea Vita local dev server running at http://127.0.0.1:{port}", flush=True)
    srv.serve_forever()
