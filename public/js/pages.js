// Caritas Mea Vita — Public Page Renderers (Home, Puppy, About, Dogs, Blog/News/Photo, Post, Breed, Contacts, Sitemap)

window.CMV_PAGES = (function () {
  const esc = (s) => window.CMV.esc(s);

  const EN_IMAGE_MAP = {
    "/images/91e0e8e3______.jpg": "/images/cover_0je3nh4h51_en.jpg",
    "/images/26d1372d_____.jpg": "/images/cover_zavodchik_en.jpg",
    "/images/2f2bcbd0_allergy.jpg": "/images/cover_allergy_en.jpg",
    "/images/d07761b4_allergy.jpg": "/images/cover_allergy_en.jpg",
    "/images/448dea43___.png": "/images/cover_questions_en.jpg",
    "/images/cb962b7f_1.jpg": "/images/cover_dailycare_en.jpg",
  };

  function localizeImg(src, lang) {
    if (!src) return src;
    if (lang === "en" && EN_IMAGE_MAP[src]) return EN_IMAGE_MAP[src];
    return src;
  }

  function localizeHtml(html, lang) {
    if (!html || lang !== "en") return html;
    let out = html;
    for (const [ukSrc, enSrc] of Object.entries(EN_IMAGE_MAP)) {
      if (out.includes(ukSrc)) out = out.split(ukSrc).join(enSrc);
    }
    return out;
  }

  function postUrl(p) {
    if (p.orig_path) return p.orig_path;
    if (p.category === "news") return `/news/tpost/${p.slug}`;
    if (p.category === "photo") return `/photo/tpost/${p.slug}`;
    return `/tpost/${p.slug}`;
  }

  function postTitle(p, lang) {
    return lang === "en" ? p.title_en || p.title_uk : p.title_uk || p.title_en;
  }

  function postExcerpt(p, lang) {
    return lang === "en" ? p.excerpt_en || p.excerpt_uk : p.excerpt_uk || p.excerpt_en;
  }

  function postBody(p, lang) {
    const raw = lang === "en" ? p.body_html_en || p.body_html_uk : p.body_html_uk || p.body_html_en;
    return localizeHtml(raw, lang);
  }

  function renderPostCard(p, lang, btnClass = "btn-navy") {
    const tr = window.CMV.t();
    const img = localizeImg(p.cover_image || (p.images && p.images[0]) || "/images/6e967f6f_0N7A7109-Edit.jpg", lang);
    const url = postUrl(p);
    const title = postTitle(p, lang);
    const excerpt = postExcerpt(p, lang);
    const extraCount = p.images && p.images.length > 1 ? ` · ${p.images.length} ${tr.common.photosCount}` : "";
    return `
      <article class="post-card">
        <a href="${esc(url)}" class="post-card-img-wrap">
          <img src="${esc(img)}" alt="${esc(title)}" loading="lazy">
        </a>
        <h3 class="post-card-title"><a href="${esc(url)}">${esc(title)}</a></h3>
        ${excerpt ? `<p class="post-card-excerpt">${esc(excerpt)}</p>` : ""}
        <div class="post-card-date">${esc(p.date || "")}${esc(extraCount)}</div>
        <a href="${esc(url)}" class="btn ${btnClass}">${esc(tr.common.readMore)}</a>
      </article>
    `;
  }

  function renderMessengerBar() {
    const c = window.CMV.getContacts();
    const I = window.CMV.ICONS;
    return `
      <div class="messenger-grid">
        <a href="mailto:${esc(c.email)}" class="messenger-tile email">${I.mail}<span>Email</span></a>
        <a href="${esc(c.whatsapp_url)}" target="_blank" rel="noopener" class="messenger-tile whatsapp">${I.wa}<span>WhatsApp</span></a>
        <a href="${esc(c.instagram_url)}" target="_blank" rel="noopener" class="messenger-tile instagram">${I.ig}<span>Instagram</span></a>
        <a href="${esc(c.telegram_url)}" target="_blank" rel="noopener" class="messenger-tile telegram">${I.tg}<span>Telegram</span></a>
      </div>
    `;
  }

  /* ========================================================================
     1. HOMEPAGE (/)
     ======================================================================== */
  function renderHome(lang, data) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const h = tr.home;
    const s = (data && data.settings) || {};
    const dogs = (data && data.dogs) || [];
    const blogPosts = ((data && data.posts) || []).filter((p) => p.category === "blog").slice(0, 3);
    const c = window.CMV.getContacts();

    const bannerShow = s.home_banner_enabled !== "0" && s.home_banner_enabled !== false;
    const bannerTitle = lang === "en"
      ? s.home_banner_title_en || "Available puppies born 16.10.2025!"
      : s.home_banner_title_uk || "В розпліднику є вільні цуценята, народжені 16.10.2025 р.";
    const bannerSub = lang === "en"
      ? s.home_banner_sub_en || "Puppies are fully ready to move to their loving new families."
      : s.home_banner_sub_uk || "Діти повністю готові до переїзду в нові родини.";
    const bannerImg = s.home_banner_image || "/images/699516ad_photo.JPEG";

    const igPhotos = Array.isArray(s.instagram_gallery) && s.instagram_gallery.length
      ? s.instagram_gallery
      : [
          "/images/e7005399_09_03_2019_04.jpg",
          "/images/bc1a93d0_DSC_2828-Edit-2.jpg",
          "/images/43b64ce8_DSC_1215.jpg",
          "/images/7a6e0dbe_0N7A0709.jpg",
          "/images/d0630070_0N7A0008.jpg",
          "/images/f628bc42_0N7A0270-Edit-Edit.jpg",
          "/images/4848595c_0N7A1332.jpg",
          "/images/c169a195_Aurora-08f.jpg",
        ];

    const dogsHtml = dogs
      .map((d, idx) => {
        const rev = idx % 2 === 1 ? "reverse" : "";
        const cn = lang === "en" ? d.call_name_en || d.call_name_uk : d.call_name_uk;
        const quote = lang === "en" ? d.quote_en || d.quote_uk : d.quote_uk;
        const excerpt = lang === "en" ? d.home_excerpt_en || d.home_excerpt_uk : d.home_excerpt_uk;
        const btnLabel = lang === "en" ? `${tr.common.dogPagePrefix} ${cn}` : `Сторінка ${cn}`;
        return `
          <div class="dog-overlap ${rev}">
            <div class="dog-overlap-photo">
              <img src="${esc(d.cover_image || d.portrait_image)}" alt="${esc(d.name)}" loading="lazy">
            </div>
            <div class="dog-overlap-card">
              <h3>${esc(d.name)}</h3>
              <div class="dog-parents">${esc(d.sire)} × ${esc(d.dam)}</div>
              ${quote ? `<p><em>${esc(quote)}</em></p>` : ""}
              <p>${esc(excerpt)}</p>
              <a href="/${esc(d.slug)}" class="btn btn-navy">${esc(btnLabel)}</a>
            </div>
          </div>
        `;
      })
      .join("");

    root.innerHTML = `
      <section class="hero" style="background-image:url('/images/2eac1a4a_0N7A0326-Edit-Edit-E.jpg')">
        <div class="hero-content">
          <div class="hero-kicker">${esc(h.heroKicker)}</div>
          <h1 class="hero-title">${esc(h.heroTitle)}</h1>
        </div>
        <a href="#motto" class="hero-scroll" aria-label="Scroll down">${window.CMV.ICONS.down}</a>
      </section>

      <section class="announcement-bar" id="motto">
        <div class="container">
          <p class="announcement-motto">${esc(h.motto)}</p>
        </div>
      </section>

      ${bannerShow ? `
      <section class="litter-banner">
        <div class="container">
          <div class="litter-banner-card">
            <img src="${esc(bannerImg)}" alt="${esc(bannerTitle)}">
            <div class="litter-banner-text">
              <h2>${esc(bannerTitle)}</h2>
              <p>${esc(bannerSub)}</p>
              <div style="display:flex; flex-wrap:wrap; gap:12px;">
                <a href="/puppy" class="btn btn-gold">${esc(tr.nav.puppies)}</a>
                <button type="button" class="btn btn-outline-light" data-open-quiz="1">${esc(tr.common.fillQuiz)}</button>
              </div>
            </div>
          </div>
        </div>
      </section>` : ""}

      <!-- Section 1 (#a3acb1) -->
      <section class="section bg-slate">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">1</div></div>
          <div class="split-block">
            <div class="split-media">
              <img src="/images/d283aa7e_noroot.png" alt="${esc(h.s1Title)}" loading="lazy">
            </div>
            <div class="split-body">
              <h2>${esc(h.s1Title)}</h2>
              ${h.s1Body.map((p) => `<p>${esc(p)}</p>`).join("")}
              <a href="/aboutus" class="btn btn-navy">${esc(tr.common.readAboutUs)}</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2 (#3c5b74) -->
      <section class="section bg-steel">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">2</div></div>
          <div class="split-block reverse">
            <div class="split-media">
              <img src="${esc(localizeImg("/images/2f2bcbd0_allergy.jpg", lang))}" alt="${esc(h.s2Title)}" loading="lazy">
            </div>
            <div class="split-body">
              <h2>${esc(h.s2Title)}</h2>
              ${h.s2Body.map((p) => `<p>${esc(p)}</p>`).join("")}
              <a href="/tpost/t6tu2agrt1-gpoalergennst-tsvergshnautsera" class="btn btn-navy btn-sheen">${esc(h.s2Btn)}</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 3 (#3c5b74) -->
      <section class="section bg-steel" style="border-top:1px solid rgba(255,255,255,0.12);">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">3</div></div>
          <div class="split-block">
            <div class="split-media">
              <img src="/images/00433f44___.jpg" alt="${esc(h.s3Title)}" loading="lazy">
            </div>
            <div class="split-body">
              <h2>${esc(h.s3Title)}</h2>
              ${h.s3Body.map((p) => `<p>${esc(p)}</p>`).join("")}
              <a href="/aboutbreed#faq" class="btn btn-navy btn-sheen">${esc(h.s3Btn)}</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 4 (#a3acb1 + overlapping #e8e8e8 cards) -->
      <section class="section bg-slate" id="dogs">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">4</div></div>
          <h2 class="section-heading">${esc(h.s4Title)}</h2>
          <p class="section-subheading">${esc(h.s4Sub)}</p>
          <div class="dog-showcase-list">${dogsHtml}</div>
        </div>
      </section>

      <!-- Section 5 (#3c5b74 - Blog Grid) -->
      <section class="section bg-steel">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">5</div></div>
          <h2 class="section-heading">${esc(h.s5Title)}</h2>
          <div class="posts-grid" style="margin-top:36px;">
            ${blogPosts.map((p) => renderPostCard(p, lang, "btn-navy")).join("")}
          </div>
          <div class="section-cta-center">
            <a href="/blog" class="btn btn-slate">${esc(tr.common.goToBlog)}</a>
          </div>
        </div>
      </section>

      <!-- Section 6 (#a3acb1) -->
      <section class="section bg-slate">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">6</div></div>
          <div class="split-block reverse">
            <div class="split-media">
              <img src="/images/f9b4748a_noroot.png" alt="${esc(h.s6Title)}" loading="lazy">
            </div>
            <div class="split-body">
              <h2>${esc(h.s6Title)}</h2>
              ${h.s6Body.map((p) => `<p>${esc(p)}</p>`).join("")}
              <a href="/tpost/vdj0xz96p1-v-kakom-vozraste-schenok-uezzhaet-domoi" class="btn btn-navy">${esc(tr.common.readInBlog)}</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 7: Messengers + Instagram 4x2 Grid -->
      <section class="bg-navy">
        <div class="container" style="padding-top:44px; padding-bottom:24px;">
          <div class="section-badge-wrap"><div class="section-badge">7</div></div>
          <h2 class="section-heading">${esc(h.s7Title)}</h2>
          <p class="section-subheading">${esc(h.s7Sub)}</p>
        </div>
        ${renderMessengerBar()}
        <div class="ig-grid">
          ${igPhotos.slice(0, 8).map((src) => `
            <a href="${esc(c.instagram_url)}" target="_blank" rel="noopener" class="ig-tile">
              <img src="${esc(src)}" alt="Caritas Mea Vita Instagram" loading="lazy">
            </a>
          `).join("")}
        </div>
      </section>

      ${window.CMV.renderPageSwitcher("/aboutbreed", h.switchLeft, "/puppy", h.switchRight)}
    `;
  }

  /* ========================================================================
     2. PUPPIES (/puppy)
     ======================================================================== */
  const CONTRACT_PAGES = [
    "/images/92911c09_f44f879fa053f7e3c618.jpg",
    "/images/7e188ea7_f44f879fa053f7e3c618.jpg",
    "/images/8a3de0e8_f44f879fa053f7e3c618.jpg",
  ];
  const WHY_IMGS = [
    "/images/d0630070_0N7A0008.jpg",
    "/images/f628bc42_0N7A0270-Edit-Edit.jpg",
    "/images/64aa0d87__.jpg",
    "/images/4848595c_0N7A1332.jpg",
  ];

  function renderPuppy(lang, data) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const p = tr.puppy;
    const s = (data && data.settings) || {};
    const litters = (data && data.litters) || [];

    const statusTitle = lang === "en"
      ? s.puppy_status_title_en || "No puppies currently available"
      : s.puppy_status_title_uk || "Зараз у нас немає цуценят";
    const statusText = lang === "en"
      ? s.puppy_status_text_en || "Planned litter: late autumn 2026. Reservations are paused; new questionnaires will be reviewed once puppies are born."
      : s.puppy_status_text_uk || "Заплановане поповнення: пізня осінь 2026 р. Бронювання призупинено, нові анкети будуть розглянуті після народження малюків.";

    const littersHtml = litters.map((lit) => {
      const lTitle = lang === "en" ? lit.title_en || lit.title_uk : lit.title_uk;
      const lSum = lang === "en" ? lit.summary_en || lit.summary_uk : lit.summary_uk;
      const puppies = lit.puppies || [];
      return `
        <div class="info-card" style="margin-bottom:28px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px;">
            <h3 style="margin:0;">${esc(lTitle)} ${lit.dob ? `(${esc(lit.dob)})` : ""}</h3>
            <span class="status-pill status-${esc(lit.status || "planned")}">${esc(tr.common[lit.status] || lit.status)}</span>
          </div>
          ${lit.sire || lit.dam ? `<div class="dog-parents" style="margin-bottom:10px;">${esc(lit.sire)} × ${esc(lit.dam)}</div>` : ""}
          ${lSum ? `<p>${esc(lSum)}</p>` : ""}
          ${lit.pedigree_image ? `
            <div style="margin:16px 0;">
              <img src="${esc(lit.pedigree_image)}" alt="${esc(p.pedigreeTitle)}" style="border-radius:8px; cursor:zoom-in; max-height:440px; margin:0 auto;" data-zoom-single="${esc(lit.pedigree_image)}">
            </div>` : ""}
          ${puppies.length ? `
            <div class="posts-grid" style="margin-top:20px;">
              ${puppies.map((pup) => `
                <div style="background:#f8fafc; border-radius:10px; overflow:hidden; border:1px solid #dbe2ea; text-align:center; padding-bottom:16px;">
                  ${pup.photo ? `<img src="${esc(pup.photo)}" alt="${esc(pup.name)}" style="width:100%; height:220px; object-fit:cover; cursor:zoom-in;" data-zoom-single="${esc(pup.photo)}">` : ""}
                  <div style="padding:14px 16px 0;">
                    <h4 style="margin:0 0 6px; font-size:21px; color:#00243f;">${esc(pup.name)}</h4>
                    <div style="margin-bottom:8px;"><span class="status-pill status-${esc(pup.status || "available")}">${esc(tr.common[pup.status] || pup.status)}</span></div>
                    <p style="margin:0; font-size:17px;">${esc(lang === "en" ? pup.desc_en || pup.desc_uk : pup.desc_uk)}</p>
                  </div>
                </div>
              `).join("")}
            </div>` : ""}
        </div>
      `;
    }).join("");

    root.innerHTML = `
      <section class="hero hero-sub" style="background-image:url('/images/6e967f6f_0N7A7109-Edit.jpg')">
        <div class="hero-content">
          <h1 class="hero-title">${esc(p.heroTitle)}</h1>
          <p class="hero-subtitle">${esc(p.heroSub)}</p>
        </div>
      </section>

      <!-- 1. Current Status & Litters -->
      <section class="section bg-light">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">1</div></div>
          <div class="info-card" style="text-align:center; max-width:860px; margin:0 auto 36px;">
            <h2 style="margin:0 0 12px; font-size:32px; color:#00243f;">${esc(statusTitle)}</h2>
            <p style="font-size:21px; margin:0 0 22px;">${esc(statusText)}</p>
            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:14px;">
              <button type="button" class="btn btn-navy btn-sheen" data-open-quiz="1">${esc(tr.common.fillQuiz)}</button>
              <button type="button" class="btn btn-outline-navy" id="open-contract-btn">${esc(tr.common.readContract)}</button>
            </div>
          </div>
          ${littersHtml}
        </div>
      </section>

      <!-- 2. Terms & Booking Procedure -->
      <section class="section bg-slate">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">2</div></div>
          <div class="split-block" style="margin-bottom:56px;">
            <div class="split-media">
              <img src="/images/c169a195_Aurora-08f.jpg" alt="${esc(p.termsTitle)}" loading="lazy">
            </div>
            <div class="split-body">
              <h2>${esc(p.termsTitle)}</h2>
              <p>${esc(p.termsLead)}</p>
              <ul class="terms-list">
                ${p.termsList.map((item) => `<li>${esc(item)}</li>`).join("")}
              </ul>
            </div>
          </div>

          <div class="split-block reverse">
            <div class="split-media">
              <img src="/images/45f63e74_noroot.png" alt="${esc(p.bookingTitle)}" loading="lazy">
            </div>
            <div class="split-body">
              <h2>${esc(p.bookingTitle)}</h2>
              <ul class="terms-list">
                ${p.bookingList.map((item) => `<li>${esc(item)}</li>`).join("")}
              </ul>
              <p style="margin-top:16px;">${esc(p.askBeforeText)}</p>
              <div style="display:flex; flex-wrap:wrap; gap:12px; margin-top:16px;">
                <button type="button" class="btn btn-navy" data-open-quiz="1">${esc(tr.common.fillQuiz)}</button>
                <a href="/contacts" class="btn btn-outline-navy">${esc(tr.common.contacts)}</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Why Choose Us (4 Pillars) -->
      <section class="section bg-steel">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">3</div></div>
          <h2 class="section-heading">${esc(p.whyTitle)}</h2>
          <p class="section-subheading">${esc(p.whySub)}</p>
          <div class="dog-showcase-list">
            ${p.pillars.map((pil, idx) => `
              <div class="dog-overlap ${idx % 2 === 1 ? "reverse" : ""}">
                <div class="dog-overlap-photo">
                  <img src="${esc(WHY_IMGS[idx])}" alt="${esc(pil.title)}" loading="lazy">
                </div>
                <div class="dog-overlap-card">
                  <h3>${esc(pil.title)}</h3>
                  <p>${esc(pil.text)}</p>
                  <p style="font-weight:700; color:#b67929;">${esc(pil.motto)}</p>
                </div>
              </div>
            `).join("")}
          </div>
          <div class="section-cta-center">
            <button type="button" class="btn btn-gold btn-sheen" data-open-quiz="1">${esc(tr.common.fillQuiz)}</button>
          </div>
        </div>
      </section>

      <section class="hero hero-sub" style="min-height:320px; background-image:url('/images/00a29de2_0N7A0326-Edit-Edit-E.jpg')">
        <div class="hero-content">
          <h2 class="hero-kicker">${esc(p.closingTitle)}</h2>
        </div>
      </section>

      ${renderMessengerBar()}
      ${window.CMV.renderPageSwitcher("/blog", tr.nav.blog, "/aboutbreed", tr.nav.breed)}
    `;

    const contractBtn = document.getElementById("open-contract-btn");
    if (contractBtn) {
      contractBtn.addEventListener("click", () => {
        if (window.CMV_CONTRACT) window.CMV_CONTRACT.open(lang);
        else window.CMV.openLightbox(CONTRACT_PAGES, 0);
      });
    }
    bindSingleZoom(root);
  }

  /* ========================================================================
     3. ABOUT US (/aboutus)
     ======================================================================== */
  const ABOUT_IMGS = [
    "/images/bc1506c6_0N7A0611.jpg",
    "/images/e2ead154_1DX_6777.jpg",
    "/images/5da7d397_Kennel_678_18.jpg",
    "/images/dbae9fb3_DSC_2795-Edit-2.jpg",
    "/images/5f563a13_aboutus-5.jpg",
    "/images/39a94999_aboutus-6.jpg",
  ];

  function renderAboutUs(lang) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const ab = tr.about;

    root.innerHTML = `
      <section class="hero hero-sub" style="background-image:url('/images/bc1506c6_0N7A0611.jpg')">
        <div class="hero-content">
          <h1 class="hero-title">${esc(ab.heroTitle)}</h1>
          <p class="hero-subtitle">${esc(ab.heroSub)}</p>
        </div>
      </section>

      <section class="section bg-light">
        <div class="container">
          <div class="dog-showcase-list">
            ${ab.blocks.map((blk, idx) => `
              <div class="split-block ${idx % 2 === 1 ? "reverse" : ""}">
                <div class="split-media">
                  <img src="${esc(ABOUT_IMGS[idx])}" alt="${esc(blk.title)}" loading="lazy" style="cursor:zoom-in;" data-zoom-single="${esc(ABOUT_IMGS[idx])}">
                </div>
                <div class="split-body">
                  <h2 style="color:#b67929;">${esc(blk.title)}</h2>
                  ${blk.paragraphs.map((para) => `<p>${esc(para)}</p>`).join("")}
                </div>
              </div>
            `).join("")}
          </div>
          <div class="section-cta-center" style="display:flex; flex-wrap:wrap; justify-content:center; gap:14px;">
            <a href="/aboutbreed" class="btn btn-navy">${esc(tr.nav.breed)}</a>
            <a href="/puppy" class="btn btn-gold">${esc(tr.common.readTerms)}</a>
            <button type="button" class="btn btn-outline-navy" data-open-quiz="1">${esc(tr.common.fillQuiz)}</button>
          </div>
        </div>
      </section>

      <section class="hero hero-sub" style="min-height:320px; background-image:url('/images/2a57ef98_aboutus-7-1.jpg')">
        <div class="hero-content">
          <h2 class="hero-kicker">${esc(ab.closingTitle)}</h2>
        </div>
      </section>

      ${window.CMV.renderPageSwitcher("/puppy", tr.nav.puppies, "/blog", tr.nav.blog)}
    `;
    bindSingleZoom(root);
  }

  /* ========================================================================
     4. DOG PROFILE (/rouze, /suzi, /benya, /magic)
     ======================================================================== */
  function renderDogProfile(slug) {
    return function (lang, data) {
      const root = document.getElementById("page-root");
      if (!root) return;
      const tr = window.CMV.t();
      const dogs = (data && data.dogs) || [];
      const dog = dogs.find((d) => d.slug === slug) || dogs[0];
      if (!dog) return;

      const idx = dogs.findIndex((d) => d.slug === dog.slug);
      const nextDog = dogs[(idx + 1) % dogs.length];

      const cn = lang === "en" ? dog.call_name_en || dog.call_name_uk : dog.call_name_uk;
      const quote = lang === "en" ? dog.quote_en || dog.quote_uk : dog.quote_uk;
      const bio = lang === "en" ? dog.bio_en || dog.bio_uk : dog.bio_uk;
      const titlesRaw = lang === "en" ? dog.titles_en || dog.titles_uk : dog.titles_uk;
      const titles = titlesRaw ? titlesRaw.split("\n").map((s) => s.trim()).filter(Boolean) : [];
      const pedText = lang === "en" ? dog.pedigree_text_en || dog.pedigree_text_uk : dog.pedigree_text_uk;
      const gallery = dog.gallery || [];

      document.title = `${dog.name} — Caritas Mea Vita`;

      root.innerHTML = `
        <section class="hero hero-sub" style="background-image:url('${esc(dog.cover_image || dog.portrait_image)}')">
          <div class="hero-content">
            <h1 class="hero-title">${esc(dog.name)}</h1>
            <p class="hero-subtitle">SIRE: ${esc(dog.sire)} &nbsp;•&nbsp; DAM: ${esc(dog.dam)}</p>
          </div>
        </section>

        ${quote ? `
        <section class="dog-quote-band">
          <div class="container"><blockquote>${esc(quote)}</blockquote></div>
        </section>` : ""}

        <section class="section bg-slate">
          <div class="container">
            <div class="split-block">
              <div class="split-media">
                <img src="${esc(dog.portrait_image || dog.cover_image)}" alt="${esc(dog.name)}" style="cursor:zoom-in;" data-zoom-single="${esc(dog.portrait_image || dog.cover_image)}">
              </div>
              <div class="split-body">
                <div class="dog-parents" style="color:#00243f;">${esc(tr.common.adultDogs)}</div>
                <h2>${esc(cn)}</h2>
                ${bio.split("\n").filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}
                ${gallery.length ? `<a href="#dog-gallery" class="btn btn-navy">${esc(tr.common.galleryTitle)}</a>` : ""}
              </div>
            </div>
          </div>
        </section>

        ${titles.length ? `
        <section class="section bg-steel">
          <div class="container-narrow">
            <div class="titles-box">
              <h3>${esc(tr.common.titlesHeading)}</h3>
              <ul class="titles-list">
                ${titles.map((t) => `<li>${esc(t)}</li>`).join("")}
              </ul>
            </div>
            ${dog.show_image ? `
              <div style="margin-top:28px; text-align:center;">
                <img src="${esc(dog.show_image)}" alt="${esc(dog.name)}" style="border-radius:10px; margin:0 auto; max-height:520px; cursor:zoom-in;" data-zoom-single="${esc(dog.show_image)}">
              </div>` : ""}
          </div>
        </section>` : ""}

        ${pedText || dog.pedigree_image ? `
        <section class="section bg-light">
          <div class="container-narrow">
            <h2 class="section-heading">${esc(tr.common.pedigreeHeading)}</h2>
            ${pedText ? `<div style="font-size:20px; line-height:1.65; margin:24px 0;">${pedText.split("\n").filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}</div>` : ""}
            ${dog.pedigree_image ? `
              <div style="text-align:center; margin-top:24px;">
                <img src="${esc(dog.pedigree_image)}" alt="${esc(dog.name)} pedigree" style="border-radius:8px; box-shadow:0 8px 26px rgba(0,36,63,0.16); margin:0 auto; cursor:zoom-in;" data-zoom-single="${esc(dog.pedigree_image)}">
              </div>` : ""}
          </div>
        </section>` : ""}

        ${gallery.length ? `
        <section class="section bg-slate" id="dog-gallery">
          <div class="container">
            <h2 class="section-heading">${esc(tr.common.galleryTitle)}</h2>
            <div class="gallery-grid" style="margin-top:32px;">
              ${gallery.map((src, i) => `
                <div class="gallery-thumb" data-gallery-idx="${i}">
                  <img src="${esc(src)}" alt="${esc(dog.name)} photo ${i + 1}" loading="lazy">
                </div>
              `).join("")}
            </div>
          </div>
        </section>` : ""}

        ${window.CMV.renderPageSwitcher(
          nextDog ? `/${nextDog.slug}` : "/aboutbreed",
          nextDog ? nextDog.name : tr.nav.breed,
          "/puppy",
          tr.nav.puppies
        )}
      `;

      root.querySelectorAll("[data-gallery-idx]").forEach((el) => {
        el.addEventListener("click", () => {
          window.CMV.openLightbox(gallery, Number(el.getAttribute("data-gallery-idx")));
        });
      });
      bindSingleZoom(root);
    };
  }

  /* ========================================================================
     5. BLOG / NEWS / PHOTO ALBUMS FEED (/blog, /news, /photo)
     ======================================================================== */
  function renderFeed(defaultCategory) {
    let activeCat = defaultCategory || "blog";
    let searchQuery = "";

    return function (lang, data) {
      const root = document.getElementById("page-root");
      if (!root) return;
      const tr = window.CMV.t();
      const allPosts = (data && data.posts) || [];

      const heroTitle = activeCat === "news"
        ? tr.nav.news
        : activeCat === "photo"
        ? tr.nav.photos
        : tr.nav.blog;

      const heroSub = lang === "en"
        ? "Helpful articles, kennel news, and photo memories of our Miniature Schnauzers"
        : "Про цвергів, їх виховання та повсякдення з ними. Корисні статті. Новини. Фотоальбоми.";

      function draw() {
        const q = searchQuery.trim().toLowerCase();
        const filtered = allPosts.filter((p) => {
          if (activeCat === "photo") {
            if (p.category !== "photo" && p.category !== "litter") return false;
          } else if (activeCat !== "all" && p.category !== activeCat) {
            return false;
          }
          if (!q) return true;
          const hay = `${p.title_uk} ${p.title_en} ${p.excerpt_uk} ${p.excerpt_en} ${p.body_html_uk} ${p.body_html_en}`.toLowerCase();
          return hay.includes(q);
        });

        const grid = document.getElementById("feed-posts-grid");
        if (grid) {
          grid.innerHTML = filtered.length
            ? filtered.map((p) => renderPostCard(p, lang, "btn-navy")).join("")
            : `<p style="grid-column:1/-1; text-align:center; font-size:22px; padding:40px 0;">${esc(tr.common.searchNoResults)}</p>`;
        }
        const cnt = document.getElementById("feed-count");
        if (cnt) cnt.textContent = `${filtered.length}`;
      }

      root.innerHTML = `
        <section class="hero hero-sub" style="background-image:url('/images/5bded040_noroot.png')">
          <div class="hero-content">
            <h1 class="hero-title">${esc(heroTitle)}</h1>
            <p class="hero-subtitle">${esc(heroSub)}</p>
          </div>
        </section>

        <section class="section bg-steel">
          <div class="container">
            <div class="filter-bar">
              <div class="filter-tabs">
                <button type="button" class="filter-tab ${activeCat === "blog" ? "active" : ""}" data-cat="blog">${esc(tr.common.blogCat)} (${allPosts.filter((p) => p.category === "blog").length})</button>
                <button type="button" class="filter-tab ${activeCat === "news" ? "active" : ""}" data-cat="news">${esc(tr.common.newsCat)} (${allPosts.filter((p) => p.category === "news").length})</button>
                <button type="button" class="filter-tab ${activeCat === "photo" ? "active" : ""}" data-cat="photo">${esc(tr.common.photoCat)} (${allPosts.filter((p) => p.category === "photo" || p.category === "litter").length})</button>
                <button type="button" class="filter-tab ${activeCat === "all" ? "active" : ""}" data-cat="all">${esc(tr.common.allCategories)} (${allPosts.length})</button>
              </div>
              <input type="search" id="feed-search" class="search-input" value="${esc(searchQuery)}" placeholder="${esc(tr.common.searchPlaceholder)}">
            </div>

            <div class="posts-grid" id="feed-posts-grid"></div>
          </div>
        </section>

        ${window.CMV.renderPageSwitcher("/aboutus", tr.nav.about, "/puppy", tr.nav.puppies)}
      `;

      root.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCat = btn.getAttribute("data-cat");
          root.querySelectorAll("[data-cat]").forEach((b) => b.classList.toggle("active", b === btn));
          draw();
        });
      });

      const inp = document.getElementById("feed-search");
      inp.addEventListener("input", () => {
        searchQuery = inp.value;
        draw();
      });

      draw();
    };
  }

  /* ========================================================================
     6. SINGLE POST DETAIL (/post, /tpost/:slug, /news/tpost/:slug, /photo/tpost/:slug)
     ======================================================================== */
  function renderPost(lang, data) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const posts = (data && data.posts) || [];

    const params = new URLSearchParams(window.location.search);
    let slug = params.get("slug");
    if (!slug) {
      const parts = window.location.pathname.replace(/\/+$/, "").split("/");
      slug = parts[parts.length - 1];
    }

    const post = posts.find((p) => p.slug === slug) || posts.find((p) => p.orig_path === window.location.pathname);
    if (!post) {
      root.innerHTML = `
        <section class="section bg-light" style="min-height:60vh; text-align:center;">
          <div class="container">
            <h1 class="section-heading">404</h1>
            <p style="font-size:22px;">${esc(tr.common.searchNoResults)}</p>
            <a href="/blog" class="btn btn-navy">${esc(tr.common.goToBlog)}</a>
          </div>
        </section>
      `;
      return;
    }

    const title = postTitle(post, lang);
    const bodyHtml = postBody(post, lang);
    const catLabel = post.category === "news" ? tr.common.newsCat : post.category === "photo" || post.category === "litter" ? tr.common.photoCat : tr.common.blogCat;
    const backHref = post.category === "news" ? "/news" : post.category === "photo" || post.category === "litter" ? "/photo" : "/blog";
    const coverSrc = localizeImg(post.cover_image, lang);
    const gallery = (post.images || []).filter(Boolean).map((s) => localizeImg(s, lang));
    const related = posts.filter((p) => p.category === post.category && p.slug !== post.slug).slice(0, 3);

    document.title = `${title} — Caritas Mea Vita`;

    root.innerHTML = `
      <section class="section bg-slate">
        <div class="container-narrow">
          <div style="margin-bottom:20px;">
            <a href="${esc(backHref)}" class="btn btn-outline-navy" style="padding:8px 20px; font-size:15px;">${esc(tr.common.backToList)}</a>
          </div>
          <article class="article-wrap">
            <div class="article-meta">
              <span class="article-badge">${esc(catLabel)}</span>
              ${post.date ? `<span>📅 ${esc(post.date)}</span>` : ""}
            </div>
            <h1 class="article-title">${esc(title)}</h1>
            ${coverSrc ? `<img src="${esc(coverSrc)}" alt="${esc(title)}" class="article-cover" data-post-img-idx="0">` : ""}
            <div class="article-body">${bodyHtml}</div>

            ${gallery.length > 1 ? `
              <div style="margin-top:36px; padding-top:28px; border-top:1px solid #dbe2ea;">
                <h3 style="margin:0 0 18px; font-size:26px;">${esc(tr.common.galleryTitle)} (${gallery.length})</h3>
                <div class="gallery-grid">
                  ${gallery.map((src, i) => `
                    <div class="gallery-thumb" data-post-img-idx="${i}">
                      <img src="${esc(src)}" alt="${esc(title)} ${i + 1}" loading="lazy">
                    </div>
                  `).join("")}
                </div>
              </div>` : ""}
          </article>
        </div>
      </section>

      ${related.length ? `
      <section class="section bg-steel">
        <div class="container">
          <h2 class="section-heading">${esc(tr.common.moreArticles)}</h2>
          <div class="posts-grid" style="margin-top:32px;">
            ${related.map((p) => renderPostCard(p, lang, "btn-navy")).join("")}
          </div>
        </div>
      </section>` : ""}

      ${window.CMV.renderPageSwitcher(backHref, catLabel, "/puppy", tr.nav.puppies)}
    `;

    root.querySelectorAll("[data-post-img-idx]").forEach((el) => {
      el.addEventListener("click", () => {
        window.CMV.openLightbox(gallery.length ? gallery : [coverSrc], Number(el.getAttribute("data-post-img-idx")));
      });
    });
    root.querySelectorAll(".article-body img").forEach((img) => {
      img.addEventListener("click", () => {
        const src = img.getAttribute("src");
        const idx = gallery.indexOf(src);
        window.CMV.openLightbox(idx >= 0 ? gallery : [src], Math.max(0, idx));
      });
    });
  }

  /* ========================================================================
     7. ABOUT BREED (/aboutbreed)
     ======================================================================== */
  const FCI_STANDARD_PAGES = [
    "/images/2ba8bdcc_183g02-en-1.jpg",
    "/images/90ea83b2_183g02-en-2.jpg",
    "/images/f9d85625_183g02-en-3.jpg",
    "/images/39f8c748_183g02-en-4.jpg",
    "/images/ecdc4d38_183g02-en-5.jpg",
    "/images/9ca505a7_183g02-en-6.jpg",
    "/images/838eb38a_183g02-en-7.jpg",
  ];

  const DOC_SAMPLES = [
    "/images/284c46d4_blank_1.gif",
    "/images/3856fbf2_ped_1.gif",
    "/images/6f3ae76d_ped_2.gif",
  ];

  const FAQ_BOOKLET_PAGES = [
    "/images/3bfbc2e5_52c6d0ea3995ea47bdae.jpg",
    "/images/42d21b48_52c6d0ea3995ea47bdae.jpg",
    "/images/660fea1a_52c6d0ea3995ea47bdae.jpg",
    "/images/f0d1ea07_52c6d0ea3995ea47bdae.jpg",
    "/images/dcbb0a37_52c6d0ea3995ea47bdae.jpg",
    "/images/8884bd0a_52c6d0ea3995ea47bdae.jpg",
    "/images/3c01acc2_52c6d0ea3995ea47bdae.jpg",
    "/images/7318b776_52c6d0ea3995ea47bdae.jpg",
    "/images/30ce4cf5_52c6d0ea3995ea47bdae.jpg",
    "/images/d03a0725_52c6d0ea3995ea47bdae.jpg",
    "/images/e261c951_52c6d0ea3995ea47bdae.jpg",
    "/images/37583934_52c6d0ea3995ea47bdae.jpg",
    "/images/36f7d35d_52c6d0ea3995ea47bdae.jpg",
    "/images/f1dc8831_52c6d0ea3995ea47bdae.jpg",
    "/images/103622c7_52c6d0ea3995ea47bdae.jpg",
    "/images/c2b4c754_52c6d0ea3995ea47bdae.jpg",
  ];

  function renderAboutBreed(lang) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const b = tr.breed;

    root.innerHTML = `
      <section class="hero hero-sub" style="background-image:url('/images/eee9aba3_DSC_2604-Edit-Edit.jpg')">
        <div class="hero-content">
          <h1 class="hero-title">${esc(b.heroTitle)}</h1>
          <p class="hero-subtitle">${esc(b.heroSub)}</p>
        </div>
      </section>

      <!-- 1. History -->
      <section class="section bg-light" id="history">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">1</div></div>
          <div class="split-block">
            <div class="split-media">
              <img src="/images/d65b4cc7_Jocco_1899.jpg" alt="Jocco 1899" data-zoom-single="/images/d65b4cc7_Jocco_1899.jpg" style="cursor:zoom-in;">
            </div>
            <div class="split-body">
              <h2>${esc(b.s1Title)}</h2>
              <p>${esc(b.s1P1)}</p>
              <p>${esc(b.s1P2)}</p>
            </div>
          </div>
          <div style="margin-top:28px; font-size:20px; line-height:1.68;">
            <p>${esc(b.s1P3)}</p>
            <p>${esc(b.s1P4)}</p>
          </div>
        </div>
      </section>

      <!-- 2. Standard -->
      <section class="section bg-steel" id="standard">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">2</div></div>
          <div class="split-block reverse">
            <div class="split-media">
              <img src="/images/76d7f76f_0001.jpg" alt="FCI Standard" id="fci-std-thumb" style="cursor:zoom-in;">
            </div>
            <div class="split-body">
              <h2>${esc(b.s2Title)}</h2>
              <p>${esc(b.s2Text)}</p>
              <button type="button" class="btn btn-gold" id="open-fci-std-btn">${esc(b.s2Btn)}</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Hereditary Diseases -->
      <section class="section bg-slate" id="health">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">3</div></div>
          <div class="split-block" style="margin-bottom:36px;">
            <div class="split-media">
              <img src="/images/aca88ea1_B1-PRA_DNA_Profile_K.jpg" alt="DNA Testing" data-zoom-single="/images/aca88ea1_B1-PRA_DNA_Profile_K.jpg" style="cursor:zoom-in;">
            </div>
            <div class="split-body">
              <h2>${esc(b.s3Title)}</h2>
              <p><strong>${esc(b.s3Lead)}</strong></p>
              <p>${esc(b.s3Text)}</p>
              <ul class="terms-list">
                ${b.pcrList.map((x) => `<li>${esc(x)}</li>`).join("")}
              </ul>
            </div>
          </div>
          <div class="cards-grid-2">
            ${b.diseases.map((d) => `
              <div class="info-card">
                <h3>${esc(d.name)}</h3>
                <div class="dog-parents" style="margin-bottom:10px;">${esc(d.sub)}</div>
                <p>${esc(d.desc)}</p>
              </div>
            `).join("")}
          </div>
        </div>
      </section>

      <!-- 4. FCI, UKU & Sample Documents -->
      <section class="section bg-light" id="docs">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">4</div></div>
          <h2 class="section-heading">${esc(b.s4Title)}</h2>
          <p class="section-subheading">${esc(b.s4Lead)}</p>
          <div class="cards-grid-2" style="margin-bottom:36px;">
            <div class="info-card">
              <img src="/images/b10ed61f_FCI_logosvg.gif" alt="FCI" style="height:72px; object-fit:contain; margin-bottom:14px;">
              <h3>FCI</h3>
              <p>${esc(b.fciText)}</p>
            </div>
            <div class="info-card">
              <img src="/images/dfa9c6d2__1.jpg" alt="UKU / КСУ" style="height:72px; object-fit:contain; margin-bottom:14px;">
              <h3>КСУ / UKU</h3>
              <p>${esc(b.ukuText)}</p>
            </div>
          </div>

          <div class="info-card">
            <h3>${esc(b.docsTitle)}</h3>
            <p>${esc(b.docsText)}</p>
            <div class="gallery-grid" style="margin-top:20px;">
              ${DOC_SAMPLES.map((src, i) => `
                <div class="gallery-thumb doc-thumb" data-doc-idx="${i}">
                  <img src="${esc(src)}" alt="Official sample ${i + 1}" loading="lazy">
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </section>

      <!-- 5. Breeder's FAQ Guide (Interactive UA + EN + Original 16 Scans) -->
      <section class="section bg-steel" id="faq">
        <div class="container">
          <div class="section-badge-wrap"><div class="section-badge">5</div></div>
          <h2 class="section-heading">${esc(b.s5Title)}</h2>
          <p class="section-subheading">${esc(b.s5Text)}</p>
          <div class="faq-guide-bar">
            <button type="button" class="filter-tab active" data-faq-mode="text">${lang === "en" ? "📖 Read Full Guide (EN)" : "📖 Читати пам'ятку (UA)"}</button>
            <button type="button" class="filter-tab" data-faq-mode="scans">${lang === "en" ? "🖼️ Original Scans (16 pages, UA)" : "🖼️ Оригінальні скани (16 стор.)"}</button>
          </div>
          <div id="faq-text-view"></div>
          <div id="faq-scans-view" style="display:none;">
            <div class="gallery-grid">
              ${FAQ_BOOKLET_PAGES.map((src, i) => `
                <div class="gallery-thumb doc-thumb" data-faq-idx="${i}">
                  <img src="${esc(src)}" alt="FAQ Page ${i + 1}" loading="lazy">
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </section>

      ${window.CMV.renderPageSwitcher("/rouze", "Dreamkiss Keep Love", "/", tr.nav.puppies)}
    `;

    // Render interactive FAQ guide chapters
    const faqTextEl = document.getElementById("faq-text-view");
    const faqScansEl = document.getElementById("faq-scans-view");
    if (faqTextEl && window.CMV_FAQ_GUIDE) {
      const g = window.CMV_FAQ_GUIDE;
      const introArr = lang === "en" ? g.intro.en : g.intro.uk;
      let activeChapter = 1;

      function drawGuide() {
        const ch = g.chapters.find((c) => c.num === activeChapter) || g.chapters[0];
        faqTextEl.innerHTML = `
          <div class="faq-book-card">
            <div class="faq-intro-box">
              ${introArr.map((p) => `<p>${esc(p)}</p>`).join("")}
            </div>
            <div class="faq-chapter-tabs">
              ${g.chapters.map((c) => `
                <button type="button" class="faq-ch-btn ${c.num === activeChapter ? "active" : ""}" data-ch="${c.num}">
                  ${esc(lang === "en" ? c.title_en : c.title_uk)}
                </button>
              `).join("")}
            </div>
            <div class="faq-qa-list">
              ${ch.items.map((it) => `
                <details class="faq-item" open>
                  <summary>${esc(lang === "en" ? it.q_en : it.q_uk)}</summary>
                  <div class="faq-answer">${esc(lang === "en" ? it.a_en : it.a_uk).replace(/\n/g, "<br>")}</div>
                </details>
              `).join("")}
            </div>
          </div>
        `;
        faqTextEl.querySelectorAll("[data-ch]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeChapter = Number(btn.getAttribute("data-ch"));
            drawGuide();
          });
        });
      }
      drawGuide();
    }

    root.querySelectorAll("[data-faq-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-faq-mode");
        root.querySelectorAll("[data-faq-mode]").forEach((x) => x.classList.toggle("active", x === btn));
        if (faqTextEl) faqTextEl.style.display = mode === "text" ? "block" : "none";
        if (faqScansEl) faqScansEl.style.display = mode === "scans" ? "block" : "none";
      });
    });

    document.getElementById("open-fci-std-btn").addEventListener("click", () => window.CMV.openLightbox(FCI_STANDARD_PAGES, 0));
    document.getElementById("fci-std-thumb").addEventListener("click", () => window.CMV.openLightbox(FCI_STANDARD_PAGES, 0));
    root.querySelectorAll("[data-doc-idx]").forEach((el) => {
      el.addEventListener("click", () => window.CMV.openLightbox(DOC_SAMPLES, Number(el.getAttribute("data-doc-idx"))));
    });
    root.querySelectorAll("[data-faq-idx]").forEach((el) => {
      el.addEventListener("click", () => window.CMV.openLightbox(FAQ_BOOKLET_PAGES, Number(el.getAttribute("data-faq-idx"))));
    });
    bindSingleZoom(root);
  }

  /* ========================================================================
     8. CONTACTS (/contacts)
     ======================================================================== */
  function renderContacts(lang) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const ct = tr.contacts;
    const c = window.CMV.getContacts();
    const addr = lang === "en" ? c.address_en : c.address_uk;

    root.innerHTML = `
      <section class="hero hero-sub" style="min-height:320px; background-image:url('/images/2eac1a4a_0N7A0326-Edit-Edit-E.jpg')">
        <div class="hero-content">
          <h1 class="hero-title">${esc(ct.heroTitle)}</h1>
          <p class="hero-subtitle">${esc(ct.heroSub)}</p>
        </div>
      </section>

      <section class="section bg-light">
        <div class="container-narrow">
          <div class="info-card" style="text-align:center; padding:40px 32px;">
            <img src="/images/0ad638b6_-01.gif" alt="Caritas Mea Vita" style="width:88px; height:88px; border-radius:50%; margin:0 auto 16px; background:#00243f; border:3px solid #b67929;">
            <h2 style="margin:0 0 18px; font-size:32px;">${esc(ct.addressTitle)}</h2>
            <p style="font-size:22px; margin:8px 0;"><strong>${esc(ct.addressLabel)}</strong> ${esc(addr)}</p>
            <p style="font-size:22px; margin:8px 0;"><strong>${esc(ct.phoneLabel)}</strong> <a href="tel:${esc(c.phone)}" style="color:#b67929; font-weight:700;">${esc(c.phone_display)}</a></p>
            <p style="font-size:22px; margin:8px 0 28px;"><strong>${esc(ct.emailLabel)}</strong> <a href="mailto:${esc(c.email)}" style="color:#b67929; font-weight:700;">${esc(c.email)}</a></p>
            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:14px;">
              <button type="button" class="btn btn-navy btn-sheen" data-open-quiz="1">${esc(tr.common.fillQuiz)}</button>
              <a href="/puppy" class="btn btn-outline-navy">${esc(tr.common.readTerms)}</a>
            </div>
          </div>
        </div>
      </section>

      <section class="bg-navy">
        <div class="container" style="padding:36px 24px 18px;">
          <h2 class="section-heading" style="font-size:30px;">${esc(ct.messengersTitle)}</h2>
        </div>
        ${renderMessengerBar()}
      </section>

      ${window.CMV.renderPageSwitcher("/", tr.home.heroTitle, "/puppy", tr.nav.puppies)}
    `;
  }

  /* ========================================================================
     9. SITEMAP & FULL-SITE SEARCH (/sitemap)
     ======================================================================== */
  function renderSitemap(lang, data) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const tr = window.CMV.t();
    const sm = tr.sitemap;
    const dogs = (data && data.dogs) || [];
    const posts = (data && data.posts) || [];

    const mainLinks = [
      { href: "/", title: tr.home.heroTitle, desc: tr.siteTitle },
      { href: "/puppy", title: tr.nav.puppies, desc: tr.puppy.heroSub },
      { href: "/aboutus", title: tr.nav.about, desc: tr.about.heroSub },
      { href: "/blog", title: tr.nav.blog, desc: `${posts.filter((p) => p.category === "blog").length} ${lang === "en" ? "articles" : "статей"}` },
      { href: "/news", title: tr.nav.news, desc: `${posts.filter((p) => p.category === "news").length} ${lang === "en" ? "news items" : "новин"}` },
      { href: "/photo", title: tr.nav.photos, desc: `${posts.filter((p) => p.category === "photo" || p.category === "litter").length} ${lang === "en" ? "photo albums" : "фотоальбомів"}` },
      { href: "/aboutbreed", title: tr.nav.breed, desc: tr.breed.heroSub },
      { href: "/contacts", title: tr.nav.contacts, desc: tr.contacts.addressValue },
      ...dogs.map((d) => ({
        href: `/${d.slug}`,
        title: d.name,
        desc: lang === "en" ? `${d.call_name_en || d.call_name_uk} — Dog Profile` : `Особиста сторінка — ${d.call_name_uk}`,
      })),
    ];

    root.innerHTML = `
      <section class="hero hero-sub" style="min-height:280px; background-image:url('/images/2eac1a4a_0N7A0326-Edit-Edit-E.jpg')">
        <div class="hero-content">
          <h1 class="hero-title">${esc(sm.heroTitle)}</h1>
          <p class="hero-subtitle">${esc(sm.heroSub)}</p>
        </div>
      </section>

      <section class="section bg-light">
        <div class="container">
          <div class="info-card" style="margin-bottom:36px;">
            <h2 style="margin:0 0 14px;">${esc(sm.searchTitle)}</h2>
            <input type="search" id="global-search" class="search-input" style="width:100%; border-color:#00243f;" placeholder="${esc(tr.common.searchPlaceholder)}">
            <div id="global-search-results" style="margin-top:20px;"></div>
          </div>

          <h2 class="section-heading" style="text-align:left; font-size:32px; margin-bottom:20px;">${esc(sm.pagesTitle)}</h2>
          <div class="sitemap-grid">
            ${mainLinks.map((m) => `
              <a href="${esc(m.href)}" class="sitemap-card">
                <h3>${esc(m.title)}</h3>
                <p>${esc(m.desc)}</p>
              </a>
            `).join("")}
          </div>
        </div>
      </section>
    `;

    const input = document.getElementById("global-search");
    const resEl = document.getElementById("global-search-results");
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        resEl.innerHTML = "";
        return;
      }
      const matches = [];
      for (const m of mainLinks) {
        if (`${m.title} ${m.desc}`.toLowerCase().includes(q)) {
          matches.push({ href: m.href, title: m.title, snippet: m.desc });
        }
      }
      for (const p of posts) {
        const hay = `${p.title_uk} ${p.title_en} ${p.excerpt_uk} ${p.excerpt_en} ${p.body_html_uk} ${p.body_html_en}`.toLowerCase();
        if (hay.includes(q)) {
          matches.push({ href: postUrl(p), title: postTitle(p, lang), snippet: postExcerpt(p, lang) });
        }
      }
      if (!matches.length) {
        resEl.innerHTML = `<p style="font-size:19px;">${esc(tr.common.searchNoResults)}</p>`;
        return;
      }
      resEl.innerHTML = `
        <p style="font-weight:700; margin-bottom:14px;">${esc(sm.resultsFound)} ${matches.length}</p>
        <div class="sitemap-grid">
          ${matches.slice(0, 24).map((m) => `
            <a href="${esc(m.href)}" class="sitemap-card">
              <h3>${esc(m.title)}</h3>
              <p>${esc(m.snippet || "")}</p>
            </a>
          `).join("")}
        </div>
      `;
    });
  }

  function bindSingleZoom(container) {
    container.querySelectorAll("[data-zoom-single]").forEach((img) => {
      img.addEventListener("click", () => {
        window.CMV.openLightbox([img.getAttribute("data-zoom-single")], 0);
      });
    });
  }

  return {
    renderHome,
    renderPuppy,
    renderAboutUs,
    renderDogProfile,
    renderFeed,
    renderPost,
    renderAboutBreed,
    renderContacts,
    renderSitemap,
  };
})();
