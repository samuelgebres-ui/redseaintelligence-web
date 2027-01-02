/* RSI Mobile UX Orchestrator — Global Harbor Ink mobile polish CSS + route-conditional mobile module loader */
(() => {
  if (window.__rsiMobileUxInit) return;
  window.__rsiMobileUxInit = true;

  const doc = document.documentElement;
  const mobileMq = matchMedia('(max-width: 860px)');
  const pathname = location.pathname || '/';
  const isMap =
    pathname === '/map' ||
    pathname.startsWith('/map/') ||
    pathname === '/embed' ||
    pathname.startsWith('/embed/') ||
    Boolean(document.body?.classList.contains('deck')) ||
    Boolean(document.body?.classList.contains('embed'));

  // 100dvh dynamic viewport helper (handles TikTok / iOS / Android in-app WebView dynamic chrome)
  function syncViewportHeight() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if (h && h > 100) {
      doc.style.setProperty('--rsi-vh', `${Math.round(h)}px`);
    }
  }
  syncViewportHeight();
  window.addEventListener('resize', syncViewportHeight, { passive: true });
  window.addEventListener('orientationchange', syncViewportHeight, { passive: true });
  window.visualViewport?.addEventListener('resize', syncViewportHeight, { passive: true });

  // Ensure viewport-fit=cover across all 182 pages so env(safe-area-inset-*) works in TikTok/iOS WebView
  try {
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp && document.head) {
      vp = document.createElement('meta');
      vp.name = 'viewport';
      vp.content = 'width=device-width,initial-scale=1,viewport-fit=cover';
      document.head.appendChild(vp);
    } else if (vp && !/viewport-fit/i.test(vp.content || '')) {
      vp.content = (vp.content || 'width=device-width,initial-scale=1') + ',viewport-fit=cover';
    }
  } catch {}

  // Inject core global Harbor Ink mobile polish CSS (Light & Dark themes)
  if (!document.getElementById('rsi-mobile-ux-css')) {
    const style = document.createElement('style');
    style.id = 'rsi-mobile-ux-css';
    style.textContent = `
:root{--rsi-dvh:100vh;--rsi-tabbar-h:64px}
@supports (height:100dvh){:root{--rsi-dvh:100dvh}}
.rsi-full-dvh{min-height:var(--rsi-vh,var(--rsi-dvh));height:var(--rsi-vh,var(--rsi-dvh))}
html{max-width:100%;overflow-x:clip;-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{max-width:100%;overflow-x:clip}
a,button,summary,select,input,textarea,label,[role="button"]{touch-action:manipulation}
html.rsi-drawer-open,body.rsi-drawer-open{overflow:hidden!important;overscroll-behavior:none}
#rsi-drawer.rsi-drawer-enhanced :focus-visible,#rsi-mobile-tabbar :focus-visible,#rsi-home-pills :focus-visible{outline:2.5px solid var(--focus);outline-offset:2px}

/* Harbor Ink Mobile Navigation Drawer & Backdrop (Light + Dark) */
#rsi-drawer-backdrop{position:fixed;inset:0;z-index:190;background:rgba(11,15,20,.54);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);touch-action:none}
[data-theme="dark"] #rsi-drawer-backdrop{background:rgba(4,7,11,.72)}
#rsi-drawer-backdrop.open{animation:rsiFadeIn 180ms ease-out}

#rsi-drawer.rsi-drawer-enhanced.open{position:fixed;top:0;right:0;bottom:0;left:auto;max-height:none;z-index:200;width:min(370px,88vw);max-width:100vw;height:var(--rsi-vh,var(--rsi-dvh));display:flex;flex-direction:column;background:var(--s);color:var(--ink);border-left:1px solid var(--rule);border-bottom:0;padding:0;box-shadow:-12px 0 36px rgba(11,15,20,.22);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;animation:rsiDrawerIn 200ms cubic-bezier(.22,1,.36,1)}
[data-theme="dark"] #rsi-drawer.rsi-drawer-enhanced.open{box-shadow:-16px 0 44px rgba(0,0,0,.65)}

#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-head{flex:none;padding:calc(14px + env(safe-area-inset-top,0px)) 16px 14px;border-top:3px solid var(--ox);border-bottom:1px solid var(--rule);background:var(--leaf)}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-brand{display:flex;flex-direction:column;gap:2px;min-width:0}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-eyebrow{font:600 10.5px/1.2 var(--fm);letter-spacing:.1em;text-transform:uppercase;color:var(--ox)}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-title{font:600 18px/1.2 var(--fd);color:var(--ink)}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-close{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:1px solid var(--rule);border-radius:8px;background:var(--s);color:var(--ink);flex:none;-webkit-tap-highlight-color:transparent;transition:border-color 140ms ease,background-color 140ms ease,color 140ms ease}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-close:hover,#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-close:active{background:var(--u);border-color:var(--ox);color:var(--ox)}

[data-theme="dark"] #rsi-drawer.rsi-drawer-enhanced .rsi-drawer-live-dot{width:8px;height:8px;border-radius:50%;background:#2DD4BF;box-shadow:0 0 0 3px rgba(45,212,191,.3);flex:none}

#rsi-drawer.rsi-drawer-enhanced nav{display:grid;grid-template-columns:1fr;gap:8px;padding:14px 16px;margin:0}
#rsi-drawer.rsi-drawer-enhanced nav a.rsi-drawer-card{display:flex;align-items:center;gap:12px;min-height:54px;padding:10px 12px;border-radius:8px;border:1px solid var(--rule);background:var(--leaf);color:var(--ink);text-decoration:none;-webkit-tap-highlight-color:transparent;transition:border-color 140ms ease,background-color 140ms ease}
#rsi-drawer.rsi-drawer-enhanced nav a.rsi-drawer-card:hover,#rsi-drawer.rsi-drawer-enhanced nav a.rsi-drawer-card:active{border-color:var(--ox);background:var(--u);color:var(--ink);text-decoration:none}
#rsi-drawer.rsi-drawer-enhanced nav a.rsi-drawer-card[aria-current="page"]{border-color:var(--ox);background:var(--u);box-shadow:inset 3px 0 0 var(--ox);color:var(--ox);font-weight:700}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-icon{width:34px;height:34px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;flex:none;background:var(--s);color:var(--ink);border:1px solid var(--rule)}
#rsi-drawer.rsi-drawer-enhanced nav a.rsi-drawer-card[aria-current="page"] .rsi-drawer-icon{color:var(--ox);border-color:var(--ox);background:var(--s)}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-card-text{display:flex;flex-direction:column;min-width:0;flex:1}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-card-title{display:block;font:600 14.5px/1.2 var(--fu);color:var(--ink)}
#rsi-drawer.rsi-drawer-enhanced nav a.rsi-drawer-card[aria-current="page"] .rsi-drawer-card-title{color:var(--ox)}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-card-sub{display:block;font:400 11.5px/1.3 var(--fm);color:var(--mute);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-card-arrow{margin-left:auto;color:var(--mute);font-size:18px;line-height:1;flex:none}

#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-foot{margin-top:auto;flex:none;padding:12px 16px calc(18px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--rule);background:var(--leaf);display:flex;flex-direction:column;gap:10px}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-sec-links{display:flex;flex-wrap:wrap;gap:6px}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-sec-links a{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 11px;border-radius:999px;border:1px solid var(--rule);background:var(--s);color:var(--mute);text-decoration:none;font:500 12px/1 var(--fu);transition:border-color 140ms ease,color 140ms ease}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-sec-links a:hover,#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-sec-links a:active{border-color:var(--ox);color:var(--ox);text-decoration:none}
#rsi-drawer.rsi-drawer-enhanced .rsi-drawer-meta{font:500 11px/1.3 var(--fm);color:var(--mute);letter-spacing:.03em}

@media (min-width:1024px){
  #rsi-drawer.rsi-drawer-enhanced.open,#rsi-drawer-backdrop.open{display:none!important}
}

/* Mobile Bottom Navigation Bar & Homepage Quick-Nav Strip (<= 860px) */
@media (min-width:860.02px){
  #rsi-mobile-tabbar,#rsi-home-pills{display:none!important}
}
@media (max-width:860px){
  body.rsi-has-tabbar{padding-bottom:calc(74px + env(safe-area-inset-bottom,0px))}

  #rsi-mobile-tabbar{position:fixed;left:0;right:0;bottom:0;z-index:140;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:stretch;gap:2px;padding:4px 6px calc(6px + env(safe-area-inset-bottom,0px));background:var(--s);border-top:1px solid var(--rule);box-shadow:0 -6px 20px rgba(48,44,42,.08)}
  [data-theme="dark"] #rsi-mobile-tabbar{box-shadow:0 -8px 24px rgba(0,0,0,.48)}
  @supports ((backdrop-filter:blur(12px)) or (-webkit-backdrop-filter:blur(12px))){
    #rsi-mobile-tabbar{background:rgba(255,255,255,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
    [data-theme="dark"] #rsi-mobile-tabbar{background:rgba(18,24,33,.94)}
  }
  #rsi-mobile-tabbar a,#rsi-mobile-tabbar button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:52px;min-width:0;padding:6px 2px 4px;margin:0;border:0;border-radius:8px;background:transparent;color:var(--mute);text-decoration:none;font:600 10.5px/1.1 var(--fu);letter-spacing:.01em;-webkit-tap-highlight-color:transparent;transition:color 140ms ease,background-color 140ms ease}
  #rsi-mobile-tabbar a:active,#rsi-mobile-tabbar button:active{background:var(--u)}
  #rsi-mobile-tabbar a:hover,#rsi-mobile-tabbar button:hover{color:var(--ink);text-decoration:none}
  #rsi-mobile-tabbar a[aria-current="page"],#rsi-mobile-tabbar button.is-open,#rsi-mobile-tabbar button[data-section-active="true"]{color:var(--ox)}
  #rsi-mobile-tabbar a[aria-current="page"]::before,#rsi-mobile-tabbar button.is-open::before,#rsi-mobile-tabbar button[data-section-active="true"]::before{content:"";position:absolute;top:0;left:50%;transform:translateX(-50%);width:24px;height:2.5px;border-radius:2px;background:var(--ox)}
  #rsi-mobile-tabbar .rsi-tabbar-icon{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px}
  #rsi-mobile-tabbar .rsi-tabbar-label{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}

  #rsi-home-pills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:12px}
  #rsi-home-pills a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 6px;border-radius:999px;border:1px solid var(--rule);background:var(--s);color:var(--ink);text-decoration:none;font:600 12px/1 var(--fu);white-space:nowrap;text-align:center;-webkit-tap-highlight-color:transparent;transition:border-color 140ms ease,background-color 140ms ease,color 140ms ease,transform 120ms ease}
  #rsi-home-pills a.rsi-pill-primary{border-color:var(--ox);color:var(--ox);background:var(--u)}
  #rsi-home-pills a:hover,#rsi-home-pills a:active{border-color:var(--ox);background:var(--u);color:var(--ox);text-decoration:none}
  #rsi-home-pills a:active{transform:scale(.97)}
}
@media (max-width:355px){
  #rsi-home-pills{grid-template-columns:repeat(2,minmax(0,1fr))}
}

@keyframes rsiDrawerIn{from{opacity:.72;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}}
@keyframes rsiFadeIn{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){
  #rsi-drawer.rsi-drawer-enhanced.open,#rsi-drawer-backdrop.open{animation:none!important}
}
@media print{
  #rsi-mobile-tabbar,#rsi-drawer-backdrop,#rsi-home-pills{display:none!important}
  body.rsi-has-tabbar{padding-bottom:0!important}
}
`.trim();
    (document.head || document.documentElement).appendChild(style);
  }

  // Reveal mobile-only shell components now that CSS is injected
  function syncMobileVisibility() {
    const showMobile = mobileMq.matches;
    for (const el of document.querySelectorAll('[data-rsi-reveal="mobile"]')) {
      el.hidden = !showMobile;
    }
  }
  syncMobileVisibility();
  if (typeof window.rsiShell?.syncMobileReveal === 'function') {
    window.rsiShell.syncMobileReveal();
  }
  mobileMq.addEventListener?.('change', syncMobileVisibility);

  // Conditionally load route-specific mobile companion module (idempotent, CSP-safe 'self')
  const targetScript = isMap ? '/web/js/rsi-mobile-map.js' : '/web/js/rsi-mobile-pages.js';
  if (!document.querySelector(`script[src="${targetScript}"],script[data-rsi-mobile-module="${targetScript}"]`)) {
    const s = document.createElement('script');
    s.src = targetScript;
    s.defer = true;
    s.async = true;
    s.dataset.rsiMobileModule = targetScript;
    s.addEventListener('error', () => {
      s.dataset.rsiLoadError = '1';
    });
    (document.head || document.documentElement).appendChild(s);
  }

  // Load Global Search UI & Instant Ranking Engine across all 182 pages (idempotent, CSP-safe 'self')
  const searchScript = '/web/js/rsi-search.js';
  if (
    !window.__rsiSearchInit &&
    !document.querySelector(`script[src="${searchScript}"],script[data-rsi-search-module]`)
  ) {
    const ss = document.createElement('script');
    ss.src = searchScript;
    ss.defer = true;
    ss.async = true;
    ss.dataset.rsiSearchModule = '1';
    ss.addEventListener('error', () => {
      ss.dataset.rsiLoadError = '1';
    });
    (document.head || document.documentElement).appendChild(ss);
  }

  window.__rsiMobileUx = {
    version: '1.0',
    isMap,
    targetScript,
    syncViewportHeight,
    syncMobileVisibility,
  };
  dispatchEvent(new CustomEvent('rsi:mobile-ux-ready', { detail: { isMap, targetScript } }));
})();
