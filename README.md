# Caritas Mea Vita — Cloudflare Pages + D1

Повна міграція сайту розплідника чорних цвергшнауцерів **Caritas Mea Vita (FCI-UKU)** з Tilda на безкоштовний **Cloudflare Pages + Pages Functions + Cloudflare D1**.

## Що реалізовано
- **Збережений фірмовий стиль:** палітра `#00243f`, `#3c5b74`, `#a3acb1`, `#e8e8e8`, `#b67929`, шрифт `PT Sans Narrow`, нумеровані секції `1–7`, картки дорослих собак з перекриттям, сітка блогу та Instagram-мозаїка.
- **100% українська + перемикач UA / EN:** усі 14 основних сторінок, 4 профілі дорослих собак (Роузі, Сью, Бєня, Мейдж), усі **39 статей блогу**, **14 новин**, **11 фотоальбомів** та **приплід «A»** повністю перекладені літературною українською та англійською мовами.
- **Усі 219 фото** збережені локально в `public/images/` (жодної залежності від Tilda CDN).
- **Збережені старі URL Tilda:** `/tpost/<slug>`, `/news/tpost/<slug>`, `/photo/tpost/<slug>`, редіректи `/minischnauzer`, `/zayavka`, `/Pamyatka`.
- **22-крокова Анкета майбутнього власника:** зберігається в Cloudflare D1 + миттєво надсилає сповіщення в **Telegram** та на **Email (`caritasmeavita@gmail.com`)**.
- **Вбудована адмін-панель `/admin`:** вхід по паролю (PBKDF2 + підписані `HttpOnly` cookies), керування анкетами (статуси, нотатки, експорт CSV), цуценятами/приплодами, банером на головній, дорослими собаками, статтями/новинами/фотоальбомами (UA+EN), завантаження нових фото та налаштування Telegram/Email.

## Локальний запуск
```powershell
python _dev_server.py 8788
```
Відкрийте у браузері:
- Сайт: `http://127.0.0.1:8788/`
- Адмінка: `http://127.0.0.1:8788/admin` (стандартний пароль для локальної перевірки: `caritas2026`)

## Деплой на Cloudflare Pages (безкоштовний тариф)

### 1. Створення D1 бази даних
У Cloudflare Dashboard → **Storage & Databases → D1 SQL Database → Create**:
- Назва: `caritasmeavita-db`
- Після створення скопіюйте `database_id` у `wrangler.jsonc` (або підключіть у налаштуваннях Pages проєкту).

### 2. Деплой проєкту на Cloudflare Pages
**Варіант А (через GitHub — рекомендовано для автодеплою):**
1. Завантажте цю папку у ваш GitHub-репозиторій.
2. У Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Налаштування збірки:
   - **Framework preset:** `None`
   - **Build command:** *(залиште порожнім)*
   - **Build output directory:** `public`

**Варіант Б (прямий деплой через CLI за наявності Node.js):**
```bash
npx wrangler d1 create caritasmeavita-db
npx wrangler d1 execute caritasmeavita-db --remote --file=./schema.sql
npx wrangler pages deploy ./public --project-name=caritasmeavita
```

### 3. Підключення D1 та секретів у Pages Settings
У вашому Pages-проєкті відкрийте **Settings → Bindings → Add → D1 database**:
- **Variable name:** `DB`
- **D1 database:** `caritasmeavita-db`

> При першому відкритті сайту таблиці D1 створюються і заповнюються усіма 65 публікаціями та 4 собаками **автоматично** з `/data/seed.json`!

У **Settings → Environment variables (Production)** додайте (Encrypt / Secret):
- `ADMIN_PASSWORD` — ваш надійний пароль для `/admin` (також можна змінити всередині `/admin → Налаштування`)
- `SESSION_SECRET` — довільний довгий рядок для підпису сесій
- *(необов'язково, можна ввести прямо в `/admin → Налаштування`)*:
  - `TELEGRAM_BOT_TOKEN` — токен бота від `@BotFather`
  - `TELEGRAM_CHAT_ID` — ваш Telegram Chat ID
  - `RESEND_API_KEY` — безкоштовний ключ з [resend.com](https://resend.com) (3 000 листів/міс) для доставки анкет на `caritasmeavita@gmail.com`

### 4. Підключення домену `caritasmeavita.com`
У Pages-проєкті відкрийте **Custom domains → Set up a custom domain** та вкажіть `caritasmeavita.com` і `www.caritasmeavita.com`.
