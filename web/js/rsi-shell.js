/* RSI Unified Harbor Ink Shell — Light/Dark/System theme engine, Ctrl+K search, Harbor Ink mobile drawer, bottom tab bar & swipe sheet */
(() => {
  const doc = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const mobileMq = matchMedia('(max-width: 860px)');
  const desktopDrawerMq = matchMedia('(min-width: 1024px)');
  const prefix = '/';
  const pathname = location.pathname || '/';
  const isHome = pathname === '/' || pathname === '/index.html';
  const isMapPage =
    pathname === '/map' ||
    pathname.startsWith('/map/') ||
    pathname === '/embed' ||
    pathname.startsWith('/embed/') ||
    Boolean(document.body?.classList.contains('deck')) ||
    Boolean(document.body?.classList.contains('embed'));

  // Auto-load lightweight global mobile UX orchestrator (idempotent, CSP-safe 'self')
  function loadMobileUx() {
    const src = prefix + 'web/js/rsi-mobile-ux.js';
    if (
      window.__rsiMobileUxLoaded ||
      document.querySelector('script[data-rsi-mobile-ux],script[src*="/web/js/rsi-mobile-ux.js"]')
    ) {
      return;
    }
    window.__rsiMobileUxLoaded = true;
    const s = document.createElement('script');
    s.src = src;
    s.defer = true;
    s.async = true;
    s.dataset.rsiMobileUx = '1';
    (document.head || document.documentElement).appendChild(s);
  }
  loadMobileUx();

  for (const a of document.querySelectorAll('.rsi-nav a,#rsi-drawer a')) {
    if (a.pathname === '/' ? ['/', '/index.html'].includes(pathname) : pathname.startsWith(a.pathname)) {
      a.setAttribute('aria-current', 'page');
    }
  }
  if (self !== top && document.body?.matches('[data-workspace],.embed')) {
    const headerEl = document.querySelector('.rsi-header');
    if (headerEl) headerEl.hidden = true;
  }

  const ORDER = ['light', 'dark', 'system'];
  const ICONS = {
    light: '<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
    dark: '<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><path d="M20 15.5A9 9 0 0 1 8.5 4a9 9 0 1 0 11.5 11.5Z"/></svg>',
    system: '<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>',
  };

  function defaultPref() {
    return pathname.startsWith('/map/') || pathname.startsWith('/embed') ? 'dark' : 'light';
  }
  function resolveTheme(pref) {
    return pref === 'system' ? (mq.matches ? 'dark' : 'light') : pref;
  }
  function applyTheme(pref, persist) {
    const resolved = resolveTheme(pref);
    doc.dataset.themePref = pref;
    doc.dataset.theme = resolved;
    if (persist) {
      try { localStorage.setItem('rsi-theme', pref); } catch {}
    }
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.head) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0B0F14' : '#FBF9F6');
    const btn = document.getElementById('rsi-theme-btn');
    if (btn) {
      const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
      btn.innerHTML = ICONS[pref] + `<span class="rsi-theme-label">${pref}</span>`;
      btn.setAttribute('aria-label', `Theme: ${pref}. Click to switch to ${next}`);
      btn.title = `Theme: ${pref} (Shift+T for ${next})`;
    }
    dispatchEvent(new CustomEvent('rsi:themechange', { detail: { theme: resolved, pref } }));
  }

  const initPref = (() => {
    try {
      const v = localStorage.getItem('rsi-theme');
      if (ORDER.includes(v)) return v;
    } catch {}
    return doc.dataset.themePref || defaultPref();
  })();
  applyTheme(initPref, false);

  mq.addEventListener?.('change', () => {
    if ((doc.dataset.themePref || 'system') === 'system') applyTheme('system', false);
  });
  addEventListener('storage', (e) => {
    if (e.key === 'rsi-theme' && ORDER.includes(e.newValue)) applyTheme(e.newValue, false);
  });

  // Theme button
  const themeBtn = document.getElementById('rsi-theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const cur = ORDER.includes(doc.dataset.themePref) ? doc.dataset.themePref : 'light';
      const next = ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length];
      applyTheme(next, true);
    });
  }
  addEventListener('keydown', (e) => {
    const a = e.composedPath()[0];
    if (e.shiftKey && e.key === 'T' && !e.repeat && !a?.isContentEditable && !a?.matches?.('input,textarea,select')) {
      e.preventDefault();
      themeBtn?.click();
    }
  }, true);

  // Institutional line icons for drawer cards & mobile bottom tab bar
  const NAV_ICONS = {
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
    map: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 0 1 0 18"/><path d="M12 3a13 13 0 0 0 0 18"/></svg>',
    maritime: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2"/><path d="M12 7v14"/><path d="M5 13H2a10 10 0 0 0 20 0h-3"/><path d="M8 10h8"/></svg>',
    actors: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M10.8 7.2 6.3 15.8"/><path d="M13.2 7.2 17.7 15.8"/><path d="M7.5 18h9"/></svg>',
    reports: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 16h6"/></svg>',
    charter: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 7v5c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V7l-8-4Z"/><path d="m9 12 2 2 4-4"/></svg>',
    methodology: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6"/><path d="M10 3v5.5L5.2 18a2 2 0 0 0 1.8 2.9h10a2 2 0 0 0 1.8-2.9L14 8.5V3"/><path d="M7.5 14h9"/></svg>',
    press: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h13v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z"/><path d="M17 9h3v9a3 3 0 0 1-3 3"/><path d="M8 9h5M8 13h5M8 17h3"/></svg>',
    menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  };

  const DRAWER_META = {
    '/': { key: 'home', sub: 'Overview & Flagship Briefs' },
    '/map/': { key: 'map', sub: 'Live 3D OSINT Globe' },
    '/maritime/': { key: 'maritime', sub: '14 Chokepoints & 208 Ports' },
    '/actors/': { key: 'actors', sub: '1,447+ Tracked Entities' },
    '/reports/': { key: 'reports', sub: 'Flagship PDF Dossiers' },
    '/charter/': { key: 'charter', sub: 'Founding Mandate' },
    '/methodology/': { key: 'methodology', sub: 'Berkeley Protocol' },
    '/press/': { key: 'press', sub: 'Media & Fact Sheet' },
  };

  // Harbor Ink Mobile Navigation Drawer (runtime upgrade across all 182 pages)
  const menuBtn = document.getElementById('rsi-menu-btn');
  const drawer = document.getElementById('rsi-drawer');
  let backdrop = document.getElementById('rsi-drawer-backdrop');
  let tabbarMenuBtn = null;
  let lastDrawerTrigger = null;

  function setDrawerAriaExpanded(isOpen) {
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(isOpen));
    if (tabbarMenuBtn) {
      tabbarMenuBtn.setAttribute('aria-expanded', String(isOpen));
      tabbarMenuBtn.classList.toggle('is-open', isOpen);
    }
  }

  function closeDrawer(restoreFocus = false) {
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.hidden = true;
    if (backdrop) {
      backdrop.classList.remove('open');
      backdrop.hidden = true;
    }
    doc.classList.remove('rsi-drawer-open');
    document.body?.classList.remove('rsi-drawer-open');
    setDrawerAriaExpanded(false);
    if (restoreFocus && lastDrawerTrigger && typeof lastDrawerTrigger.focus === 'function') {
      try { lastDrawerTrigger.focus({ preventScroll: true }); } catch {}
    }
  }

  function openDrawer(triggerEl) {
    if (!drawer) return;
    lastDrawerTrigger = triggerEl || menuBtn || null;
    drawer.hidden = false;
    drawer.classList.add('open');
    if (backdrop) {
      backdrop.hidden = false;
      backdrop.classList.add('open');
    }
    doc.classList.add('rsi-drawer-open');
    document.body?.classList.add('rsi-drawer-open');
    setDrawerAriaExpanded(true);
    const closeEl = document.getElementById('rsi-drawer-close');
    if (closeEl) {
      try { closeEl.focus({ preventScroll: true }); } catch {}
    }
  }

  function toggleDrawer(triggerEl) {
    if (!drawer) return;
    if (drawer.classList.contains('open') && !drawer.hidden) {
      closeDrawer(true);
    } else {
      openDrawer(triggerEl);
    }
  }

  if (drawer) {
    drawer.classList.add('rsi-drawer-enhanced');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Site navigation');

    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'rsi-drawer-backdrop';
      backdrop.className = 'rsi-drawer-backdrop';
      backdrop.hidden = true;
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(backdrop);
    }

    if (!drawer.querySelector('.rsi-drawer-head')) {
      const head = document.createElement('div');
      head.className = 'rsi-drawer-head';
      head.innerHTML =
        '<div class="rsi-drawer-top">' +
          '<div class="rsi-drawer-brand">' +
            '<span class="rsi-drawer-eyebrow">Red Sea Intelligence</span>' +
            '<span class="rsi-drawer-title">Platform Directory</span>' +
          '</div>' +
          '<button type="button" class="rsi-drawer-close" id="rsi-drawer-close" aria-label="Close navigation menu">' + NAV_ICONS.close + '</button>' +
        '</div>';
      drawer.prepend(head);
    }

    const drawerNav = drawer.querySelector('nav[aria-label="Mobile primary"]') || drawer.querySelector('nav');
    if (drawerNav) {
      for (const a of drawerNav.querySelectorAll('a[href]')) {
        if (a.dataset.rsiEnhanced === '1') continue;
        const label = a.textContent.trim();
        const hrefPath = a.getAttribute('href') || '/';
        const meta = DRAWER_META[hrefPath] || DRAWER_META[a.pathname] || null;
        a.dataset.rsiEnhanced = '1';
        a.classList.add('rsi-drawer-card');
        const iconHtml = meta && NAV_ICONS[meta.key] ? NAV_ICONS[meta.key] : NAV_ICONS.home;
        const subText = meta ? meta.sub : '';
        a.textContent = '';

        const iconWrap = document.createElement('span');
        iconWrap.className = 'rsi-drawer-icon';
        iconWrap.setAttribute('aria-hidden', 'true');
        iconWrap.innerHTML = iconHtml;

        const textWrap = document.createElement('span');
        textWrap.className = 'rsi-drawer-card-text';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'rsi-drawer-card-title';
        titleSpan.textContent = label;
        textWrap.appendChild(titleSpan);

        if (subText) {
          const subSpan = document.createElement('span');
          subSpan.className = 'rsi-drawer-card-sub';
          subSpan.textContent = subText;
          textWrap.appendChild(subSpan);
        }

        const arrowSpan = document.createElement('span');
        arrowSpan.className = 'rsi-drawer-card-arrow';
        arrowSpan.setAttribute('aria-hidden', 'true');
        arrowSpan.textContent = '›';

        a.append(iconWrap, textWrap, arrowSpan);
      }
    }

    if (!drawer.querySelector('.rsi-drawer-foot')) {
      const foot = document.createElement('div');
      foot.className = 'rsi-drawer-foot';
      foot.innerHTML =
        '<div class="rsi-drawer-sec-links">' +
          '<a href="/events/">Events</a>' +
          '<a href="/districts/">Districts</a>' +
          '<a href="/verify/">Verify</a>' +
          '<a href="/exhibits/">Exhibits</a>' +
        '</div>' +
        '<div class="rsi-drawer-meta">Washington, D.C. · @redseaintel</div>';
      drawer.appendChild(foot);
      for (const fa of foot.querySelectorAll('a[href]')) {
        if (pathname.startsWith(fa.pathname)) fa.setAttribute('aria-current', 'page');
      }
    }

    const drawerCloseBtn = document.getElementById('rsi-drawer-close');
    drawerCloseBtn?.addEventListener('click', () => closeDrawer(true));
    backdrop.addEventListener('click', () => closeDrawer(true));
    drawer.addEventListener('click', (e) => {
      if (e.target.closest('a[href]')) closeDrawer(false);
    });
    if (menuBtn) {
      menuBtn.addEventListener('click', () => toggleDrawer(menuBtn));
    }
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open') && !drawer.hidden) {
        e.preventDefault();
        closeDrawer(true);
      }
    });
    desktopDrawerMq.addEventListener?.('change', (e) => {
      if (e.matches && drawer.classList.contains('open')) closeDrawer(false);
    });
  }

  function syncMobileReveal() {
    const cssReady = Boolean(document.getElementById('rsi-mobile-ux-css'));
    const showMobile = cssReady && mobileMq.matches;
    for (const el of document.querySelectorAll('[data-rsi-reveal="mobile"]')) {
      el.hidden = !showMobile;
    }
  }

  // Mobile Bottom Navigation Bar (<= 860px, non-map & non-embedded pages ONLY)
  const isEmbedded = self !== top || Boolean(document.body?.matches('[data-workspace],.embed'));
  if (!isMapPage && !isEmbedded && document.body && !document.getElementById('rsi-mobile-tabbar')) {
    document.body.classList.add('rsi-has-tabbar');
    const bar = document.createElement('nav');
    bar.id = 'rsi-mobile-tabbar';
    bar.className = 'rsi-mobile-tabbar';
    bar.setAttribute('aria-label', 'Mobile navigation');
    bar.dataset.rsiReveal = 'mobile';
    bar.hidden = !(Boolean(document.getElementById('rsi-mobile-ux-css')) && mobileMq.matches);

    const tabs = [
      { type: 'link', key: 'home', label: 'Home', href: '/', active: isHome },
      { type: 'link', key: 'map', label: 'Map', href: '/map/', active: false },
      { type: 'link', key: 'maritime', label: 'Maritime', href: '/maritime/', active: pathname.startsWith('/maritime') },
      { type: 'link', key: 'actors', label: 'Actors', href: '/actors/', active: pathname.startsWith('/actors') },
      { type: 'button', key: 'menu', label: 'Menu' },
    ];
    const isSecondarySection =
      !isHome && !pathname.startsWith('/maritime') && !pathname.startsWith('/actors') && !isMapPage;

    for (const item of tabs) {
      if (item.type === 'link') {
        const a = document.createElement('a');
        a.href = item.href;
        a.dataset.tab = item.key;
        if (item.active) a.setAttribute('aria-current', 'page');
        a.innerHTML =
          '<span class="rsi-tabbar-icon" aria-hidden="true">' + NAV_ICONS[item.key] + '</span>' +
          '<span class="rsi-tabbar-label">' + item.label + '</span>';
        bar.appendChild(a);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'rsi-tabbar-menu';
        btn.dataset.tab = 'menu';
        btn.setAttribute('aria-controls', 'rsi-drawer');
        btn.setAttribute('aria-expanded', 'false');
        if (isSecondarySection) btn.dataset.sectionActive = 'true';
        btn.innerHTML =
          '<span class="rsi-tabbar-icon" aria-hidden="true">' + NAV_ICONS.menu + '</span>' +
          '<span class="rsi-tabbar-label">' + item.label + '</span>';
        btn.addEventListener('click', () => toggleDrawer(btn));
        tabbarMenuBtn = btn;
        bar.appendChild(btn);
      }
    }
    document.body.appendChild(bar);
  }

  // Homepage (/) mobile 4-pill quick-navigation strip right below hero CTAs
  if (isHome && !document.getElementById('rsi-home-pills')) {
    const launch = document.querySelector('main .intro .launch');
    if (launch) {
      const strip = document.createElement('nav');
      strip.id = 'rsi-home-pills';
      strip.className = 'rsi-home-pills';
      strip.setAttribute('aria-label', 'Quick sections');
      strip.dataset.rsiReveal = 'mobile';
      strip.hidden = !(Boolean(document.getElementById('rsi-mobile-ux-css')) && mobileMq.matches);

      const pills = [
        { label: 'Live Map', href: '/map/', primary: true },
        { label: 'Maritime', href: '/maritime/' },
        { label: 'Actors', href: '/actors/' },
        { label: 'Reports', href: '/reports/' },
      ];
      for (const p of pills) {
        const a = document.createElement('a');
        a.href = p.href;
        if (p.primary) a.className = 'rsi-pill-primary';
        a.textContent = p.label;
        strip.appendChild(a);
      }
      launch.insertAdjacentElement('afterend', strip);
    }
  }

  mobileMq.addEventListener?.('change', syncMobileReveal);
  window.rsiShell = { openDrawer, closeDrawer, toggleDrawer, isMapPage, syncMobileReveal };

  // Global search (Ctrl+K / Cmd+K)
  let indexCache = null;
  const searchBtn = document.getElementById('rsi-search-btn');
  const dlg = document.getElementById('rsi-search-dialog');
  const input = document.getElementById('rsi-search-input');
  const results = document.getElementById('rsi-search-results');
  const closeBtn = document.getElementById('rsi-search-close');

  const FALLBACK_PAGES = [
    { t: 'Command Deck', k: 'interactive map theaters corridors 45 countries 148 afro-eurasia', u: 'map/' },
    { t: 'Maritime Monitor', k: '14 chokepoints 208 ports 9 ports suez jeddah port sudan massawa assab djibouti aden berbera mogadishu', u: 'maritime/' },
    { t: 'Actor Directory', k: '1447 entities state militaries constellation', u: 'actors/' },
    { t: 'Event Ledger', k: 'verified events berkeley protocol', u: 'events/' },
    { t: 'Districts & Regions', k: 'woredas admin-3 admin-1 admin-2 subnational eth sdn som yem', u: 'districts/' },
    { t: 'Forensic Exhibits', k: 'satellite imagery suez verification debunks', u: 'exhibits/' },
    { t: 'Reports & Monographs', k: 'wp-2026-01 wp-2026-02 wp-2026-03 wp-2026-04 wp-2026-05 dossiers', u: 'reports/' },
    { t: 'Publications Index', k: 'all reports dossiers monographs charter references', u: 'publications/' },
    { t: 'Founding Charter', k: 'governance editorial policy one-somalia', u: 'charter/' },
    { t: 'Methodology & Corrections Log', k: 'berkeley protocol codebook corrections source registry', u: 'methodology/' },
    { t: 'Press & Media Kit', k: 'fact sheet pdf embed citations @redseaintel', u: 'press/' },
  ];

  async function loadSearchIndex() {
    if (indexCache) return indexCache;
    try {
      const r = await fetch(prefix + 'snapshots/search-index.json');
      if (r.ok) {
        const d = await r.json();
        const rows = Array.isArray(d) ? d : (d.items || d.entries || d.records || []);
        const mapped = rows.map((x) => ({
          t: x.title || x.name || x.label || x.id || '',
          k: [x.type, x.iso, x.country, x.code, x.id, x.subtitle, x.summary].filter(Boolean).join(' '),
          u: (x.url || x.href || '').replace(/^\//, ''),
        })).filter((x) => x.t && x.u);
        indexCache = [...FALLBACK_PAGES, ...mapped];
        return indexCache;
      }
    } catch {}
    indexCache = FALLBACK_PAGES;
    return indexCache;
  }

  function renderResults(q) {
    if (!results) return;
    const term = (q || '').trim().toLowerCase();
    const list = (indexCache || FALLBACK_PAGES).filter((x) =>
      !term || x.t.toLowerCase().includes(term) || x.k.toLowerCase().includes(term)
    ).slice(0, 24);
    results.innerHTML = '';
    if (!list.length) {
      const p = document.createElement('p');
      p.textContent = 'No matching records found.';
      results.append(p);
      return;
    }
    for (const x of list) {
      const a = document.createElement('a');
      a.href = prefix + x.u;
      a.textContent = x.t;
      if (x.k) {
        const s = document.createElement('small');
        s.textContent = x.k.slice(0, 90);
        a.append(s);
      }
      results.append(a);
    }
  }

  async function openSearch() {
    if (drawer?.classList.contains('open')) closeDrawer(false);
    const deckFind = document.getElementById('find');
    if (deckFind && document.body.classList.contains('deck')) {
      deckFind.click();
      return;
    }
    if (!dlg) return;
    if (!dlg.open) dlg.showModal();
    input?.focus();
    await loadSearchIndex();
    renderResults(input?.value || '');
  }

  searchBtn?.addEventListener('click', openSearch);
  closeBtn?.addEventListener('click', () => dlg?.close());
  dlg?.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  input?.addEventListener('input', () => renderResults(input.value));
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  // Fallback mobile swipe for Command Deck ONLY when rsi-mobile-map.js is not managing the sheet
  const aside = document.querySelector('body.deck aside#inspector');
  if (aside) {
    let startY = null;
    const states = ['sheet-collapsed', '', 'sheet-expanded'];
    const handle = aside.querySelector('.row') || aside;
    handle.addEventListener('touchstart', (e) => {
      if (window.innerWidth >= 1024 || document.getElementById('rsi-sheet-handle')) return;
      startY = e.touches[0].clientY;
    }, { passive: true });
    handle.addEventListener('touchend', (e) => {
      if (startY === null || window.innerWidth >= 1024 || document.getElementById('rsi-sheet-handle')) return;
      const dy = e.changedTouches[0].clientY - startY;
      startY = null;
      if (Math.abs(dy) < 30) return;
      const cur = aside.classList.contains('sheet-collapsed') ? 0 : (aside.classList.contains('sheet-expanded') ? 2 : 1);
      const next = Math.max(0, Math.min(2, cur + (dy < 0 ? 1 : -1)));
      aside.classList.remove('sheet-collapsed', 'sheet-expanded');
      if (states[next]) aside.classList.add(states[next]);
    }, { passive: true });
  }
})();
