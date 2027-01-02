(() => {
  'use strict';

  const PAGE_SIZE = 48;

  const DATA_SOURCES = [
    { url: '/data/v1/geo/actors-45-expanded.json', fallbackDim: null, sourceTag: '45-expanded' },
    { url: '/data/v1/geo/soc-actors-afro-eurasia.json', fallbackDim: 'sociological', sourceTag: 'soc-ae' },
    { url: '/data/v1/geo/econ-actors-afro-eurasia.json', fallbackDim: 'economic', sourceTag: 'econ-ae' },
  ];

  const DIMS = [
    { id: 'all', label: 'All' },
    { id: 'military', label: 'Military', color: '#EF4444' },
    { id: 'economic', label: 'Economic & Trade', color: '#38BDF8' },
    { id: 'political', label: 'Political', color: '#F59E0B' },
    { id: 'sociological', label: 'Sociological', color: '#2DD4BF' },
  ];

  const DIM_META = Object.fromEntries(DIMS.map(d => [d.id, d]));

  const ISO_COUNTRY = {
    AFG: 'Afghanistan', AGO: 'Angola', ALB: 'Albania', AND: 'Andorra', ARE: 'United Arab Emirates',
    ARM: 'Armenia', AUT: 'Austria', AZE: 'Azerbaijan', BDI: 'Burundi', BEL: 'Belgium',
    BEN: 'Benin', BFA: 'Burkina Faso', BGD: 'Bangladesh', BGR: 'Bulgaria', BHR: 'Bahrain',
    BIH: 'Bosnia and Herzegovina', BLR: 'Belarus', BRN: 'Brunei', BTN: 'Bhutan', BWA: 'Botswana',
    CAF: 'Central African Republic', CHE: 'Switzerland', CHN: 'China', CIV: "Cote d'Ivoire",
    CMR: 'Cameroon', COD: 'Democratic Republic of the Congo', COG: 'Republic of the Congo',
    COM: 'Comoros', CPV: 'Cabo Verde', CYP: 'Cyprus', CZE: 'Czechia', DEU: 'Germany',
    DJI: 'Djibouti', DNK: 'Denmark', DZA: 'Algeria', EGY: 'Egypt', ERI: 'Eritrea',
    ESP: 'Spain', EST: 'Estonia', ETH: 'Ethiopia', FIN: 'Finland', FRA: 'France',
    GAB: 'Gabon', GBR: 'United Kingdom', GEO: 'Georgia', GHA: 'Ghana', GIN: 'Guinea',
    GMB: 'Gambia', GNB: 'Guinea-Bissau', GNQ: 'Equatorial Guinea', GRC: 'Greece',
    HRV: 'Croatia', HUN: 'Hungary', IDN: 'Indonesia', IND: 'India', IRL: 'Ireland',
    IRN: 'Iran', IRQ: 'Iraq', ISL: 'Iceland', ISR: 'Israel', ITA: 'Italy',
    JOR: 'Jordan', JPN: 'Japan', KAZ: 'Kazakhstan', KEN: 'Kenya', KGZ: 'Kyrgyzstan',
    KHM: 'Cambodia', KOR: 'South Korea', KOS: 'Kosovo', KWT: 'Kuwait', LAO: 'Laos',
    LBN: 'Lebanon', LBR: 'Liberia', LBY: 'Libya', LIE: 'Liechtenstein', LKA: 'Sri Lanka',
    LSO: 'Lesotho', LTU: 'Lithuania', LUX: 'Luxembourg', LVA: 'Latvia', MAR: 'Morocco',
    MCO: 'Monaco', MDA: 'Moldova', MDG: 'Madagascar', MDV: 'Maldives', MKD: 'North Macedonia',
    MLI: 'Mali', MLT: 'Malta', MMR: 'Myanmar', MNE: 'Montenegro', MNG: 'Mongolia',
    MOZ: 'Mozambique', MRT: 'Mauritania', MUS: 'Mauritius', MWI: 'Malawi', MYS: 'Malaysia',
    NAM: 'Namibia', NER: 'Niger', NGA: 'Nigeria', NLD: 'Netherlands', NOR: 'Norway',
    NPL: 'Nepal', OMN: 'Oman', PAK: 'Pakistan', PHL: 'Philippines', POL: 'Poland',
    PRK: 'North Korea', PRT: 'Portugal', PSE: 'Palestine', QAT: 'Qatar', ROU: 'Romania',
    RUS: 'Russia', RWA: 'Rwanda', SAU: 'Saudi Arabia', SDN: 'Sudan', SEN: 'Senegal',
    SGP: 'Singapore', SLE: 'Sierra Leone', SMR: 'San Marino', SOM: 'Somalia', SRB: 'Serbia',
    SSD: 'South Sudan', STP: 'Sao Tome and Principe', SVK: 'Slovakia', SVN: 'Slovenia',
    SWE: 'Sweden', SWZ: 'Eswatini', SYC: 'Seychelles', SYR: 'Syria', TCD: 'Chad',
    TGO: 'Togo', THA: 'Thailand', TJK: 'Tajikistan', TKM: 'Turkmenistan', TLS: 'Timor-Leste',
    TUN: 'Tunisia', TUR: 'Turkey', TWN: 'Taiwan', TZA: 'Tanzania', UGA: 'Uganda',
    UKR: 'Ukraine', USA: 'United States', UZB: 'Uzbekistan', VAT: 'Vatican City',
    VNM: 'Vietnam', YEM: 'Yemen', ZAF: 'South Africa', ZMB: 'Zambia', ZWE: 'Zimbabwe',
  };

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[ch]);
  }

  function normKey(name) {
    return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function humanizeCategory(raw) {
    if (!raw) return 'Institution';
    return String(raw)
      .replace(/^(economic|military|political|sociological)_/i, '')
      .replace(/_/g, ' ')
      .replace(/\b(un|ngo|oil|gas)\b/gi, m => (m.length <= 3 ? m.toUpperCase() : m))
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  function normalizeActor(raw, fallbackDim) {
    const name = String(raw.name || '').trim();
    if (!name) return null;
    const rawDim = String(raw.domain || raw.dim || fallbackDim || 'economic').toLowerCase().trim();
    const dim = DIM_META[rawDim] && rawDim !== 'all' ? rawDim : 'economic';
    const iso = String(raw.hq_country_iso || raw.country_iso || '').toUpperCase().trim();
    const opIsos = Array.isArray(raw.operating_countries_iso)
      ? raw.operating_countries_iso.map(c => String(c || '').toUpperCase().trim()).filter(Boolean)
      : [];
    const country = ISO_COUNTRY[iso] || iso || '';
    const opCountries = opIsos.map(c => ISO_COUNTRY[c] || c);
    const acronym = String(raw.acronym || '').trim();
    const region = String(raw.region || '').trim();
    const categoryRaw = String(raw.category || raw.sector || raw.sub_type || '').trim();
    const category = humanizeCategory(categoryRaw);
    const hqCity = String(raw.hq_city || '').trim();
    const id = String(raw.actor_id || raw.id || '').trim();
    const summary = String(raw.summary || raw.mandate || '').trim();
    const source = String(raw.source || '').trim();

    const searchBlob = [
      name,
      acronym,
      id,
      iso,
      country,
      opIsos.join(' '),
      opCountries.join(' '),
      region,
      categoryRaw.replace(/_/g, ' '),
      category,
      hqCity,
      DIM_META[dim].label,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return {
      id,
      name,
      acronym,
      dim,
      iso,
      country,
      opIsos,
      region,
      categoryRaw,
      category,
      hqCity,
      summary,
      source,
      searchBlob,
    };
  }

  function injectScopedStyles() {
    if (document.getElementById('rsi-ae-style')) return;
    const style = document.createElement('style');
    style.id = 'rsi-ae-style';
    style.textContent = `
      #afro-eurasia-directory {
        margin-top: 44px;
        padding-top: 28px;
        border-top: 2px solid var(--rule);
      }
      #afro-eurasia-directory .rsi-ae-head {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px 16px;
        margin-bottom: 10px;
      }
      #afro-eurasia-directory .rsi-ae-lead {
        margin: 0 0 18px;
        color: var(--mute);
        font-size: 15px;
      }
      #afro-eurasia-directory .rsi-ae-controls {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 18px;
        padding: 14px 16px;
        background: var(--s);
        border: 1px solid var(--rule);
        border-radius: 8px;
      }
      #afro-eurasia-directory .filter-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      #afro-eurasia-directory .filter-pills button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 36px;
        padding: 6px 12px;
        border: 1px solid var(--rule);
        border-radius: 999px;
        background: var(--leaf);
        color: var(--ink);
        font: 500 12.5px/1 var(--fm);
        letter-spacing: .02em;
        transition: border-color .15s, background-color .15s, color .15s;
      }
      #afro-eurasia-directory .filter-pills button:hover {
        background: var(--u);
        border-color: var(--ox);
      }
      #afro-eurasia-directory .filter-pills button[aria-pressed="true"] {
        background: var(--ox);
        border-color: var(--ox);
        color: var(--leaf);
      }
      #afro-eurasia-directory .filter-pills .rsi-ae-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex: none;
      }
      #afro-eurasia-directory .filter-pills button[aria-pressed="true"] .rsi-ae-dot {
        box-shadow: 0 0 0 1.5px var(--leaf);
      }
      #afro-eurasia-directory .rsi-ae-searchrow {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      #afro-eurasia-directory .rsi-ae-search {
        flex: 1 1 260px;
        min-height: 42px;
        padding: 8px 12px;
        border: 1px solid var(--rule);
        border-radius: 6px;
        background: var(--leaf);
        color: var(--ink);
        font: 14px/1.3 var(--fu);
      }
      #afro-eurasia-directory .rsi-ae-search::placeholder {
        color: var(--mute);
      }
      #afro-eurasia-directory .rsi-ae-search:focus {
        outline: 3px solid var(--focus);
        outline-offset: 1px;
        border-color: var(--ox);
      }
      #afro-eurasia-directory .rsi-ae-status {
        margin: 0;
        color: var(--mute);
        font: 12px/1.4 var(--fm);
        font-variant-numeric: tabular-nums;
      }
      #afro-eurasia-directory .rsi-ae-clear {
        min-height: 36px;
        padding: 4px 10px;
        border: 1px solid var(--rule);
        border-radius: 6px;
        background: var(--leaf);
        color: var(--ink);
        font: 12px/1 var(--fm);
      }
      #afro-eurasia-directory .rsi-ae-clear:hover {
        background: var(--u);
        border-color: var(--ox);
      }
      #afro-eurasia-directory .card.rsi-ae-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 6px;
        text-decoration: none;
      }
      #afro-eurasia-directory .rsi-ae-card .eyebrow {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        color: var(--mute);
      }
      #afro-eurasia-directory .rsi-ae-dimtag {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        white-space: nowrap;
      }
      #afro-eurasia-directory .rsi-ae-card strong {
        display: block;
        color: var(--ink);
        line-height: 1.3;
      }
      #afro-eurasia-directory .rsi-ae-card .rsi-ae-meta {
        display: block;
        color: var(--mute);
        font-size: 12.5px;
        line-height: 1.35;
      }
      #afro-eurasia-directory .rsi-ae-card .rsi-ae-summary {
        margin: 2px 0 0;
        color: var(--mute);
        font-size: 12.5px;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      #afro-eurasia-directory .rsi-ae-card-foot {
        margin-top: 6px;
        padding-top: 8px;
        border-top: 1px solid var(--rule);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      #afro-eurasia-directory .rsi-ae-maplink {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 9px;
        border: 1px solid var(--rule);
        border-radius: 5px;
        background: var(--leaf);
        color: var(--ink);
        font: 500 11.5px/1.2 var(--fm);
        text-decoration: none;
        white-space: nowrap;
      }
      #afro-eurasia-directory .rsi-ae-maplink:hover {
        background: var(--u);
        border-color: var(--ox);
        color: var(--ox);
      }
      #afro-eurasia-directory .rsi-ae-pager {
        margin-top: 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
      }
      #afro-eurasia-directory .rsi-ae-more {
        min-height: 44px;
        padding: 10px 22px;
        border: 1px solid var(--rule);
        border-radius: 6px;
        background: var(--s);
        color: var(--ink);
        font: 600 13px/1 var(--fm);
        letter-spacing: .04em;
        text-transform: uppercase;
      }
      #afro-eurasia-directory .rsi-ae-more:hover {
        background: var(--u);
        border-color: var(--ox);
        color: var(--ox);
      }
      #afro-eurasia-directory .rsi-ae-empty {
        padding: 28px 16px;
        text-align: center;
        border: 1px dashed var(--rule);
        border-radius: 8px;
        color: var(--mute);
        font-size: 14px;
      }
    `;
    document.head.appendChild(style);
  }

  function updateSummaryNumbers(totalActors, countryCount) {
    const bar = document.querySelector('.numbers');
    if (!bar) return;
    let node = document.getElementById('rsi-ae-roster-stat');
    if (!node) {
      node = document.createElement('span');
      node.id = 'rsi-ae-roster-stat';
      bar.appendChild(node);
    }
    node.innerHTML = `<b class="tabnum">${esc(totalActors.toLocaleString())}</b>Afro-Eurasia Extended Roster (${esc(countryCount)} Countries)`;
  }

  function createCardElement(actor) {
    const dimInfo = DIM_META[actor.dim] || DIM_META.economic;
    const card = document.createElement('div');
    card.className = 'card rsi-ae-card';
    card.dataset.dim = actor.dim;
    if (actor.iso) card.dataset.iso = actor.iso;

    const topTag = [actor.id || actor.acronym, actor.iso].filter(Boolean).join(' · ');
    const displayName =
      actor.acronym && !actor.name.toLowerCase().includes(actor.acronym.toLowerCase())
        ? `${actor.name} (${actor.acronym})`
        : actor.name;

    const locParts = [];
    if (actor.country) locParts.push(actor.country);
    if (actor.hqCity && actor.hqCity.toLowerCase() !== actor.country.toLowerCase()) {
      locParts.push(actor.hqCity);
    } else if (actor.region) {
      locParts.push(actor.region);
    }

    const mapHref = `/map/?dim=${encodeURIComponent(actor.dim)}`;

    card.innerHTML =
      `<div>` +
        `<span class="eyebrow">` +
          `<span>${esc(topTag || 'AFRO-EURASIA')}</span>` +
          `<span class="rsi-ae-dimtag">` +
            `<span class="rsi-ae-dot" style="background:${esc(dimInfo.color)}" aria-hidden="true"></span>` +
            `${esc(dimInfo.label)}` +
          `</span>` +
        `</span>` +
        `<strong>${esc(displayName)}</strong>` +
        `<small class="rsi-ae-meta">${esc(actor.category)}${locParts.length ? ' · ' + esc(locParts.join(', ')) : ''}</small>` +
        (actor.summary ? `<p class="rsi-ae-summary">${esc(actor.summary)}</p>` : '') +
      `</div>` +
      `<div class="rsi-ae-card-foot">` +
        `<span class="eyebrow">${esc(actor.region || actor.country || actor.iso || 'Regional')}</span>` +
        `<a class="rsi-ae-maplink" href="${esc(mapHref)}" title="Open ${esc(dimInfo.label)} layer on Map">Open on Map &rarr;</a>` +
      `</div>`;

    return card;
  }

  async function loadAllActors() {
    const settled = await Promise.allSettled(
      DATA_SOURCES.map(async src => {
        const res = await fetch(src.url, { credentials: 'same-origin' });
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${src.url}`);
        const data = await res.json();
        return { src, actors: Array.isArray(data.actors) ? data.actors : [] };
      })
    );

    const byName = new Map();
    const countries = new Set();

    for (const outcome of settled) {
      if (outcome.status !== 'fulfilled') continue;
      const { src, actors } = outcome.value;
      for (const raw of actors) {
        const norm = normalizeActor(raw, src.fallbackDim);
        if (!norm) continue;
        const key = normKey(norm.name);
        if (!key) continue;

        if (byName.has(key)) {
          const existing = byName.get(key);
          if (!existing.hqCity && norm.hqCity) existing.hqCity = norm.hqCity;
          if (!existing.summary && norm.summary) existing.summary = norm.summary;
          if (!existing.region && norm.region) existing.region = norm.region;
          if (!existing.iso && norm.iso) {
            existing.iso = norm.iso;
            existing.country = norm.country;
          }
          continue;
        }

        byName.set(key, norm);
        if (norm.iso && norm.iso.length === 3) countries.add(norm.iso);
      }
    }

    const list = Array.from(byName.values());
    list.sort((a, b) => a.name.localeCompare(b.name));
    return { actors: list, countryCount: countries.size };
  }

  function mountDirectory(actors, countryCount) {
    const article = document.querySelector('main article');
    if (!article || !actors.length) return;

    injectScopedStyles();
    updateSummaryNumbers(actors.length, countryCount);

    const dimCounts = { all: actors.length, military: 0, economic: 0, political: 0, sociological: 0 };
    for (const a of actors) {
      if (Object.prototype.hasOwnProperty.call(dimCounts, a.dim)) dimCounts[a.dim] += 1;
    }

    const section = document.createElement('section');
    section.id = 'afro-eurasia-directory';
    section.setAttribute('aria-labelledby', 'afro-eurasia-directory-heading');

    const pillsHtml = DIMS.map(d => {
      const dot = d.color
        ? `<span class="rsi-ae-dot" style="background:${esc(d.color)}" aria-hidden="true"></span>`
        : '';
      return (
        `<button type="button" data-ae-dim="${esc(d.id)}" aria-pressed="${d.id === 'all' ? 'true' : 'false'}">` +
          `${dot}${esc(d.label)} <span class="tabnum">(${esc((dimCounts[d.id] || 0).toLocaleString())})</span>` +
        `</button>`
      );
    }).join('');

    section.innerHTML =
      `<div class="rsi-ae-head">` +
        `<h2 id="afro-eurasia-directory-heading">Afro-Eurasia Multi-Domain Actor Directory</h2>` +
        `<span class="stamp tabnum">${esc(actors.length.toLocaleString())} Verified Actors · ${esc(countryCount)} Countries</span>` +
      `</div>` +
      `<p class="rsi-ae-lead">Extended registry spanning military commands, sovereign finance, maritime and energy infrastructure, diplomatic blocs, and humanitarian institutions across Afro-Eurasia. Filter by strategic dimension or search by name, acronym, ISO code, country, region, or category.</p>` +
      `<div class="rsi-ae-controls">` +
        `<div class="filter-pills" role="group" aria-label="Filter Afro-Eurasia actors by dimension">${pillsHtml}</div>` +
        `<div class="rsi-ae-searchrow">` +
          `<input type="search" class="rsi-ae-search" id="rsi-ae-search" placeholder="Search name, acronym, ISO (e.g. ERI, SDN, SAU), country, region, or category..." aria-label="Search Afro-Eurasia multi-domain actors">` +
          `<button type="button" class="rsi-ae-clear" id="rsi-ae-clear" hidden>Reset filters</button>` +
          `<p class="rsi-ae-status" id="rsi-ae-status" aria-live="polite"></p>` +
        `</div>` +
      `</div>` +
      `<div class="decklist" id="rsi-ae-grid"></div>` +
      `<div class="rsi-ae-pager" id="rsi-ae-pager"></div>`;

    article.appendChild(section);

    const grid = section.querySelector('#rsi-ae-grid');
    const pager = section.querySelector('#rsi-ae-pager');
    const statusEl = section.querySelector('#rsi-ae-status');
    const searchInput = section.querySelector('#rsi-ae-search');
    const clearBtn = section.querySelector('#rsi-ae-clear');
    const pillButtons = Array.from(section.querySelectorAll('.filter-pills button[data-ae-dim]'));

    let activeDim = 'all';
    let query = '';
    let filtered = actors;
    let renderedCount = 0;

    function updatePagerAndStatus() {
      const total = filtered.length;
      const shown = Math.min(renderedCount, total);
      const isFiltered = activeDim !== 'all' || query.length > 0;
      clearBtn.hidden = !isFiltered;

      if (total === 0) {
        statusEl.textContent = 'No matching actors found.';
        pager.innerHTML = '';
        return;
      }

      statusEl.textContent = `Showing ${shown.toLocaleString()} of ${total.toLocaleString()} actors`;

      const remaining = total - shown;
      if (remaining > 0) {
        const nextBatch = Math.min(PAGE_SIZE, remaining);
        pager.innerHTML = `<button type="button" class="rsi-ae-more" id="rsi-ae-more-btn">Show ${nextBatch} more (${remaining.toLocaleString()} remaining)</button>`;
        const moreBtn = pager.querySelector('#rsi-ae-more-btn');
        if (moreBtn) {
          moreBtn.addEventListener('click', () => {
            appendNextPage();
          });
        }
      } else {
        pager.innerHTML = '';
      }
    }

    function appendNextPage() {
      const end = Math.min(renderedCount + PAGE_SIZE, filtered.length);
      if (end <= renderedCount) return;
      const frag = document.createDocumentFragment();
      for (let i = renderedCount; i < end; i++) {
        frag.appendChild(createCardElement(filtered[i]));
      }
      grid.appendChild(frag);
      renderedCount = end;
      updatePagerAndStatus();
    }

    function applyFilters() {
      const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
      filtered = actors.filter(a => {
        if (activeDim !== 'all' && a.dim !== activeDim) return false;
        if (tokens.length) {
          for (const t of tokens) {
            if (!a.searchBlob.includes(t)) return false;
          }
        }
        return true;
      });

      grid.innerHTML = '';
      renderedCount = 0;

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'rsi-ae-empty';
        empty.textContent = 'No actors match the current dimension and search criteria.';
        grid.appendChild(empty);
        updatePagerAndStatus();
        return;
      }

      appendNextPage();
    }

    for (const btn of pillButtons) {
      btn.addEventListener('click', () => {
        const dim = btn.dataset.aeDim || 'all';
        if (dim === activeDim) return;
        activeDim = dim;
        for (const b of pillButtons) {
          b.setAttribute('aria-pressed', String(b.dataset.aeDim === activeDim));
        }
        applyFilters();
      });
    }

    let debounceTimer = null;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        query = searchInput.value;
        applyFilters();
      }, 80);
    });

    clearBtn.addEventListener('click', () => {
      activeDim = 'all';
      query = '';
      searchInput.value = '';
      for (const b of pillButtons) {
        b.setAttribute('aria-pressed', String(b.dataset.aeDim === 'all'));
      }
      applyFilters();
      searchInput.focus();
    });

    applyFilters();
  }


  /* ===== LIVE 20m OSINT + FRONTLINES + CONSTELLATION COHERENCE HYDRATION ===== */
  async function hydrateLiveActorsTelemetry() {
    const fetchSafe = async (u) => {
      try {
        const r = await fetch(u, { credentials: 'same-origin' });
        return r.ok ? await r.json() : null;
      } catch (_) { return null; }
    };
    const [c3, acled, strikes90, flCtrl] = await Promise.all([
      fetchSafe('/data/v1.3/constellation-entities-v3.json'),
      fetchSafe('/data/v1/live/acled-osint-wire.json'),
      fetchSafe('/data/v1/live/global-strikes-90d.json'),
      fetchSafe('/data/v1/frontlines-et/control.json'),
    ]);

    // 1. Update top "Baseline index" stamp to real live 20m OSINT UTC timestamp
    const latestIso = (acled && (acled.generated_at || acled.as_of_utc)) || (strikes90 && strikes90.generated_at) || '';
    const topStamp = document.querySelector('#main article > .bar .stamp');
    if (topStamp && latestIso) {
      topStamp.textContent = `LIVE SYNC · ${latestIso.replace('T', ' ').replace('Z', '').slice(0, 16)} UTC`;
    }

    // 2. Reconcile exact .numbers KPIs dynamically from live datasets
    const bar = document.querySelector('.numbers');
    if (bar) {
      const spans = bar.querySelectorAll(':scope > span');
      const dossierCount = document.querySelectorAll('a.card[href$="/index.html"]').length;
      if (c3 && Array.isArray(c3.entities) && Array.isArray(c3.edges)) {
        const clsCount = new Set(c3.entities.map(e => e.entity_class || e.class).filter(Boolean)).size;
        const relCount = new Set(c3.edges.map(e => e.rel_type || e.relation).filter(Boolean)).size;
        if (spans[0]) spans[0].innerHTML = `<b class="tabnum">${c3.entities.length.toLocaleString()}</b>Constellation Entities`;
        if (spans[1] && dossierCount) spans[1].innerHTML = `<b class="tabnum">${dossierCount.toLocaleString()}</b>Deep Dossiers`;
        if (spans[2] && clsCount) spans[2].innerHTML = `<b class="tabnum">${clsCount}</b>Entity Classes`;
        if (spans[3] && relCount) spans[3].innerHTML = `<b class="tabnum">${relCount}</b>Relation Types`;
      }
      const evTotal = (strikes90 && Array.isArray(strikes90.strikes) ? strikes90.strikes.length : 0) + (acled && Array.isArray(acled.items) ? acled.items.length : 0);
      if (evTotal > 0) {
        let evNode = document.getElementById('rsi-ae-live-events-stat');
        if (!evNode) {
          evNode = document.createElement('span');
          evNode.id = 'rsi-ae-live-events-stat';
          bar.appendChild(evNode);
        }
        evNode.innerHTML = `<b class="tabnum">${evTotal.toLocaleString()}</b>Live 90d Tracked Events`;
      }
    }

    // 3. Annotate matching deep dossier cards with live 20m Frontlines.et woreda counts
    if (flCtrl && typeof flCtrl === 'object') {
      const wCounts = {};
      Object.values(flCtrl).forEach(entry => {
        const cur = Array.isArray(entry) ? (entry.find(x => x && x.end == null) || entry[entry.length - 1]) : entry;
        if (!cur || cur.status !== 'controlled') return;
        const ids = Array.isArray(cur.actor_ids) ? cur.actor_ids : (cur.actor_code ? [String(cur.actor_code).toLowerCase()] : []);
        ids.forEach(id => {
          const k = String(id || '').toLowerCase().trim();
          if (k) wCounts[k] = (wCounts[k] || 0) + 1;
        });
      });
      document.querySelectorAll('a.card[href$="/index.html"]').forEach(card => {
        const slug = (card.getAttribute('href') || '').toLowerCase().split('/')[0];
        const cnt = wCounts[slug] || 0;
        if (cnt > 0) {
          const sm = card.querySelector('small');
          if (sm && !sm.textContent.includes('woredas')) {
            sm.textContent = `${sm.textContent} · ${cnt} live woredas`;
          }
        }
      });
    }
  }


  function mountActorsQuickGuide() {
    if (document.getElementById('rsi-actors-quick-guide')) return;
    const anchor = document.querySelector('#main .numbers');
    if (!anchor || !anchor.parentNode) return;
    const det = document.createElement('details');
    det.id = 'rsi-actors-quick-guide';
    det.style.cssText = 'margin:10px 0 16px;border:1px solid var(--rule);border-left:3px solid var(--teal,#0f675f);border-radius:6px;background:var(--surface,var(--panel,transparent));font-family:var(--fu,sans-serif);';
    det.innerHTML =
      '<summary style="cursor:pointer;list-style:none;padding:9px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink);">' +
        '<span><span style="color:var(--teal,#0f675f);margin-right:6px;">◆</span>Quick Guide · Who are these Actors &amp; how to read the 3D Web</span>' +
        '<span style="font-family:var(--fm,monospace);font-size:11px;color:var(--mute);font-weight:500;">Tap to read ▾</span>' +
      '</summary>' +
      '<div style="padding:2px 14px 14px;border-top:1px solid var(--rule);display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;font-size:12.5px;line-height:1.48;color:var(--mute);">' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">1 · What is an &ldquo;Actor&rdquo;?</strong>Any national military, regional faction, political coalition, port operator, or foreign base shaping events across the Red Sea, Horn of Africa, and wider Afro-Eurasia.</div>' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">2 · The 3D Constellation Above</strong>Drag to spin the network. Each dot is an organization; glowing lines show who is allied, who funds whom, and who is in conflict. Tap any dot to inspect its real sources.</div>' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">3 · Verified vs. Claimed</strong>We follow the Berkeley Protocol: confirmed multi-source facts are marked <em>Verified</em>, while single-party claims are kept clearly labeled so rumors never mix with facts.</div>' +
        '<div style="padding-top:8px;"><strong style="display:block;color:var(--ink);margin-bottom:3px;">4 · Fast Country Lookup</strong>Tap any country pill below (Eritrea, Ethiopia, Sudan, Somalia, Yemen) or use the search bar to read plain-language dossiers on over 1,400 regional actors.</div>' +
      '</div>';
    anchor.parentNode.insertBefore(det, anchor.nextSibling);
  }

  async function init() {
    mountActorsQuickGuide();
    hydrateLiveActorsTelemetry().catch(() => {});
    try {
      const { actors, countryCount } = await loadAllActors();
      if (actors.length > 0) {
        mountDirectory(actors, countryCount);
      }
    } catch (err) {
      // Fail silently so existing 64 dossiers and 3D Constellation HUD remain unaffected
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[rsi-actors-expand] Failed to load Afro-Eurasia actor datasets:', err);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
