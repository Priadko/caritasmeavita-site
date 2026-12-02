# Надо сделать — Caritas Mea Vita

## 1. Живая лента Instagram (`@mini_schnauzer.ua`) на главной (сетка 4×2)
- [ ] Уточнить, переведён ли `@mini_schnauzer.ua` в **Профессиональный аккаунт (Автор / Бизнес)**.
- [ ] Добавить серверный эндпоинт `/api/instagram` с кэшированием в Cloudflare D1 (обновление раз в 2 часа + резервные 8 фото) и настройку в `/admin → Налаштування`:
  - **Вариант A (быстрый, 2 мин):** Behold.so JSON Feed (`https://feeds.behold.so/...`) — бесплатно, без водяных знаков, сохраняет родную сетку 4×2.
  - **Вариант B (официальный):** Instagram Graph API (Meta for Developers) — если аккаунт Профессиональный (Автор / Бизнес).

## 2. Настройка уведомлений 22-шаговой анкеты (`/admin → ⚙️ Налаштування`)
- [ ] Прописать **Telegram Bot Token** + **Telegram Chat ID** и нажать *«Надіслати тест у Telegram»*.
- [ ] Прописать **Resend API Key** (бесплатно на resend.com, 3 000 писем/мес) или **Brevo API Key** для отправки анкет на `caritasmeavita@gmail.com` и нажать *«Надіслати тест на Email»*.
- [ ] Убедиться, что задан надёжный пароль админки (`ADMIN_PASSWORD` в Cloudflare Secrets или через `/admin → Налаштування`).

## 3. Финальный запуск на основном домене и открытие для Google
- [ ] Подключить домен `caritasmeavita.com` (и `www.caritasmeavita.com`) в **Cloudflare Pages → Custom domains**.
- [ ] Открыть индексацию в Google (сейчас полностью закрыта по запросу):
  - Обновить `public/robots.txt` (`Allow: /` + ссылка на `Sitemap`)
  - Удалить `X-Robots-Tag: noindex, nofollow, noarchive` из `public/_headers`
  - Убрать `<meta name="robots" content="noindex, nofollow">` из 14 публичных HTML-страниц
  - Сгенерировать актуальный `public/sitemap.xml` со всеми страницами и 65 публикациями.
