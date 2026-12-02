// Caritas Mea Vita — Shared App Shell, Language Toggle, Lightbox & 22-Step Questionnaire

(function () {
  const DEFAULT_CONTACTS = {
    email: "caritasmeavita@gmail.com",
    phone: "+380503362863",
    phone_display: "+380 (50) 336-28-63",
    telegram_url: "https://t.me/caritasmeavita",
    whatsapp_url: "https://wa.me/380503362863",
    viber_url: "viber://chat?number=%2B380503362863",
    instagram_url: "https://www.instagram.com/mini_schnauzer.ua/",
    facebook_url: "https://www.facebook.com/caritasmeavita",
    address_uk: "м. Славутич, Київська область, Україна",
    address_en: "Slavutych, Kyiv Region, Ukraine",
  };

  function detectInitialLang() {
    const p = new URLSearchParams(window.location.search).get("lang");
    if (p === "en" || p === "uk") {
      localStorage.setItem("cmv_lang", p);
      return p;
    }
    const saved = localStorage.getItem("cmv_lang");
    return saved === "en" ? "en" : "uk";
  }

  const state = {
    lang: detectInitialLang(),
    data: null,
    dataPromise: null,
    listeners: [],
    lightbox: { images: [], index: 0 },
    quiz: { open: false, step: 0, values: {}, extraTelegram: "", submitting: false, done: false, error: "" },
  };

  function t() {
    return window.CMV_I18N[state.lang] || window.CMV_I18N.uk;
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function loadSiteData() {
    if (state.data) return state.data;
    if (!state.dataPromise) {
      state.dataPromise = (async () => {
        try {
          const r = await fetch("/api/public/data", { cache: "no-cache" });
          if (r.ok) {
            const j = await r.json();
            if (j && (j.posts || j.dogs)) {
              state.data = j;
              return j;
            }
          }
        } catch {}
        const fallback = await fetch("/data/seed.json");
        state.data = await fallback.json();
        return state.data;
      })();
    }
    return state.dataPromise;
  }

  function getContacts() {
    const s = (state.data && state.data.settings) || {};
    return {
      email: s.contact_email || DEFAULT_CONTACTS.email,
      phone: s.contact_phone || DEFAULT_CONTACTS.phone,
      phone_display: s.contact_phone_display || DEFAULT_CONTACTS.phone_display,
      telegram_url: s.telegram_url || DEFAULT_CONTACTS.telegram_url,
      whatsapp_url: s.whatsapp_url || DEFAULT_CONTACTS.whatsapp_url,
      viber_url: s.viber_url || DEFAULT_CONTACTS.viber_url,
      instagram_url: s.instagram_url || DEFAULT_CONTACTS.instagram_url,
      facebook_url: s.facebook_url || DEFAULT_CONTACTS.facebook_url,
      address_uk: s.address_uk || DEFAULT_CONTACTS.address_uk,
      address_en: s.address_en || DEFAULT_CONTACTS.address_en,
    };
  }

  function setLang(newLang) {
    if (newLang !== "uk" && newLang !== "en") return;
    state.lang = newLang;
    localStorage.setItem("cmv_lang", newLang);
    document.documentElement.lang = newLang;
    renderHeader();
    renderFooter();
    renderFloatingWidgets();
    if (state.quiz.open) renderQuizBody();
    state.listeners.forEach((fn) => fn(newLang, state.data));
  }

  function onRender(fn) {
    state.listeners.push(fn);
  }

  function currentPageKey() {
    const p = window.location.pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
    if (p === "/") return "home";
    if (p.startsWith("/puppy")) return "puppy";
    if (p.startsWith("/aboutus")) return "about";
    if (p.startsWith("/blog") || p.startsWith("/news") || p.startsWith("/photo") || p.startsWith("/post") || p.startsWith("/tpost")) return "blog";
    if (p.startsWith("/rouze") || p.startsWith("/suzi") || p.startsWith("/benya") || p.startsWith("/magic")) return "dogs";
    if (p.startsWith("/aboutbreed")) return "breed";
    if (p.startsWith("/contacts")) return "contacts";
    if (p.startsWith("/sitemap")) return "sitemap";
    return "";
  }

  const ICONS = {
    fb: `<svg viewBox="0 0 24 24"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>`,
    ig: `<svg viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>`,
    tg: `<svg viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>`,
    wa: `<svg viewBox="0 0 24 24"><path d="M12.031 2c-5.516 0-9.991 4.475-9.991 9.991 0 1.763.461 3.485 1.337 5.004L2 22l5.134-1.347a9.956 9.956 0 004.897 1.28h.004c5.515 0 9.991-4.475 9.991-9.991 0-2.669-1.039-5.178-2.927-7.066A9.927 9.927 0 0012.031 2zm5.822 14.132c-.246.692-1.434 1.323-1.988 1.406-.512.076-1.16.108-1.87-.117-.431-.137-.983-.32-1.693-.627-2.979-1.287-4.925-4.294-5.074-4.492-.149-.198-1.212-1.613-1.212-3.077 0-1.464.767-2.184 1.039-2.481.272-.297.594-.371.792-.371s.396.002.569.01c.183.009.428-.07.67.511.247.594.841 2.057.915 2.206.074.149.124.322.025.52-.099.198-.149.322-.297.495-.149.173-.312.387-.446.52-.149.148-.304.309-.13.606.173.297.77 1.271 1.653 2.058 1.136 1.013 2.094 1.327 2.391 1.476.297.149.47.124.644-.074.173-.198.743-.866.941-1.163.198-.297.396-.248.668-.149.272.099 1.732.817 2.029.965.297.149.495.223.569.347.075.124.075.718-.171 1.41z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>`,
    up: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`,
    down: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
  };

  function renderHeader() {
    const el = document.getElementById("site-header");
    if (!el) return;
    const tr = t();
    const key = currentPageKey();
    const c = getContacts();
    const dogs = (state.data && state.data.dogs) || [
      { slug: "rouze", name: "Dreamkiss Keep Love", call_name_uk: "Роузі", call_name_en: "Rozy" },
      { slug: "suzi", name: "Dreamkiss Kiera Knightley", call_name_uk: "Сью", call_name_en: "Suzi" },
      { slug: "benya", name: "Disco Dahser From White Summerhouse", call_name_uk: "Бєня", call_name_en: "Benya" },
      { slug: "magic", name: "Beati Sol Magic Caritas Mea Vita", call_name_uk: "Мейдж", call_name_en: "Magic" },
    ];

    const dogDropdownLinks = dogs
      .map((d) => {
        const cn = state.lang === "en" ? d.call_name_en || d.call_name_uk : d.call_name_uk;
        return `<a href="/${esc(d.slug)}">${esc(cn)} — ${esc(d.name)}</a>`;
      })
      .join("");

    el.className = "site-header";
    el.innerHTML = `
      <div class="nav-inner">
        <a href="/" class="nav-brand" title="Caritas Mea Vita">
          <img src="/images/0ad638b6_-01.gif" alt="Caritas Mea Vita" class="nav-logo">
        </a>
        <ul class="nav-links">
          <li class="nav-item"><a href="/puppy" class="nav-link ${key === "puppy" ? "active" : ""}">${esc(tr.nav.puppies)}</a></li>
          <li class="nav-item"><a href="/aboutus" class="nav-link ${key === "about" ? "active" : ""}">${esc(tr.nav.about)}</a></li>
          <li class="nav-item">
            <a href="/blog" class="nav-link ${key === "blog" ? "active" : ""}">${esc(tr.nav.blog)} ▾</a>
            <div class="nav-dropdown">
              <a href="/blog">${esc(tr.nav.blogAll)}</a>
              <a href="/news">${esc(tr.nav.news)}</a>
              <a href="/photo">${esc(tr.nav.photos)}</a>
            </div>
          </li>
          <li class="nav-item">
            <a href="/#dogs" class="nav-link ${key === "dogs" ? "active" : ""}">${esc(tr.nav.dogs)} ▾</a>
            <div class="nav-dropdown">${dogDropdownLinks}</div>
          </li>
          <li class="nav-item"><a href="/aboutbreed" class="nav-link ${key === "breed" ? "active" : ""}">${esc(tr.nav.breed)}</a></li>
          <li class="nav-item"><a href="/contacts" class="nav-link ${key === "contacts" ? "active" : ""}">${esc(tr.nav.contacts)}</a></li>
        </ul>
        <div class="nav-right">
          <div class="lang-switch" role="group" aria-label="Language">
            <button type="button" class="lang-btn ${state.lang === "uk" ? "active" : ""}" data-set-lang="uk">UA</button>
            <button type="button" class="lang-btn ${state.lang === "en" ? "active" : ""}" data-set-lang="en">EN</button>
          </div>
          <div class="nav-socials">
            <a href="${esc(c.facebook_url)}" target="_blank" rel="noopener" class="social-circle" aria-label="Facebook">${ICONS.fb}</a>
            <a href="${esc(c.instagram_url)}" target="_blank" rel="noopener" class="social-circle" aria-label="Instagram">${ICONS.ig}</a>
            <a href="${esc(c.telegram_url)}" target="_blank" rel="noopener" class="social-circle" aria-label="Telegram">${ICONS.tg}</a>
          </div>
          <button type="button" class="nav-burger" id="nav-burger-btn" aria-label="Menu">☰</button>
        </div>
      </div>
      <div class="mobile-drawer" id="mobile-drawer">
        <a href="/puppy" class="${key === "puppy" ? "active" : ""}">${esc(tr.nav.puppies)}</a>
        <a href="/aboutus" class="${key === "about" ? "active" : ""}">${esc(tr.nav.about)}</a>
        <a href="/blog" class="${key === "blog" ? "active" : ""}">${esc(tr.nav.blog)}</a>
        <a href="/news" class="sub-link">↳ ${esc(tr.nav.news)}</a>
        <a href="/photo" class="sub-link">↳ ${esc(tr.nav.photos)}</a>
        <a href="/#dogs" class="${key === "dogs" ? "active" : ""}">${esc(tr.nav.dogs)}</a>
        ${dogs.map((d) => `<a href="/${esc(d.slug)}" class="sub-link">↳ ${esc(state.lang === "en" ? d.call_name_en || d.call_name_uk : d.call_name_uk)} (${esc(d.name)})</a>`).join("")}
        <a href="/aboutbreed" class="${key === "breed" ? "active" : ""}">${esc(tr.nav.breed)}</a>
        <a href="/contacts" class="${key === "contacts" ? "active" : ""}">${esc(tr.nav.contacts)}</a>
        <a href="/sitemap">${esc(tr.nav.sitemap)}</a>
      </div>
    `;

    el.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.getAttribute("data-set-lang")));
    });
    const burger = document.getElementById("nav-burger-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (burger && drawer) {
      burger.addEventListener("click", () => drawer.classList.toggle("open"));
    }
  }

  function renderFooter() {
    const el = document.getElementById("site-footer");
    if (!el) return;
    const tr = t();
    el.className = "site-footer";
    el.innerHTML = `
      <div class="footer-inner">
        <div class="footer-copy">© 2020–2026 Caritas Mea Vita</div>
        <nav class="footer-links">
          <a href="/sitemap">${esc(tr.nav.sitemap)}</a>
          <a href="/aboutbreed">${esc(tr.nav.breed)}</a>
          <a href="/blog">${esc(tr.nav.blog)}</a>
          <a href="/news">${esc(tr.nav.news)}</a>
          <a href="/photo">${esc(tr.nav.photos)}</a>
          <a href="https://uku.com.ua/" target="_blank" rel="noopener">${esc(tr.nav.uku)}</a>
          <a href="/puppy">${esc(tr.nav.puppies)}</a>
          <a href="#anketa" data-open-quiz="1">${esc(tr.nav.fillQuiz)}</a>
        </nav>
        <a href="#top" class="footer-top-link">${esc(tr.nav.backToTop)} ↑</a>
      </div>
    `;
    el.querySelectorAll("[data-open-quiz]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        openQuiz();
      });
    });
  }

  function renderFloatingWidgets() {
    let wrap = document.getElementById("cmv-floating");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "cmv-floating";
      document.body.appendChild(wrap);
    }
    const tr = t();
    const c = getContacts();
    wrap.innerHTML = `
      <div class="float-messenger" id="float-messenger">
        <div class="float-messenger-menu">
          <a href="${esc(c.telegram_url)}" target="_blank" rel="noopener">✈️ Telegram</a>
          <a href="${esc(c.whatsapp_url)}" target="_blank" rel="noopener">💬 WhatsApp</a>
          <a href="${esc(c.viber_url)}">📞 Viber</a>
          <a href="mailto:${esc(c.email)}">✉️ ${esc(c.email)}</a>
          <button type="button" data-open-quiz="1">📋 ${esc(tr.nav.fillQuiz)}</button>
        </div>
        <button type="button" class="float-messenger-btn" id="float-msg-toggle">💬 ${esc(tr.nav.writeUs)}</button>
      </div>
      <button type="button" class="scroll-top-btn" id="scroll-top-btn" aria-label="${esc(tr.nav.backToTop)}">${ICONS.up}</button>
    `;

    const fm = document.getElementById("float-messenger");
    document.getElementById("float-msg-toggle").addEventListener("click", () => fm.classList.toggle("open"));
    wrap.querySelectorAll("[data-open-quiz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        fm.classList.remove("open");
        openQuiz();
      });
    });
    const topBtn = document.getElementById("scroll-top-btn");
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    const toggleTop = () => topBtn.classList.toggle("visible", window.scrollY > 360);
    window.addEventListener("scroll", toggleTop, { passive: true });
    toggleTop();
  }

  /* ========================================================================
     Lightbox
     ======================================================================== */
  function ensureLightboxEl() {
    let el = document.getElementById("cmv-lightbox");
    if (!el) {
      el = document.createElement("div");
      el.id = "cmv-lightbox";
      el.className = "lightbox-overlay";
      el.innerHTML = `
        <button type="button" class="modal-close lightbox-close" id="lb-close" aria-label="Close">×</button>
        <img src="" alt="" class="lightbox-img" id="lb-img">
        <div class="lightbox-controls">
          <button type="button" class="lightbox-nav" id="lb-prev" aria-label="Previous">‹</button>
          <span id="lb-counter"></span>
          <button type="button" class="lightbox-nav" id="lb-next" aria-label="Next">›</button>
        </div>
      `;
      document.body.appendChild(el);
      el.addEventListener("click", (e) => {
        if (e.target === el) closeLightbox();
      });
      document.getElementById("lb-close").addEventListener("click", closeLightbox);
      document.getElementById("lb-prev").addEventListener("click", () => stepLightbox(-1));
      document.getElementById("lb-next").addEventListener("click", () => stepLightbox(1));
    }
    return el;
  }

  function openLightbox(images, startIndex = 0) {
    if (!images || !images.length) return;
    state.lightbox.images = images;
    state.lightbox.index = Math.max(0, Math.min(startIndex, images.length - 1));
    const el = ensureLightboxEl();
    el.classList.add("open");
    document.body.style.overflow = "hidden";
    updateLightbox();
  }

  function closeLightbox() {
    const el = document.getElementById("cmv-lightbox");
    if (el) el.classList.remove("open");
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    const len = state.lightbox.images.length;
    if (!len) return;
    state.lightbox.index = (state.lightbox.index + delta + len) % len;
    updateLightbox();
  }

  function updateLightbox() {
    const img = document.getElementById("lb-img");
    const counter = document.getElementById("lb-counter");
    const prev = document.getElementById("lb-prev");
    const next = document.getElementById("lb-next");
    img.src = state.lightbox.images[state.lightbox.index];
    counter.textContent = `${state.lightbox.index + 1} / ${state.lightbox.images.length}`;
    const multi = state.lightbox.images.length > 1;
    prev.style.visibility = multi ? "visible" : "hidden";
    next.style.visibility = multi ? "visible" : "hidden";
  }

  /* ========================================================================
     22-Step Buyer Questionnaire Modal ("Анкета майбутнього власника")
     ======================================================================== */
  function ensureQuizModal() {
    let el = document.getElementById("cmv-quiz-overlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "cmv-quiz-overlay";
      el.className = "modal-overlay";
      el.innerHTML = `
        <div class="quiz-modal" role="dialog" aria-modal="true">
          <div class="quiz-header">
            <h2 id="quiz-modal-title"></h2>
            <button type="button" class="modal-close" id="quiz-close-btn" aria-label="Close">×</button>
          </div>
          <div class="quiz-progress-bar"><div class="quiz-progress-fill" id="quiz-progress"></div></div>
          <div class="quiz-body" id="quiz-body"></div>
          <div class="quiz-footer" id="quiz-footer"></div>
        </div>
      `;
      document.body.appendChild(el);
      el.addEventListener("click", (e) => {
        if (e.target === el) closeQuiz();
      });
      document.getElementById("quiz-close-btn").addEventListener("click", closeQuiz);
    }
    return el;
  }

  function openQuiz() {
    state.quiz.open = true;
    state.quiz.done = false;
    state.quiz.error = "";
    const el = ensureQuizModal();
    el.classList.add("open");
    document.body.style.overflow = "hidden";
    renderQuizBody();
  }

  function closeQuiz() {
    state.quiz.open = false;
    const el = document.getElementById("cmv-quiz-overlay");
    if (el) el.classList.remove("open");
    document.body.style.overflow = "";
    if (window.location.hash === "#anketa") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  function renderQuizBody() {
    const tr = t();
    const q = tr.quiz;
    const steps = q.steps;
    const curStep = steps[state.quiz.step];
    const titleEl = document.getElementById("quiz-modal-title");
    const progEl = document.getElementById("quiz-progress");
    const bodyEl = document.getElementById("quiz-body");
    const footEl = document.getElementById("quiz-footer");
    if (!bodyEl) return;

    titleEl.textContent = q.title;
    const pct = state.quiz.done ? 100 : Math.round(((state.quiz.step + 1) / steps.length) * 100);
    progEl.style.width = `${pct}%`;

    if (state.quiz.done) {
      bodyEl.innerHTML = `
        <div style="text-align:center; padding:24px 10px;">
          <div style="font-size:56px; margin-bottom:12px;">🐾</div>
          <h3 class="quiz-question" style="color:#1b873f;">${esc(q.successTitle)}</h3>
          <p class="quiz-subtitle" style="margin-top:12px;">${esc(q.successBody)}</p>
        </div>
      `;
      footEl.innerHTML = `
        <span></span>
        <button type="button" class="btn btn-navy" id="quiz-done-close">${esc(tr.common.close)}</button>
      `;
      document.getElementById("quiz-done-close").addEventListener("click", () => {
        state.quiz.step = 0;
        state.quiz.values = {};
        state.quiz.done = false;
        closeQuiz();
      });
      return;
    }

    const val = state.quiz.values[curStep.id];
    let inputHtml = "";

    if (curStep.type === "intro") {
      inputHtml = `
        <p style="font-size:19px; line-height:1.65; color:#1e293b; margin-top:12px;">${esc(curStep.subtitle)}</p>
        <p style="font-size:15px; color:#64748b; margin-top:18px; border-top:1px solid #cbd5e1; padding-top:14px;">${esc(q.consent)}</p>
      `;
    } else if (curStep.type === "text" || curStep.type === "email" || curStep.type === "tel") {
      inputHtml = `<input type="${curStep.type}" id="quiz-field" class="quiz-input" value="${esc(val || "")}" placeholder="${esc(curStep.placeholder || "")}" autofocus>`;
    } else if (curStep.type === "textarea") {
      inputHtml = `<textarea id="quiz-field" class="quiz-textarea" placeholder="${esc(curStep.placeholder || "")}">${esc(val || "")}</textarea>`;
    } else if (curStep.type === "radio") {
      inputHtml = `<div class="quiz-options">${curStep.options
        .map((opt, i) => {
          const checked = val === opt;
          return `<label class="quiz-option ${checked ? "selected" : ""}">
            <input type="radio" name="quiz_radio" value="${esc(opt)}" ${checked ? "checked" : ""}>
            <span>${esc(opt)}</span>
          </label>`;
        })
        .join("")}</div>`;
    } else if (curStep.type === "checkbox") {
      const selectedArr = Array.isArray(val) ? val : [];
      inputHtml = `<div class="quiz-options">${curStep.options
        .map((opt) => {
          const checked = selectedArr.includes(opt);
          return `<label class="quiz-option ${checked ? "selected" : ""}">
            <input type="checkbox" name="quiz_check" value="${esc(opt)}" ${checked ? "checked" : ""}>
            <span>${esc(opt)}</span>
          </label>`;
        })
        .join("")}</div>`;
      if (curStep.extraPlaceholder) {
        inputHtml += `<input type="text" id="quiz-extra-tg" class="quiz-input" style="margin-top:12px;" value="${esc(state.quiz.extraTelegram || "")}" placeholder="${esc(curStep.extraPlaceholder)}">`;
      }
    }

    bodyEl.innerHTML = `
      <div class="quiz-step-counter">${esc(q.stepOf.replace("{cur}", state.quiz.step + 1).replace("{total}", steps.length))}</div>
      <h3 class="quiz-question">${esc(curStep.title)} ${curStep.required ? '<span style="color:#b67929">*</span>' : ""}</h3>
      ${curStep.subtitle && curStep.type !== "intro" ? `<p class="quiz-subtitle">${esc(curStep.subtitle)}</p>` : ""}
      ${inputHtml}
      ${state.quiz.error ? `<div class="quiz-error">${esc(state.quiz.error)}</div>` : ""}
    `;

    // Interactive selection highlight
    bodyEl.querySelectorAll(".quiz-option input").forEach((inp) => {
      inp.addEventListener("change", () => {
        if (curStep.type === "radio") {
          state.quiz.values[curStep.id] = inp.value;
          bodyEl.querySelectorAll(".quiz-option").forEach((lbl) => lbl.classList.remove("selected"));
          inp.closest(".quiz-option").classList.add("selected");
        } else {
          const checked = [...bodyEl.querySelectorAll('input[name="quiz_check"]:checked')].map((x) => x.value);
          state.quiz.values[curStep.id] = checked;
          inp.closest(".quiz-option").classList.toggle("selected", inp.checked);
        }
        state.quiz.error = "";
        const err = bodyEl.querySelector(".quiz-error");
        if (err) err.remove();
      });
    });

    const isFirst = state.quiz.step === 0;
    const isLast = state.quiz.step === steps.length - 1;

    footEl.innerHTML = `
      <button type="button" class="btn btn-outline-navy" id="quiz-prev-btn" ${isFirst ? 'style="visibility:hidden;"' : ""}>← ${esc(tr.common.prev)}</button>
      <button type="button" class="btn ${isLast ? "btn-gold" : "btn-navy"}" id="quiz-next-btn" ${state.quiz.submitting ? "disabled" : ""}>
        ${state.quiz.submitting ? esc(tr.common.submitting) : isLast ? esc(tr.common.submit) : `${esc(tr.common.next)} →`}
      </button>
    `;

    document.getElementById("quiz-prev-btn").addEventListener("click", () => {
      captureCurrentStep(curStep);
      state.quiz.error = "";
      if (state.quiz.step > 0) {
        state.quiz.step--;
        renderQuizBody();
      }
    });

    document.getElementById("quiz-next-btn").addEventListener("click", async () => {
      captureCurrentStep(curStep);
      const err = validateStep(curStep, q);
      if (err) {
        state.quiz.error = err;
        renderQuizBody();
        return;
      }
      state.quiz.error = "";
      if (isLast) {
        await submitQuiz();
      } else {
        state.quiz.step++;
        renderQuizBody();
      }
    });
  }

  function captureCurrentStep(curStep) {
    const field = document.getElementById("quiz-field");
    if (field) {
      state.quiz.values[curStep.id] = field.value.trim();
    }
    const extraTg = document.getElementById("quiz-extra-tg");
    if (extraTg) {
      state.quiz.extraTelegram = extraTg.value.trim();
    }
  }

  function validateStep(curStep, q) {
    if (!curStep.required) return "";
    const v = state.quiz.values[curStep.id];
    if (curStep.type === "checkbox") {
      if (!Array.isArray(v) || v.length === 0) return q.requiredErr;
      return "";
    }
    if (!v || !String(v).trim()) return q.requiredErr;
    if (curStep.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return q.invalidEmailErr;
    }
    return "";
  }

  async function submitQuiz() {
    const tr = t();
    const steps = tr.quiz.steps;
    state.quiz.submitting = true;
    renderQuizBody();

    const answers = [];
    for (let i = 1; i < steps.length; i++) {
      const s = steps[i];
      let ans = state.quiz.values[s.id];
      if (Array.isArray(ans)) ans = ans.join(", ");
      if (s.id === "preferred_contact" && state.quiz.extraTelegram) {
        ans = `${ans} (${state.quiz.extraTelegram})`;
      }
      answers.push({ step: i, id: s.id, question: s.title, answer: String(ans || "") });
    }

    const pref = Array.isArray(state.quiz.values.preferred_contact)
      ? state.quiz.values.preferred_contact.join(", ") + (state.quiz.extraTelegram ? ` (${state.quiz.extraTelegram})` : "")
      : String(state.quiz.values.preferred_contact || "");

    try {
      const resp = await fetch("/api/questionnaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: state.quiz.values.name || "",
          email: state.quiz.values.email || "",
          phone: state.quiz.values.phone || "",
          preferred_contact: pref,
          timeline: state.quiz.values.timeline || "",
          lang: state.lang,
          answers,
        }),
      });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      state.quiz.done = true;
      state.quiz.submitting = false;
      renderQuizBody();
    } catch (e) {
      state.quiz.submitting = false;
      state.quiz.error = tr.quiz.errorBody;
      renderQuizBody();
    }
  }

  /* ========================================================================
     Global Keyboard Handlers & Bootstrap
     ======================================================================== */
  document.addEventListener("keydown", (e) => {
    const lb = document.getElementById("cmv-lightbox");
    if (lb && lb.classList.contains("open")) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    } else if (state.quiz.open && e.key === "Escape") {
      closeQuiz();
    }
  });

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-quiz]");
    if (trigger) {
      e.preventDefault();
      openQuiz();
    }
  });

  window.CMV = {
    get lang() { return state.lang; },
    t,
    esc,
    ICONS,
    setLang,
    onRender,
    loadSiteData,
    getContacts,
    openLightbox,
    openQuiz,
    renderPageSwitcher(leftHref, leftTitle, rightHref, rightTitle) {
      const tr = t();
      return `
        <section class="page-switcher">
          <a href="${esc(leftHref)}" class="page-switch-btn left">
            <span class="page-switch-label">${esc(tr.common.goToPage)}</span>
            <span class="page-switch-title">${esc(leftTitle)}</span>
          </a>
          <a href="${esc(rightHref)}" class="page-switch-btn right">
            <span class="page-switch-label">${esc(tr.common.goToPage)}</span>
            <span class="page-switch-title">${esc(rightTitle)}</span>
          </a>
        </section>
      `;
    },
    async init(pageRenderFn) {
      document.documentElement.lang = state.lang;
      if (pageRenderFn) onRender(pageRenderFn);
      renderHeader();
      renderFooter();
      renderFloatingWidgets();
      const data = await loadSiteData();
      renderHeader();
      renderFloatingWidgets();
      if (pageRenderFn) pageRenderFn(state.lang, data);
      if (window.location.hash === "#anketa") {
        setTimeout(openQuiz, 250);
      }
    },
  };
})();
