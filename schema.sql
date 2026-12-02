-- Caritas Mea Vita — Cloudflare D1 Schema

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dogs (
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
);

CREATE TABLE IF NOT EXISTS litters (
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
);

CREATE TABLE IF NOT EXISTS posts (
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
);

CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category, published);
CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);

CREATE TABLE IF NOT EXISTS questionnaires (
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
);

CREATE INDEX IF NOT EXISTS idx_questionnaires_status ON questionnaires(status, created_at);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
