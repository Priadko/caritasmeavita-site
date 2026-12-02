// Caritas Mea Vita — Full-Featured Kennel Admin Panel (/admin)
// Backed by Cloudflare Pages Functions + Cloudflare D1

(function () {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const state = {
    authenticated: false,
    usingDefaultPassword: false,
    tab: "overview",
    overview: {},
    posts: [],
    postFilterCat: "all",
    postSearch: "",
    editingPost: null,
    dogs: [],
    editingDog: null,
    litters: [],
    editingLitter: null,
    questionnaires: [],
    viewingQ: null,
    media: [],
    settings: {},
    toast: null,
  };

  function showToast(msg) {
    state.toast = msg;
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const div = document.createElement("div");
    div.className = "toast";
    div.textContent = msg;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3500);
  }

  async function api(url, opts = {}) {
    const resp = await fetch(url, {
      credentials: "same-origin",
      headers: opts.body instanceof FormData ? {} : { "Content-Type": "application/json", ...(opts.headers || {}) },
      ...opts,
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 401) {
      state.authenticated = false;
      render();
      throw new Error("Unauthorized");
    }
    if (!resp.ok) {
      throw new Error(data.error || data.reason || `HTTP ${resp.status}`);
    }
    return data;
  }

  async function checkAuth() {
    try {
      const r = await fetch("/api/admin/me", { credentials: "same-origin" });
      const j = await r.json();
      state.authenticated = Boolean(j.authenticated);
      state.usingDefaultPassword = Boolean(j.using_default_password);
    } catch {
      state.authenticated = false;
    }
    render();
    if (state.authenticated) {
      await loadTabData("overview");
    }
  }

  async function loadTabData(tab) {
    state.tab = tab;
    state.editingPost = null;
    state.editingDog = null;
    state.editingLitter = null;
    state.viewingQ = null;
    render();
    try {
      if (tab === "overview") {
        state.overview = await api("/api/admin/overview");
        const qs = await api("/api/admin/questionnaires");
        state.questionnaires = qs.questionnaires || [];
      } else if (tab === "questionnaires") {
        const res = await api("/api/admin/questionnaires");
        state.questionnaires = res.questionnaires || [];
      } else if (tab === "puppies") {
        const [lRes, sRes] = await Promise.all([api("/api/admin/litters"), api("/api/admin/settings")]);
        state.litters = lRes.litters || [];
        state.settings = sRes.settings || {};
      } else if (tab === "dogs") {
        const res = await api("/api/admin/dogs");
        state.dogs = res.dogs || [];
      } else if (tab === "posts") {
        const res = await api("/api/admin/posts");
        state.posts = res.posts || [];
      } else if (tab === "media") {
        const res = await api("/api/admin/upload");
        state.media = res.media || [];
      } else if (tab === "settings") {
        const res = await api("/api/admin/settings");
        state.settings = res.settings || {};
      }
      render();
    } catch (e) {
      if (e.message !== "Unauthorized") showToast("Помилка: " + e.message);
    }
  }

  /* ========================================================================
     Login Screen
     ======================================================================== */
  function renderLogin(root) {
    root.innerHTML = `
      <div class="login-screen">
        <form class="login-card" id="login-form">
          <img src="/images/0ad638b6_-01.gif" alt="Caritas Mea Vita">
          <h1>Caritas Mea Vita</h1>
          <p>Адмін-панель керування розплідником</p>
          <div class="field" style="text-align:left; margin-bottom:18px;">
            <label for="adm-pass">Пароль адміністратора</label>
            <input type="password" id="adm-pass" placeholder="Введіть пароль..." required autofocus>
          </div>
          <div id="login-err" style="color:#c62828; font-weight:700; margin-bottom:12px;"></div>
          <button type="submit" class="adm-btn adm-btn-gold" style="width:100%; padding:12px;">Увійти в адмін-панель</button>
          <div style="margin-top:18px;"><a href="/" style="color:#3c5b74; font-weight:700;">← Повернутися на сайт</a></div>
        </form>
      </div>
    `;

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("login-err");
      errEl.textContent = "";
      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: document.getElementById("adm-pass").value }),
        });
        const data = await res.json();
        if (!res.ok) {
          errEl.textContent = data.error || "Невірний пароль";
          return;
        }
        state.authenticated = true;
        state.usingDefaultPassword = Boolean(data.using_default_password);
        await loadTabData("overview");
      } catch (err) {
        errEl.textContent = "Помилка з'єднання: " + err.message;
      }
    });
  }

  /* ========================================================================
     Main Render
     ======================================================================== */
  function render() {
    const root = document.getElementById("admin-root");
    if (!root) return;
    if (!state.authenticated) {
      renderLogin(root);
      return;
    }

    const newQCount = state.overview.questionnaires_new || state.questionnaires.filter((q) => q.status === "new").length || 0;

    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar">
          <div class="admin-brand">
            <img src="/images/0ad638b6_-01.gif" alt="CMV">
            <div>
              <div class="admin-brand-title">Caritas Mea Vita</div>
              <div class="admin-brand-sub">Панель власника</div>
            </div>
          </div>
          <nav class="admin-nav">
            <button type="button" class="admin-nav-btn ${state.tab === "overview" ? "active" : ""}" data-tab="overview"><span>📊 Огляд</span></button>
            <button type="button" class="admin-nav-btn ${state.tab === "questionnaires" ? "active" : ""}" data-tab="questionnaires">
              <span>📋 Анкети власників</span>
              ${newQCount ? `<span class="nav-badge">${newQCount}</span>` : ""}
            </button>
            <button type="button" class="admin-nav-btn ${state.tab === "puppies" ? "active" : ""}" data-tab="puppies"><span>🐾 Цуценята та банер</span></button>
            <button type="button" class="admin-nav-btn ${state.tab === "dogs" ? "active" : ""}" data-tab="dogs"><span>🐕 Наші собаки</span></button>
            <button type="button" class="admin-nav-btn ${state.tab === "posts" ? "active" : ""}" data-tab="posts"><span>✍️ Блог, Новини, Фото</span></button>
            <button type="button" class="admin-nav-btn ${state.tab === "media" ? "active" : ""}" data-tab="media"><span>🖼️ Медіатека</span></button>
            <button type="button" class="admin-nav-btn ${state.tab === "settings" ? "active" : ""}" data-tab="settings"><span>⚙️ Налаштування</span></button>
          </nav>
          <div class="admin-sidebar-footer">
            <a href="/" target="_blank" class="adm-btn adm-btn-outline" style="width:100%;">🌐 Відкрити сайт</a>
            <button type="button" class="adm-btn adm-btn-danger" id="logout-btn" style="width:100%;">Вийти</button>
          </div>
        </aside>
        <main class="admin-main" id="admin-content"></main>
      </div>
    `;

    root.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => loadTabData(btn.getAttribute("data-tab")));
    });
    document.getElementById("logout-btn").addEventListener("click", async () => {
      await fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" });
      state.authenticated = false;
      render();
    });

    const content = document.getElementById("admin-content");
    const warnHtml = state.usingDefaultPassword
      ? `<div class="warn-banner">⚠️ Ви використовуєте стандартний пароль. Будь ласка, змініть його у розділі «Налаштування»!</div>`
      : "";

    if (state.tab === "overview") renderOverview(content, warnHtml);
    else if (state.tab === "questionnaires") renderQuestionnaires(content, warnHtml);
    else if (state.tab === "puppies") renderPuppies(content, warnHtml);
    else if (state.tab === "dogs") renderDogs(content, warnHtml);
    else if (state.tab === "posts") renderPosts(content, warnHtml);
    else if (state.tab === "media") renderMedia(content, warnHtml);
    else if (state.tab === "settings") renderSettings(content, warnHtml);
  }

  /* ========================================================================
     1. OVERVIEW
     ======================================================================== */
  function renderOverview(el, warn) {
    const o = state.overview || {};
    const recent = (state.questionnaires || []).slice(0, 5);
    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Огляд розплідника</h1>
        <div style="display:flex; gap:10px;">
          <button type="button" class="adm-btn adm-btn-gold" id="quick-new-post">+ Нова стаття / фото</button>
          <button type="button" class="adm-btn adm-btn-outline" id="seed-btn">🔄 Імпортувати базові дані</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card highlight"><div class="stat-num">${o.questionnaires_new ?? 0}</div><div class="stat-label">Нових анкет</div></div>
        <div class="stat-card"><div class="stat-num">${o.questionnaires_total ?? 0}</div><div class="stat-label">Усього анкет</div></div>
        <div class="stat-card"><div class="stat-num">${o.dogs ?? 0}</div><div class="stat-label">Дорослих собак</div></div>
        <div class="stat-card"><div class="stat-num">${o.posts_blog ?? 0}</div><div class="stat-label">Статей у блозі</div></div>
        <div class="stat-card"><div class="stat-num">${o.posts_news ?? 0}</div><div class="stat-label">Новин</div></div>
        <div class="stat-card"><div class="stat-num">${o.posts_photo ?? 0}</div><div class="stat-label">Фотоальбомів</div></div>
      </div>

      <div class="panel-card">
        <h2>Останні анкети майбутніх власників</h2>
        ${recent.length ? `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead><tr><th>Дата</th><th>Ім'я</th><th>Контакти</th><th>Коли планує</th><th>Статус</th><th></th></tr></thead>
              <tbody>
                ${recent.map((q) => `
                  <tr>
                    <td>${esc((q.created_at || "").slice(0, 16))}</td>
                    <td><strong>${esc(q.name)}</strong></td>
                    <td>${esc(q.phone)}<br><small>${esc(q.email)}</small></td>
                    <td>${esc(q.timeline)}</td>
                    <td><span class="pill pill-${esc(q.status)}">${esc(statusLabel(q.status))}</span></td>
                    <td><button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-open-q="${q.id}">Відкрити</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<p style="color:#64748b;">Поки що немає заповнених анкет.</p>`}
      </div>
    `;

    document.getElementById("quick-new-post").addEventListener("click", async () => {
      await loadTabData("posts");
      state.editingPost = { category: "blog", published: 1, images: [], date: new Date().toLocaleDateString("uk-UA") };
      render();
    });
    document.getElementById("seed-btn").addEventListener("click", async () => {
      try {
        await api("/api/admin/seed", { method: "POST" });
        showToast("Базові дані синхронізовано з D1!");
        await loadTabData("overview");
      } catch (e) {
        showToast("Помилка: " + e.message);
      }
    });
    el.querySelectorAll("[data-open-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-open-q"));
        state.tab = "questionnaires";
        state.viewingQ = state.questionnaires.find((x) => x.id === id);
        render();
      });
    });
  }

  function statusLabel(s) {
    return { new: "Нова", in_progress: "В роботі", waitlist: "У черзі", done: "Завершена", archived: "Архів" }[s] || s;
  }

  /* ========================================================================
     2. QUESTIONNAIRES INBOX
     ======================================================================== */
  function renderQuestionnaires(el, warn) {
    if (state.viewingQ) {
      const q = state.viewingQ;
      el.innerHTML = `
        ${warn}
        <div class="admin-topbar">
          <h1>Анкета #${q.id} — ${esc(q.name)}</h1>
          <button type="button" class="adm-btn adm-btn-outline" id="q-back-btn">← До списку анкет</button>
        </div>

        <div class="panel-card">
          <div class="form-grid">
            <div>
              <strong>Телефон:</strong> <a href="tel:${esc(q.phone)}">${esc(q.phone)}</a><br>
              <strong>Email:</strong> <a href="mailto:${esc(q.email)}">${esc(q.email)}</a><br>
              <strong>Зручний зв'язок:</strong> ${esc(q.preferred_contact)}<br>
              <strong>Мова:</strong> ${(q.lang || "uk").toUpperCase()} | <strong>Сповіщення:</strong> TG ${q.telegram_sent ? "✅" : "—"} · Email ${q.email_sent ? "✅" : "—"}
            </div>
            <div>
              <div class="field" style="margin-bottom:10px;">
                <label>Статус заявки</label>
                <select id="q-status">
                  ${["new", "in_progress", "waitlist", "done", "archived"].map((st) => `<option value="${st}" ${q.status === st ? "selected" : ""}>${statusLabel(st)}</option>`).join("")}
                </select>
              </div>
              <div class="field" style="margin-bottom:10px;">
                <label>Нотатки заводчика (приватні)</label>
                <textarea id="q-notes" style="min-height:70px;">${esc(q.notes || "")}</textarea>
              </div>
              <div style="display:flex; gap:10px;">
                <button type="button" class="adm-btn adm-btn-gold" id="q-save-btn">Зберегти статус і нотатки</button>
                <button type="button" class="adm-btn adm-btn-danger" id="q-del-btn">Видалити</button>
              </div>
            </div>
          </div>
        </div>

        <div class="panel-card">
          <h2>Усі відповіді анкети</h2>
          <div class="qa-list">
            ${(q.answers || []).map((a) => `
              <div class="qa-row">
                <div class="qa-q">${a.step}. ${esc(a.question)}</div>
                <div class="qa-a">${esc(a.answer || "—")}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      document.getElementById("q-back-btn").addEventListener("click", () => { state.viewingQ = null; render(); });
      document.getElementById("q-save-btn").addEventListener("click", async () => {
        const status = document.getElementById("q-status").value;
        const notes = document.getElementById("q-notes").value;
        await api("/api/admin/questionnaires", { method: "PATCH", body: JSON.stringify({ id: q.id, status, notes }) });
        q.status = status;
        q.notes = notes;
        showToast("Збережено!");
        render();
      });
      document.getElementById("q-del-btn").addEventListener("click", async () => {
        if (!confirm("Видалити цю анкету назавжди?")) return;
        await api(`/api/admin/questionnaires?id=${q.id}`, { method: "DELETE" });
        state.questionnaires = state.questionnaires.filter((x) => x.id !== q.id);
        state.viewingQ = null;
        showToast("Анкету видалено");
        render();
      });
      return;
    }

    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Анкети майбутніх власників (${state.questionnaires.length})</h1>
        <button type="button" class="adm-btn adm-btn-outline" id="export-csv-btn">📥 Експорт CSV</button>
      </div>
      <div class="panel-card">
        ${state.questionnaires.length ? `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead><tr><th>#</th><th>Дата</th><th>Ім'я</th><th>Контакти</th><th>Зв'язок</th><th>Планує</th><th>Статус</th><th>Дії</th></tr></thead>
              <tbody>
                ${state.questionnaires.map((q) => `
                  <tr>
                    <td>${q.id}</td>
                    <td>${esc((q.created_at || "").slice(0, 16))}</td>
                    <td><strong>${esc(q.name)}</strong></td>
                    <td>${esc(q.phone)}<br><small>${esc(q.email)}</small></td>
                    <td>${esc(q.preferred_contact)}</td>
                    <td>${esc(q.timeline)}</td>
                    <td><span class="pill pill-${esc(q.status)}">${esc(statusLabel(q.status))}</span></td>
                    <td><button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-view-q="${q.id}">Переглянути</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<p style="color:#64748b;">Анкети ще не надходили.</p>`}
      </div>
    `;

    el.querySelectorAll("[data-view-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-view-q"));
        state.viewingQ = state.questionnaires.find((x) => x.id === id);
        render();
      });
    });

    document.getElementById("export-csv-btn").addEventListener("click", () => {
      const rows = [["ID", "Date", "Name", "Email", "Phone", "Contact", "Timeline", "Status", "Notes"]];
      for (const q of state.questionnaires) {
        rows.push([q.id, q.created_at, q.name, q.email, q.phone, q.preferred_contact, q.timeline, q.status, q.notes]);
      }
      const csv = "\uFEFF" + rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = "caritasmeavita_questionnaires.csv";
      a.click();
    });
  }

  /* ========================================================================
     3. PUPPIES, BANNERS & LITTERS
     ======================================================================== */
  function renderPuppies(el, warn) {
    const s = state.settings || {};

    if (state.editingLitter) {
      const l = state.editingLitter;
      const puppies = l.puppies || [];
      el.innerHTML = `
        ${warn}
        <div class="admin-topbar">
          <h1>${l.id ? "Редагування приплоду" : "Новий приплід"}</h1>
          <button type="button" class="adm-btn adm-btn-outline" id="lit-back">← Назад</button>
        </div>
        <div class="panel-card">
          <div class="form-grid">
            <div class="field"><label>Код (напр. Litter I)</label><input id="l-code" value="${esc(l.code || "")}"></div>
            <div class="field"><label>Дата народження</label><input id="l-dob" value="${esc(l.dob || "")}" placeholder="16.10.2025"></div>
            <div class="field"><label>Назва (UA)</label><input id="l-tuk" value="${esc(l.title_uk || "")}"></div>
            <div class="field"><label>Title (EN)</label><input id="l-ten" value="${esc(l.title_en || "")}"></div>
            <div class="field"><label>Батько (Sire)</label><input id="l-sire" value="${esc(l.sire || "")}"></div>
            <div class="field"><label>Мати (Dam)</label><input id="l-dam" value="${esc(l.dam || "")}"></div>
            <div class="field">
              <label>Статус приплоду</label>
              <select id="l-status">
                <option value="available" ${l.status === "available" ? "selected" : ""}>Є вільні цуценята (available)</option>
                <option value="planned" ${l.status === "planned" ? "selected" : ""}>Заплановано (planned)</option>
                <option value="reserved" ${l.status === "reserved" ? "selected" : ""}>Заброньовано (reserved)</option>
                <option value="home" ${l.status === "home" ? "selected" : ""}>Усі в нових родинах (home)</option>
              </select>
            </div>
            <div class="field">
              <label>Зображення родоводу (URL або завантажити)</label>
              <div style="display:flex; gap:8px;">
                <input id="l-ped" value="${esc(l.pedigree_image || "")}">
                <input type="file" id="l-ped-file" accept="image/*" style="display:none;">
                <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" onclick="document.getElementById('l-ped-file').click()">📤</button>
              </div>
            </div>
            <div class="field"><label>Опис (UA)</label><textarea id="l-suk">${esc(l.summary_uk || "")}</textarea></div>
            <div class="field"><label>Summary (EN)</label><textarea id="l-sen">${esc(l.summary_en || "")}</textarea></div>
          </div>

          <h2 style="margin-top:26px;">Цуценята у приплоді (${puppies.length})</h2>
          <div id="puppies-list">
            ${puppies.map((pup, idx) => `
              <div class="panel-card" style="background:#f8fafc; padding:14px;">
                <div class="form-grid">
                  <div class="field"><label>Кличка</label><input data-pi="${idx}" data-pf="name" value="${esc(pup.name || "")}"></div>
                  <div class="field">
                    <label>Статус</label>
                    <select data-pi="${idx}" data-pf="status">
                      <option value="available" ${pup.status === "available" ? "selected" : ""}>Вільне</option>
                      <option value="reserved" ${pup.status === "reserved" ? "selected" : ""}>Заброньовано</option>
                      <option value="home" ${pup.status === "home" ? "selected" : ""}>У новій родині</option>
                    </select>
                  </div>
                  <div class="field"><label>Фото URL</label><input data-pi="${idx}" data-pf="photo" value="${esc(pup.photo || "")}"></div>
                  <div class="field"><label>Опис (UA)</label><input data-pi="${idx}" data-pf="desc_uk" value="${esc(pup.desc_uk || "")}"></div>
                  <div class="field"><label>Description (EN)</label><input data-pi="${idx}" data-pf="desc_en" value="${esc(pup.desc_en || "")}"></div>
                  <div style="display:flex; align-items:flex-end;">
                    <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-rm-pup="${idx}">Видалити цуценя</button>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
          <div style="display:flex; gap:12px; margin-top:14px;">
            <button type="button" class="adm-btn adm-btn-outline" id="add-pup-btn">+ Додати цуценя</button>
            <button type="button" class="adm-btn adm-btn-gold" id="save-lit-btn">💾 Зберегти приплід</button>
          </div>
        </div>
      `;

      const syncPups = () => {
        el.querySelectorAll("[data-pi]").forEach((inp) => {
          const i = Number(inp.getAttribute("data-pi"));
          const f = inp.getAttribute("data-pf");
          if (l.puppies[i]) l.puppies[i][f] = inp.value;
        });
      };
      document.getElementById("lit-back").addEventListener("click", () => { state.editingLitter = null; render(); });
      document.getElementById("add-pup-btn").addEventListener("click", () => {
        syncPups();
        l.puppies = l.puppies || [];
        l.puppies.push({ name: "", status: "available", photo: "", desc_uk: "", desc_en: "" });
        render();
      });
      el.querySelectorAll("[data-rm-pup]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncPups();
          l.puppies.splice(Number(btn.getAttribute("data-rm-pup")), 1);
          render();
        });
      });
      document.getElementById("l-ped-file").addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        const url = await uploadFile(e.target.files[0]);
        if (url) document.getElementById("l-ped").value = url;
      });
      document.getElementById("save-lit-btn").addEventListener("click", async () => {
        syncPups();
        const payload = {
          id: l.id,
          code: document.getElementById("l-code").value,
          dob: document.getElementById("l-dob").value,
          title_uk: document.getElementById("l-tuk").value,
          title_en: document.getElementById("l-ten").value,
          sire: document.getElementById("l-sire").value,
          dam: document.getElementById("l-dam").value,
          status: document.getElementById("l-status").value,
          pedigree_image: document.getElementById("l-ped").value,
          summary_uk: document.getElementById("l-suk").value,
          summary_en: document.getElementById("l-sen").value,
          puppies: l.puppies || [],
        };
        await api("/api/admin/litters", { method: l.id ? "PUT" : "POST", body: JSON.stringify(payload) });
        showToast("Приплід збережено!");
        await loadTabData("puppies");
      });
      return;
    }

    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Цуценята, статус та банер на головній</h1>
        <button type="button" class="adm-btn adm-btn-gold" id="new-litter-btn">+ Новий приплід</button>
      </div>

      <div class="panel-card">
        <h2>Банер на головній сторінці та статус на сторінці «Цуценята»</h2>
        <div class="form-grid">
          <div class="field">
            <label>Показувати банер про цуценят на головній?</label>
            <select id="s-banner-on">
              <option value="1" ${s.home_banner_enabled !== "0" ? "selected" : ""}>Так — показувати банер</option>
              <option value="0" ${s.home_banner_enabled === "0" ? "selected" : ""}>Ні — приховати банер</option>
            </select>
          </div>
          <div class="field">
            <label>Фото для банера на головній</label>
            <div style="display:flex; gap:8px;">
              <input id="s-banner-img" value="${esc(s.home_banner_image || "/images/699516ad_photo.JPEG")}">
              <input type="file" id="s-banner-file" accept="image/*" style="display:none;">
              <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" onclick="document.getElementById('s-banner-file').click()">📤</button>
            </div>
          </div>
          <div class="field"><label>Заголовок банера (UA)</label><input id="s-bt-uk" value="${esc(s.home_banner_title_uk || "")}"></div>
          <div class="field"><label>Banner Title (EN)</label><input id="s-bt-en" value="${esc(s.home_banner_title_en || "")}"></div>
          <div class="field"><label>Підзаголовок банера (UA)</label><input id="s-bs-uk" value="${esc(s.home_banner_sub_uk || "")}"></div>
          <div class="field"><label>Banner Subtitle (EN)</label><input id="s-bs-en" value="${esc(s.home_banner_sub_en || "")}"></div>
          <div class="field"><label>Заголовок статусу на /puppy (UA)</label><input id="s-pt-uk" value="${esc(s.puppy_status_title_uk || "")}"></div>
          <div class="field"><label>/puppy Status Title (EN)</label><input id="s-pt-en" value="${esc(s.puppy_status_title_en || "")}"></div>
          <div class="field"><label>Текст статусу на /puppy (UA)</label><textarea id="s-px-uk">${esc(s.puppy_status_text_uk || "")}</textarea></div>
          <div class="field"><label>/puppy Status Text (EN)</label><textarea id="s-px-en">${esc(s.puppy_status_text_en || "")}</textarea></div>
        </div>
        <div style="margin-top:16px;">
          <button type="button" class="adm-btn adm-btn-primary" id="save-puppy-status">💾 Зберегти банер і статус</button>
        </div>
      </div>

      <div class="panel-card">
        <h2>Приплоди (${state.litters.length})</h2>
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead><tr><th>Код</th><th>Назва</th><th>Дата нар.</th><th>Статус</th><th>Цуценят</th><th>Дії</th></tr></thead>
            <tbody>
              ${state.litters.map((l) => `
                <tr>
                  <td><strong>${esc(l.code)}</strong></td>
                  <td>${esc(l.title_uk)}</td>
                  <td>${esc(l.dob)}</td>
                  <td>${esc(l.status)}</td>
                  <td>${(l.puppies || []).length}</td>
                  <td>
                    <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-edit-lit="${l.id}">Редагувати</button>
                    <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-lit="${l.id}">×</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("s-banner-file").addEventListener("change", async (e) => {
      if (!e.target.files[0]) return;
      const url = await uploadFile(e.target.files[0]);
      if (url) document.getElementById("s-banner-img").value = url;
    });
    document.getElementById("save-puppy-status").addEventListener("click", async () => {
      await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          settings: {
            home_banner_enabled: document.getElementById("s-banner-on").value,
            home_banner_image: document.getElementById("s-banner-img").value,
            home_banner_title_uk: document.getElementById("s-bt-uk").value,
            home_banner_title_en: document.getElementById("s-bt-en").value,
            home_banner_sub_uk: document.getElementById("s-bs-uk").value,
            home_banner_sub_en: document.getElementById("s-bs-en").value,
            puppy_status_title_uk: document.getElementById("s-pt-uk").value,
            puppy_status_title_en: document.getElementById("s-pt-en").value,
            puppy_status_text_uk: document.getElementById("s-px-uk").value,
            puppy_status_text_en: document.getElementById("s-px-en").value,
          },
        }),
      });
      showToast("Статус та банер оновлено!");
    });
    document.getElementById("new-litter-btn").addEventListener("click", () => {
      state.editingLitter = { status: "available", puppies: [] };
      render();
    });
    el.querySelectorAll("[data-edit-lit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-edit-lit"));
        state.editingLitter = JSON.parse(JSON.stringify(state.litters.find((x) => x.id === id)));
        render();
      });
    });
    el.querySelectorAll("[data-del-lit]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Видалити цей приплід?")) return;
        await api(`/api/admin/litters?id=${btn.getAttribute("data-del-lit")}`, { method: "DELETE" });
        showToast("Видалено");
        await loadTabData("puppies");
      });
    });
  }

  /* ========================================================================
     4. ADULT DOGS
     ======================================================================== */
  function renderDogs(el, warn) {
    if (state.editingDog) {
      const d = state.editingDog;
      el.innerHTML = `
        ${warn}
        <div class="admin-topbar">
          <h1>${d.id ? esc(d.name) : "Додати собаку"}</h1>
          <button type="button" class="adm-btn adm-btn-outline" id="dog-back">← До списку собак</button>
        </div>
        <div class="panel-card">
          <div class="form-grid">
            <div class="field"><label>Повна кличка за родоводом</label><input id="d-name" value="${esc(d.name || "")}"></div>
            <div class="field"><label>URL slug (напр. rouze, magic)</label><input id="d-slug" value="${esc(d.slug || "")}"></div>
            <div class="field"><label>Домашня кличка (UA)</label><input id="d-cnuk" value="${esc(d.call_name_uk || "")}"></div>
            <div class="field"><label>Call Name (EN)</label><input id="d-cnen" value="${esc(d.call_name_en || "")}"></div>
            <div class="field"><label>Батько (Sire)</label><input id="d-sire" value="${esc(d.sire || "")}"></div>
            <div class="field"><label>Мати (Dam)</label><input id="d-dam" value="${esc(d.dam || "")}"></div>
            <div class="field"><label>Цитата (UA)</label><input id="d-quk" value="${esc(d.quote_uk || "")}"></div>
            <div class="field"><label>Quote (EN)</label><input id="d-qen" value="${esc(d.quote_en || "")}"></div>
            <div class="field"><label>Короткий опис на головній (UA)</label><textarea id="d-huk">${esc(d.home_excerpt_uk || "")}</textarea></div>
            <div class="field"><label>Homepage Excerpt (EN)</label><textarea id="d-hen">${esc(d.home_excerpt_en || "")}</textarea></div>
            <div class="field"><label>Повна біографія (UA)</label><textarea id="d-buk">${esc(d.bio_uk || "")}</textarea></div>
            <div class="field"><label>Full Bio (EN)</label><textarea id="d-ben">${esc(d.bio_en || "")}</textarea></div>
            <div class="field"><label>Титули (UA, по одному в рядку)</label><textarea id="d-tuk">${esc(d.titles_uk || "")}</textarea></div>
            <div class="field"><label>Titles (EN, one per line)</label><textarea id="d-ten">${esc(d.titles_en || "")}</textarea></div>
            <div class="field"><label>Опис родоводу (UA)</label><textarea id="d-puk">${esc(d.pedigree_text_uk || "")}</textarea></div>
            <div class="field"><label>Pedigree Story (EN)</label><textarea id="d-pen">${esc(d.pedigree_text_en || "")}</textarea></div>
            <div class="field"><label>Обкладинка (Cover URL)</label><input id="d-cov" value="${esc(d.cover_image || "")}"></div>
            <div class="field"><label>Портрет (Portrait URL)</label><input id="d-por" value="${esc(d.portrait_image || "")}"></div>
            <div class="field"><label>Фото з виставки (Show URL)</label><input id="d-shw" value="${esc(d.show_image || "")}"></div>
            <div class="field"><label>Зображення родоводу (Pedigree URL)</label><input id="d-pimg" value="${esc(d.pedigree_image || "")}"></div>
            <div class="field form-full"><label>Галерея (по одному URL в рядку)</label><textarea id="d-gal">${esc((d.gallery || []).join("\n"))}</textarea></div>
          </div>
          <div style="margin-top:18px; display:flex; gap:12px;">
            <button type="button" class="adm-btn adm-btn-gold" id="dog-save">💾 Зберегти</button>
          </div>
        </div>
      `;
      document.getElementById("dog-back").addEventListener("click", () => { state.editingDog = null; render(); });
      document.getElementById("dog-save").addEventListener("click", async () => {
        const payload = {
          id: d.id,
          name: document.getElementById("d-name").value,
          slug: document.getElementById("d-slug").value,
          call_name_uk: document.getElementById("d-cnuk").value,
          call_name_en: document.getElementById("d-cnen").value,
          sire: document.getElementById("d-sire").value,
          dam: document.getElementById("d-dam").value,
          quote_uk: document.getElementById("d-quk").value,
          quote_en: document.getElementById("d-qen").value,
          home_excerpt_uk: document.getElementById("d-huk").value,
          home_excerpt_en: document.getElementById("d-hen").value,
          bio_uk: document.getElementById("d-buk").value,
          bio_en: document.getElementById("d-ben").value,
          titles_uk: document.getElementById("d-tuk").value,
          titles_en: document.getElementById("d-ten").value,
          pedigree_text_uk: document.getElementById("d-puk").value,
          pedigree_text_en: document.getElementById("d-pen").value,
          cover_image: document.getElementById("d-cov").value,
          portrait_image: document.getElementById("d-por").value,
          show_image: document.getElementById("d-shw").value,
          pedigree_image: document.getElementById("d-pimg").value,
          gallery: document.getElementById("d-gal").value.split("\n").map((x) => x.trim()).filter(Boolean),
          sort_order: d.sort_order || 0,
          visible: 1,
        };
        await api("/api/admin/dogs", { method: d.id ? "PUT" : "POST", body: JSON.stringify(payload) });
        showToast("Собаку збережено!");
        await loadTabData("dogs");
      });
      return;
    }

    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Наші дорослі собаки (${state.dogs.length})</h1>
        <button type="button" class="adm-btn adm-btn-gold" id="new-dog-btn">+ Додати собаку</button>
      </div>
      <div class="panel-card">
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead><tr><th>Фото</th><th>Кличка</th><th>Вдома</th><th>Батьки</th><th>Дії</th></tr></thead>
            <tbody>
              ${state.dogs.map((d) => `
                <tr>
                  <td><img src="${esc(d.portrait_image || d.cover_image)}" class="thumb-sm" alt=""></td>
                  <td><strong>${esc(d.name)}</strong><br><small>/${esc(d.slug)}</small></td>
                  <td>${esc(d.call_name_uk)} / ${esc(d.call_name_en)}</td>
                  <td><small>${esc(d.sire)} × ${esc(d.dam)}</small></td>
                  <td>
                    <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-edit-dog="${d.id}">Редагувати</button>
                    <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-dog="${d.id}">×</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("new-dog-btn").addEventListener("click", () => { state.editingDog = { gallery: [] }; render(); });
    el.querySelectorAll("[data-edit-dog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editingDog = JSON.parse(JSON.stringify(state.dogs.find((x) => x.id === Number(btn.getAttribute("data-edit-dog")))));
        render();
      });
    });
    el.querySelectorAll("[data-del-dog]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Видалити профіль собаки?")) return;
        await api(`/api/admin/dogs?id=${btn.getAttribute("data-del-dog")}`, { method: "DELETE" });
        showToast("Видалено");
        await loadTabData("dogs");
      });
    });
  }

  /* ========================================================================
     5. POSTS (BLOG / NEWS / PHOTO ALBUMS)
     ======================================================================== */
  function renderPosts(el, warn) {
    if (state.editingPost) {
      const p = state.editingPost;
      el.innerHTML = `
        ${warn}
        <div class="admin-topbar">
          <h1>${p.id ? "Редагування публікації" : "Нова публікація"}</h1>
          <button type="button" class="adm-btn adm-btn-outline" id="post-back">← До списку</button>
        </div>
        <div class="panel-card">
          <div class="form-grid" style="margin-bottom:18px;">
            <div class="field">
              <label>Розділ</label>
              <select id="p-cat">
                <option value="blog" ${p.category === "blog" ? "selected" : ""}>Блог заводчика</option>
                <option value="news" ${p.category === "news" ? "selected" : ""}>Новини</option>
                <option value="photo" ${p.category === "photo" ? "selected" : ""}>Фотоальбом</option>
                <option value="litter" ${p.category === "litter" ? "selected" : ""}>Приплід (архів)</option>
              </select>
            </div>
            <div class="field"><label>Дата (ДД.ММ.РРРР)</label><input id="p-date" value="${esc(p.date || "")}"></div>
            <div class="field"><label>URL slug</label><input id="p-slug" value="${esc(p.slug || "")}" placeholder="auto-generated"></div>
            <div class="field">
              <label>Обкладинка (URL або завантажити)</label>
              <div style="display:flex; gap:8px;">
                <input id="p-cov" value="${esc(p.cover_image || "")}">
                <input type="file" id="p-cov-file" accept="image/*" style="display:none;">
                <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" onclick="document.getElementById('p-cov-file').click()">📤</button>
              </div>
            </div>
            <div class="field">
              <label>Статус публікації</label>
              <select id="p-pub">
                <option value="1" ${p.published !== 0 ? "selected" : ""}>Опубліковано</option>
                <option value="0" ${p.published === 0 ? "selected" : ""}>Чернетка</option>
              </select>
            </div>
          </div>

          <div class="lang-tabs">
            <button type="button" class="lang-tab active" data-ltab="uk">🇺🇦 Українська (UA)</button>
            <button type="button" class="lang-tab" data-ltab="en">🇬🇧 English (EN)</button>
          </div>

          <div id="pane-uk">
            <div class="field" style="margin-bottom:12px;"><label>Заголовок (UA)</label><input id="p-tuk" value="${esc(p.title_uk || "")}"></div>
            <div class="field" style="margin-bottom:12px;"><label>Короткий опис (UA)</label><textarea id="p-euk" style="min-height:64px;">${esc(p.excerpt_uk || "")}</textarea></div>
            <div class="field"><label>Текст статті HTML (UA)</label><textarea id="p-buk" style="min-height:240px;">${esc(p.body_html_uk || "")}</textarea></div>
          </div>

          <div id="pane-en" style="display:none;">
            <div class="field" style="margin-bottom:12px;"><label>Title (EN)</label><input id="p-ten" value="${esc(p.title_en || "")}"></div>
            <div class="field" style="margin-bottom:12px;"><label>Excerpt (EN)</label><textarea id="p-een" style="min-height:64px;">${esc(p.excerpt_en || "")}</textarea></div>
            <div class="field"><label>Article Body HTML (EN)</label><textarea id="p-ben" style="min-height:240px;">${esc(p.body_html_en || "")}</textarea></div>
          </div>

          <div class="field" style="margin-top:16px;">
            <label>Додаткові фото галереї (по одному URL в рядку)</label>
            <textarea id="p-imgs" style="min-height:80px;">${esc((p.images || []).join("\n"))}</textarea>
            <input type="file" id="p-gal-file" accept="image/*" style="display:none;">
            <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" style="margin-top:8px;" onclick="document.getElementById('p-gal-file').click()">📤 Завантажити фото в галерею</button>
          </div>

          <div style="margin-top:20px; display:flex; gap:12px;">
            <button type="button" class="adm-btn adm-btn-gold" id="post-save">💾 Зберегти публікацію</button>
          </div>
        </div>
      `;

      el.querySelectorAll("[data-ltab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const l = btn.getAttribute("data-ltab");
          el.querySelectorAll("[data-ltab]").forEach((b) => b.classList.toggle("active", b === btn));
          document.getElementById("pane-uk").style.display = l === "uk" ? "block" : "none";
          document.getElementById("pane-en").style.display = l === "en" ? "block" : "none";
        });
      });
      document.getElementById("post-back").addEventListener("click", () => { state.editingPost = null; render(); });
      document.getElementById("p-cov-file").addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        const url = await uploadFile(e.target.files[0]);
        if (url) document.getElementById("p-cov").value = url;
      });
      document.getElementById("p-gal-file").addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        const url = await uploadFile(e.target.files[0]);
        if (url) {
          const ta = document.getElementById("p-imgs");
          ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + url;
        }
      });
      document.getElementById("post-save").addEventListener("click", async () => {
        const payload = {
          id: p.id,
          category: document.getElementById("p-cat").value,
          date: document.getElementById("p-date").value,
          slug: document.getElementById("p-slug").value,
          cover_image: document.getElementById("p-cov").value,
          published: document.getElementById("p-pub").value === "1" ? 1 : 0,
          title_uk: document.getElementById("p-tuk").value,
          excerpt_uk: document.getElementById("p-euk").value,
          body_html_uk: document.getElementById("p-buk").value,
          title_en: document.getElementById("p-ten").value,
          excerpt_en: document.getElementById("p-een").value,
          body_html_en: document.getElementById("p-ben").value,
          images: document.getElementById("p-imgs").value.split("\n").map((x) => x.trim()).filter(Boolean),
        };
        await api("/api/admin/posts", { method: p.id ? "PUT" : "POST", body: JSON.stringify(payload) });
        showToast("Публікацію збережено!");
        await loadTabData("posts");
      });
      return;
    }

    const q = state.postSearch.toLowerCase();
    const filtered = state.posts.filter((p) => {
      if (state.postFilterCat !== "all" && p.category !== state.postFilterCat) return false;
      if (q && !`${p.title_uk} ${p.title_en} ${p.slug}`.toLowerCase().includes(q)) return false;
      return true;
    });

    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Блог, Новини та Фотоальбоми (${filtered.length})</h1>
        <button type="button" class="adm-btn adm-btn-gold" id="new-post-btn">+ Нова публікація</button>
      </div>
      <div class="panel-card">
        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-bottom:16px; align-items:center;">
          ${[["all","Усі"],["blog","Блог"],["news","Новини"],["photo","Фото"],["litter","Приплоди"]].map(([c, lbl]) => `
            <button type="button" class="adm-btn ${state.postFilterCat === c ? "adm-btn-primary" : "adm-btn-outline"} adm-btn-sm" data-pcat="${c}">${lbl}</button>
          `).join("")}
          <input type="search" id="p-search" placeholder="Пошук за назвою..." value="${esc(state.postSearch)}" style="margin-left:auto; padding:7px 12px; border:1px solid #cbd5e1; border-radius:8px; min-width:220px;">
        </div>
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead><tr><th>Фото</th><th>Заголовок (UA / EN)</th><th>Розділ</th><th>Дата</th><th>Дії</th></tr></thead>
            <tbody>
              ${filtered.map((p) => `
                <tr>
                  <td><img src="${esc(p.cover_image || (p.images && p.images[0]) || "")}" class="thumb-sm" alt=""></td>
                  <td><strong>${esc(p.title_uk)}</strong><br><small style="color:#64748b;">${esc(p.title_en)}</small></td>
                  <td>${esc(p.category)}</td>
                  <td>${esc(p.date)}</td>
                  <td style="white-space:nowrap;">
                    <button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-edit-post="${p.id}">Редагувати</button>
                    <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-post="${p.id}">×</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("new-post-btn").addEventListener("click", () => {
      state.editingPost = { category: state.postFilterCat === "all" ? "blog" : state.postFilterCat, published: 1, images: [], date: new Date().toLocaleDateString("uk-UA") };
      render();
    });
    el.querySelectorAll("[data-pcat]").forEach((btn) => {
      btn.addEventListener("click", () => { state.postFilterCat = btn.getAttribute("data-pcat"); render(); });
    });
    document.getElementById("p-search").addEventListener("input", (e) => { state.postSearch = e.target.value; render(); });
    el.querySelectorAll("[data-edit-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editingPost = JSON.parse(JSON.stringify(state.posts.find((x) => x.id === Number(btn.getAttribute("data-edit-post")))));
        render();
      });
    });
    el.querySelectorAll("[data-del-post]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Видалити публікацію?")) return;
        await api(`/api/admin/posts?id=${btn.getAttribute("data-del-post")}`, { method: "DELETE" });
        showToast("Публікацію видалено");
        await loadTabData("posts");
      });
    });
  }

  /* ========================================================================
     6. MEDIA LIBRARY
     ======================================================================== */
  async function uploadFile(file) {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await api("/api/admin/upload", { method: "POST", body: fd });
      showToast("Фото завантажено!");
      return res.url;
    } catch (e) {
      showToast("Помилка завантаження: " + e.message);
      return null;
    }
  }

  function renderMedia(el, warn) {
    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Медіатека завантажених фото (${state.media.length})</h1>
        <div>
          <input type="file" id="media-upload-input" accept="image/*" multiple style="display:none;">
          <button type="button" class="adm-btn adm-btn-gold" onclick="document.getElementById('media-upload-input').click()">📤 Завантажити фото</button>
        </div>
      </div>
      <div class="panel-card">
        <p style="margin-top:0; color:#64748b;">Завантажені фото зберігаються у Cloudflare D1/R2 та одразу доступні за посиланням для статей, собак і приплодів (макс. 2 МБ на фото).</p>
        <div class="media-grid">
          ${state.media.map((m) => `
            <div class="media-item">
              <img src="${esc(m.url)}" alt="${esc(m.filename)}">
              <div class="media-item-meta">
                <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(m.filename)}</div>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-copy-url="${esc(m.url)}" style="flex:1;">Копіювати URL</button>
                  <button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-media="${esc(m.id)}">×</button>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
        ${!state.media.length ? `<p style="color:#64748b;">Ще немає додатково завантажених фото (219 фото з переносу вже вбудовані в /images/).</p>` : ""}
      </div>
    `;

    document.getElementById("media-upload-input").addEventListener("change", async (e) => {
      for (const f of e.target.files) {
        await uploadFile(f);
      }
      await loadTabData("media");
    });
    el.querySelectorAll("[data-copy-url]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(btn.getAttribute("data-copy-url"));
        showToast("Посилання скопійовано!");
      });
    });
    el.querySelectorAll("[data-del-media]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Видалити це фото?")) return;
        await api(`/api/admin/upload?id=${encodeURIComponent(btn.getAttribute("data-del-media"))}`, { method: "DELETE" });
        showToast("Фото видалено");
        await loadTabData("media");
      });
    });
  }

  /* ========================================================================
     7. SETTINGS (CONTACTS, TELEGRAM BOT, EMAIL NOTIFICATIONS, PASSWORD)
     ======================================================================== */
  function renderSettings(el, warn) {
    const s = state.settings || {};
    el.innerHTML = `
      ${warn}
      <div class="admin-topbar">
        <h1>Налаштування сайту та сповіщень</h1>
      </div>

      <div class="panel-card">
        <h2>Контакти та соцмережі</h2>
        <div class="form-grid">
          <div class="field"><label>Email розплідника</label><input id="set-email" value="${esc(s.contact_email || "caritasmeavita@gmail.com")}"></div>
          <div class="field"><label>Телефон (для посилань tel:)</label><input id="set-phone" value="${esc(s.contact_phone || "+380503362863")}"></div>
          <div class="field"><label>Телефон (відображення)</label><input id="set-phonedisp" value="${esc(s.contact_phone_display || "+380 (50) 336-28-63")}"></div>
          <div class="field"><label>Telegram URL</label><input id="set-tg" value="${esc(s.telegram_url || "https://t.me/caritasmeavita")}"></div>
          <div class="field"><label>Instagram URL</label><input id="set-ig" value="${esc(s.instagram_url || "https://www.instagram.com/mini_schnauzer.ua/")}"></div>
          <div class="field"><label>Facebook URL</label><input id="set-fb" value="${esc(s.facebook_url || "https://www.facebook.com/caritasmeavita")}"></div>
          <div class="field"><label>Адреса (UA)</label><input id="set-auk" value="${esc(s.address_uk || "м. Славутич, Київська область, Україна")}"></div>
          <div class="field"><label>Address (EN)</label><input id="set-aen" value="${esc(s.address_en || "Slavutych, Kyiv Region, Ukraine")}"></div>
        </div>
      </div>

      <div class="panel-card">
        <h2>🔔 Сповіщення про нові Анкети (Telegram + Email)</h2>
        <p style="margin-top:0; color:#64748b;">Усі заповнені анкети завжди зберігаються в адмін-панелі. Вкажіть дані Telegram-бота та/або API-ключ Resend/Brevo для миттєвих сповіщень на телефон та пошту <strong>caritasmeavita@gmail.com</strong>.</p>
        <div class="form-grid">
          <div class="field"><label>Telegram Bot Token (від @BotFather)</label><input id="set-tgtok" type="password" value="${esc(s.telegram_bot_token || "")}" placeholder="123456789:AAH..."></div>
          <div class="field"><label>Telegram Chat ID (ваш ID або ID групи)</label><input id="set-tgchat" value="${esc(s.telegram_chat_id || "")}" placeholder="Напр. 123456789"></div>
          <div class="field"><label>Email отримувача анкет</label><input id="set-nemail" value="${esc(s.notify_email || "caritasmeavita@gmail.com")}"></div>
          <div class="field"><label>Resend API Key (безкоштовно 3000 листів/міс — resend.com)</label><input id="set-resend" type="password" value="${esc(s.resend_api_key || "")}" placeholder="re_..."></div>
          <div class="field"><label>Email відправника (From)</label><input id="set-efrom" value="${esc(s.email_from || "Caritas Mea Vita <onboarding@resend.dev>")}"></div>
          <div class="field"><label>Або Brevo API Key (альтернатива — brevo.com)</label><input id="set-brevo" type="password" value="${esc(s.brevo_api_key || "")}" placeholder="xkeysib-..."></div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:16px;">
          <button type="button" class="adm-btn adm-btn-outline" id="test-tg-btn">✈️ Надіслати тест у Telegram</button>
          <button type="button" class="adm-btn adm-btn-outline" id="test-email-btn">✉️ Надіслати тест на Email</button>
        </div>
      </div>

      <div class="panel-card">
        <h2>🔐 Зміна пароля адміністратора</h2>
        <div class="form-grid">
          <div class="field"><label>Новий пароль (мін. 6 символів, залиште порожнім, щоб не змінювати)</label><input id="set-newpass" type="password" placeholder="Новий надійний пароль"></div>
        </div>
        <div style="margin-top:18px;">
          <button type="button" class="adm-btn adm-btn-gold" id="save-settings-btn">💾 Зберегти всі налаштування</button>
        </div>
      </div>
    `;

    document.getElementById("save-settings-btn").addEventListener("click", async () => {
      const newPassword = document.getElementById("set-newpass").value.trim();
      await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          new_password: newPassword || undefined,
          settings: {
            contact_email: document.getElementById("set-email").value,
            contact_phone: document.getElementById("set-phone").value,
            contact_phone_display: document.getElementById("set-phonedisp").value,
            telegram_url: document.getElementById("set-tg").value,
            instagram_url: document.getElementById("set-ig").value,
            facebook_url: document.getElementById("set-fb").value,
            address_uk: document.getElementById("set-auk").value,
            address_en: document.getElementById("set-aen").value,
            telegram_bot_token: document.getElementById("set-tgtok").value,
            telegram_chat_id: document.getElementById("set-tgchat").value,
            notify_email: document.getElementById("set-nemail").value,
            resend_api_key: document.getElementById("set-resend").value,
            email_from: document.getElementById("set-efrom").value,
            brevo_api_key: document.getElementById("set-brevo").value,
          },
        }),
      });
      if (newPassword) state.usingDefaultPassword = false;
      showToast("Налаштування збережено!");
      await loadTabData("settings");
    });

    document.getElementById("test-tg-btn").addEventListener("click", async () => {
      try {
        await api("/api/admin/settings", { method: "POST", body: JSON.stringify({ action: "test_telegram" }) });
        showToast("✅ Тестове повідомлення надіслано в Telegram!");
      } catch (e) {
        showToast("❌ Telegram: " + e.message);
      }
    });
    document.getElementById("test-email-btn").addEventListener("click", async () => {
      try {
        await api("/api/admin/settings", { method: "POST", body: JSON.stringify({ action: "test_email" }) });
        showToast("✅ Тестовий лист надіслано!");
      } catch (e) {
        showToast("❌ Email: " + e.message);
      }
    });
  }

  checkAuth();
})();
