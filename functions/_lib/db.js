// Cloudflare D1 database helpers & schema bootstrap

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    call_name_uk TEXT NOT NULL DEFAULT '',
    call_name_en TEXT NOT NULL DEFAULT '',
    sire TEXT NOT NULL DEFAULT '',
    dam TEXT NOT NULL DEFAULT '',
    quote_uk TEXT NOT NULL DEFAULT '',
    quote_en TEXT NOT NULL DEFAULT '',
    home_excerpt_uk TEXT NOT NULL DEFAULT '',
    home_excerpt_en TEXT NOT NULL DEFAULT '',
    bio_uk TEXT NOT NULL DEFAULT '',
    bio_en TEXT NOT NULL DEFAULT '',
    titles_uk TEXT NOT NULL DEFAULT '',
    titles_en TEXT NOT NULL DEFAULT '',
    pedigree_text_uk TEXT NOT NULL DEFAULT '',
    pedigree_text_en TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    portrait_image TEXT NOT NULL DEFAULT '',
    show_image TEXT NOT NULL DEFAULT '',
    pedigree_image TEXT NOT NULL DEFAULT '',
    gallery_json TEXT NOT NULL DEFAULT '[]',
    sort_order INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS litters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL DEFAULT '',
    title_uk TEXT NOT NULL DEFAULT '',
    title_en TEXT NOT NULL DEFAULT '',
    dob TEXT NOT NULL DEFAULT '',
    sire TEXT NOT NULL DEFAULT '',
    dam TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'planned',
    summary_uk TEXT NOT NULL DEFAULT '',
    summary_en TEXT NOT NULL DEFAULT '',
    pedigree_image TEXT NOT NULL DEFAULT '',
    puppies_json TEXT NOT NULL DEFAULT '[]',
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    orig_path TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'blog',
    date TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    images_json TEXT NOT NULL DEFAULT '[]',
    title_uk TEXT NOT NULL DEFAULT '',
    excerpt_uk TEXT NOT NULL DEFAULT '',
    body_html_uk TEXT NOT NULL DEFAULT '',
    title_en TEXT NOT NULL DEFAULT '',
    excerpt_en TEXT NOT NULL DEFAULT '',
    body_html_en TEXT NOT NULL DEFAULT '',
    published INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS questionnaires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    preferred_contact TEXT NOT NULL DEFAULT '',
    timeline TEXT NOT NULL DEFAULT '',
    answers_json TEXT NOT NULL DEFAULT '{}',
    lang TEXT NOT NULL DEFAULT 'uk',
    status TEXT NOT NULL DEFAULT 'new',
    notes TEXT NOT NULL DEFAULT '',
    telegram_sent INTEGER NOT NULL DEFAULT 0,
    email_sent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 0,
    data_base64 TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`
];

export async function ensureSchema(db) {
  if (!db) return false;
  await db.batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)));
  return true;
}

export async function getSettingsMap(db) {
  if (!db) return {};
  const { results } = await db.prepare("SELECT key, value FROM settings").all();
  const map = {};
  for (const row of results || []) {
    map[row.key] = row.value;
  }
  return map;
}

export async function setSetting(db, key, value) {
  await db
    .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(key, String(value ?? ""))
    .run();
}

export async function seedDatabase(db, seedData) {
  await ensureSchema(db);
  const stmts = [];

  if (seedData.settings) {
    for (const [k, v] of Object.entries(seedData.settings)) {
      if (k === "admin_password_hash") continue;
      stmts.push(
        db
          .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)")
          .bind(k, typeof v === "string" ? v : JSON.stringify(v))
      );
    }
  }

  for (const d of seedData.dogs || []) {
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO dogs
          (slug, name, call_name_uk, call_name_en, sire, dam, quote_uk, quote_en, home_excerpt_uk, home_excerpt_en, bio_uk, bio_en, titles_uk, titles_en, pedigree_text_uk, pedigree_text_en, cover_image, portrait_image, show_image, pedigree_image, gallery_json, sort_order, visible)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          d.slug,
          d.name || "",
          d.call_name_uk || "",
          d.call_name_en || "",
          d.sire || "",
          d.dam || "",
          d.quote_uk || "",
          d.quote_en || "",
          d.home_excerpt_uk || "",
          d.home_excerpt_en || "",
          d.bio_uk || "",
          d.bio_en || "",
          d.titles_uk || "",
          d.titles_en || "",
          d.pedigree_text_uk || "",
          d.pedigree_text_en || "",
          d.cover_image || "",
          d.portrait_image || "",
          d.show_image || "",
          d.pedigree_image || "",
          JSON.stringify(d.gallery || []),
          d.sort_order ?? 0,
          d.visible ?? 1
        )
    );
  }

  const existingLitters = await db.prepare("SELECT COUNT(*) as c FROM litters").first();
  if (!existingLitters || existingLitters.c === 0) {
    for (const l of seedData.litters || []) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO litters (code, title_uk, title_en, dob, sire, dam, status, summary_uk, summary_en, pedigree_image, puppies_json, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            l.code || "",
            l.title_uk || "",
            l.title_en || "",
            l.dob || "",
            l.sire || "",
            l.dam || "",
            l.status || "planned",
            l.summary_uk || "",
            l.summary_en || "",
            l.pedigree_image || "",
            JSON.stringify(l.puppies || []),
            l.sort_order ?? 0
          )
      );
    }
  }

  for (const p of seedData.posts || []) {
    stmts.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO posts
          (slug, orig_path, category, date, cover_image, images_json, title_uk, excerpt_uk, body_html_uk, title_en, excerpt_en, body_html_en, published)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .bind(
          p.slug,
          p.orig_path || "",
          p.category || "blog",
          p.date || "",
          p.cover_image || "",
          JSON.stringify(p.images || []),
          p.title_uk || "",
          p.excerpt_uk || "",
          p.body_html_uk || "",
          p.title_en || "",
          p.excerpt_en || "",
          p.body_html_en || ""
        )
    );
  }

  // Batch in chunks of 40 to stay comfortably inside D1 batch limits
  for (let i = 0; i < stmts.length; i += 40) {
    await db.batch(stmts.slice(i, i + 40));
  }
  return { seeded_statements: stmts.length };
}
