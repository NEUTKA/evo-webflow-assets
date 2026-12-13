(() => {
  'use strict';

  if (window.EvoFxPricing) return;

  const FX_URL = 'https://mwcvjqelccqgmvvydixi.supabase.co/functions/v1/evo-fx-rates';
  const CACHE_KEY = 'evo_fx_rates_cache_v1';
  const PREF_KEY = 'evo_fx_currency_pref_v1';
  const CACHE_MS = 30 * 60 * 1000;

  const FALLBACK = {
    ok: true,
    country: 'US',
    defaultCurrency: 'USD',
    supportedCurrencies: ['USD', 'AMD', 'KZT', 'EUR', 'RUB', 'BRL', 'TRY', 'MXN', 'GBP'],
    amdPerUnit: { AMD: 1, USD: 360, EUR: 390, KZT: 0.72, BRL: 62, TRY: 7.0, MXN: 18.1, RUB: 4.3, GBP: 465 },
    rateDate: '2026-12-13',
    source: 'Official FX'
  };

  const FORMATTERS = {
    AMD: (v) => `${Math.round(v).toLocaleString('en-US')} AMD`,
    USD: (v) => `≈ $${Math.round(v).toLocaleString('en-US')} USD`,
    KZT: (v) => `≈ ${Math.round(v).toLocaleString('en-US')} ₸`,
    EUR: (v) => `≈ €${Math.round(v).toLocaleString('en-US')} EUR`,
    BRL: (v) => `≈ R$${Math.round(v).toLocaleString('en-US')} BRL`,
    TRY: (v) => `≈ ₺${Math.round(v).toLocaleString('en-US')} TRY`,
    MXN: (v) => `≈ MX$${Math.round(v).toLocaleString('en-US')} MXN`,
    RUB: (v) => `≈ ${Math.round(v).toLocaleString('en-US')} ₽`,
    GBP: (v) => `≈ £${Math.round(v).toLocaleString('en-US')} GBP`
  };

  const ORDER = ['USD', 'AMD', 'KZT', 'EUR', 'RUB', 'BRL', 'TRY', 'MXN', 'GBP'];

  let fxData = null;
  let currentCurrency = null;
  let loadingPromise = null;

  function readStorage(key) {
    try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (_) { return null; }
  }
  function writeStorage(key, val) {
    try { sessionStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function queryParam(name) {
    try { return new URLSearchParams(window.location.search).get(name) || ''; } catch (_) { return ''; }
  }

  async function loadRates() {
    if (fxData) return fxData;
    if (loadingPromise) return loadingPromise;

    const testCountry = queryParam('country').trim().toUpperCase();
    const cached = !testCountry ? readStorage(CACHE_KEY) : null;
    if (cached && cached.fetchedAt && Date.now() - cached.fetchedAt < CACHE_MS && cached.data?.amdPerUnit) {
      fxData = cached.data;
      initCurrency();
      return fxData;
    }

    loadingPromise = (async () => {
      try {
        const endpoint = testCountry ? `${FX_URL}?country=${encodeURIComponent(testCountry)}` : FX_URL;
        const res = await fetch(endpoint, { method: 'GET', cache: 'no-store' });
        if (!res.ok) throw new Error('fx_http_' + res.status);
        const json = await res.json();
        if (!json?.amdPerUnit?.USD) throw new Error('fx_invalid');
        fxData = json;
        if (!testCountry) writeStorage(CACHE_KEY, { fetchedAt: Date.now(), data: fxData });
      } catch (_) {
        fxData = FALLBACK;
      }
      initCurrency();
      return fxData;
    })();

    return loadingPromise;
  }

  function initCurrency() {
    const qpCur = queryParam('currency').trim().toUpperCase();
    const saved = readStorage(PREF_KEY);
    const valid = (c) => c && Object.prototype.hasOwnProperty.call(FORMATTERS, c);
    if (valid(qpCur)) {
      currentCurrency = qpCur;
    } else if (valid(saved)) {
      currentCurrency = saved;
    } else if (valid(fxData?.defaultCurrency)) {
      currentCurrency = fxData.defaultCurrency;
    } else {
      currentCurrency = 'USD';
    }
  }

  function formatFromAmd(amdAmount, cur) {
    const code = cur || currentCurrency || 'USD';
    const rate = fxData?.amdPerUnit?.[code] || FALLBACK.amdPerUnit[code] || 1;
    const converted = code === 'AMD' ? amdAmount : amdAmount / rate;
    const fn = FORMATTERS[code] || FORMATTERS.USD;
    return fn(converted);
  }

  function parseAmd(text) {
    const m = String(text || '').match(/([\d,.\s]+)\s*AMD/i);
    if (!m) return 0;
    const n = parseInt(m[1].replace(/[^\d]/g, ''), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function injectStyles() {
    if (document.getElementById('evo-fx-pricing-style')) return;
    const st = document.createElement('style');
    st.id = 'evo-fx-pricing-style';
    st.textContent = `
      .evo-fx-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px 16px;
        margin: 0 0 18px;
        padding: 12px 16px;
        background: #f5f8ff;
        border: 1px solid #d7e3f7;
        border-radius: 14px;
        font: 13.5px/1.4 system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
        color: #1e293b;
      }
      .evo-fx-pills {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .evo-fx-pill {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #1e293b;
        border-radius: 999px;
        padding: 5px 11px;
        font: 700 12.5px/1.2 inherit;
        cursor: pointer;
        transition: .14s ease;
      }
      .evo-fx-pill:hover { border-color: #2f49e7; color: #2f49e7; }
      .evo-fx-pill.is-active {
        background: #2f49e7;
        border-color: #2f49e7;
        color: #ffffff;
      }
      .evo-fx-meta {
        font-size: 12px;
        color: #526176;
        font-weight: 600;
      }
      .evo-fx-amd-sub {
        display: block;
        font-size: 13px;
        font-weight: 600;
        color: #526176;
        margin-top: 3px;
      }
    `;
    document.head.appendChild(st);
  }

  function renderSwitcher(host) {
    if (!host || !fxData) return;
    injectStyles();
    let bar = host.querySelector(':scope > .evo-fx-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'evo-fx-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Display currency');
      host.prepend(bar);
    }

    const pillsHtml = ORDER.map(
      (code) => `<button type="button" class="evo-fx-pill${code === currentCurrency ? ' is-active' : ''}" data-evo-fx-cur="${code}" aria-pressed="${code === currentCurrency}">${code}</button>`
    ).join('');

    bar.innerHTML = `
      <div class="evo-fx-pills">${pillsHtml}</div>
      <div class="evo-fx-meta">Official rate (${fxData.rateDate || 'live'}) · Charged in AMD</div>
    `;

    bar.querySelectorAll('[data-evo-fx-cur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setCurrency(btn.getAttribute('data-evo-fx-cur'));
      });
    });
  }

  function applyToPricingDom() {
    if (!fxData) return;
    const isAmd = currentCurrency === 'AMD';

    // 1) Launch.js checkout blocks ([data-evo-fx-amd])
    document.querySelectorAll('[data-evo-fx-amd]').forEach((el) => {
      const amd = parseInt(el.getAttribute('data-evo-fx-amd') || '0', 10);
      if (!amd) return;
      const primaryEl = el.querySelector('[data-evo-fx-primary]');
      const subEl = el.querySelector('[data-evo-fx-sub]');
      if (primaryEl) primaryEl.textContent = formatFromAmd(amd, currentCurrency);
      if (subEl) {
        const amdFmt = amd.toLocaleString('en-US') + ' AMD';
        subEl.innerHTML = isAmd
          ? `Charged once in AMD · Official rate ${fxData.rateDate}`
          : `<strong>${amdFmt}</strong> charged once · Official rate ${fxData.rateDate}`;
      }
    });

    // 2) General /pricing cards (.evp-new-offer-price)
    document.querySelectorAll('.evp-new-offer-price').forEach((box) => {
      const strong = box.querySelector('strong');
      const p = box.querySelector('p');
      if (!strong || !p) return;
      if (!box.dataset.evoOrigAmd) {
        const amd = parseAmd(p.textContent);
        if (!amd) return;
        box.dataset.evoOrigAmd = String(amd);
        box.dataset.evoOrigSub = p.innerHTML;
        const cleanTail = p.textContent.replace(/^[\d,.\s]+AMD\s*·?\s*/i, '').trim();
        box.dataset.evoOrigTail = cleanTail;
      }
      const amd = parseInt(box.dataset.evoOrigAmd, 10);
      strong.innerHTML = `<bdi>${formatFromAmd(amd, currentCurrency)}</bdi>`;
      if (isAmd) {
        p.textContent = box.dataset.evoOrigTail || '90 days';
      } else {
        p.innerHTML = box.dataset.evoOrigSub;
      }
    });

    // 3) Teacher plans (.et-price) on /pricing
    document.querySelectorAll('.evp[data-evo-page="pricing"] .et-price, [data-teacher-plans] .et-price').forEach((el) => {
      if (!el.dataset.evoOrigAmd) {
        const amd = parseAmd(el.textContent);
        if (!amd) return;
        el.dataset.evoOrigAmd = String(amd);
        const periodText = el.textContent.replace(/[\d,.\s]+AMD/i, '').trim();
        el.dataset.evoOrigPeriod = periodText;
      }
      const amd = parseInt(el.dataset.evoOrigAmd, 10);
      const period = el.dataset.evoOrigPeriod || 'per month';
      if (isAmd) {
        el.innerHTML = `<strong><bdi>${amd.toLocaleString('en-US')} AMD</bdi></strong> <span>${period}</span>`;
      } else {
        el.innerHTML = `<strong><bdi>${formatFromAmd(amd, currentCurrency)}</bdi></strong> <span>${period}</span><span class="evo-fx-amd-sub">${amd.toLocaleString('en-US')} AMD ${period}</span>`;
      }
    });

    // 4) Switcher placement (strictly one bar on /pricing)
    const checkoutRoot = document.querySelector('.evo-launch[data-evo-fx-checkout]');
    const pricingWrap = document.querySelector('.evp[data-evo-page="pricing"] .evp__wrap');
    if (checkoutRoot) {
      renderSwitcher(checkoutRoot);
      const dup = pricingWrap && pricingWrap.querySelector(':scope > .evo-fx-bar');
      if (dup) dup.remove();
    } else if (pricingWrap) {
      renderSwitcher(pricingWrap);
    }
  }

  function setCurrency(code) {
    if (!Object.prototype.hasOwnProperty.call(FORMATTERS, code)) return;
    currentCurrency = code;
    writeStorage(PREF_KEY, code);
    applyToPricingDom();
    window.dispatchEvent(new CustomEvent('evo:fx-currency', { detail: { currency: code, fx: fxData } }));
  }

  async function init() {
    await loadRates();
    applyToPricingDom();
  }

  window.EvoFxPricing = {
    loadRates,
    formatFromAmd,
    apply: applyToPricingDom,
    setCurrency,
    get currency() { return currentCurrency; },
    get data() { return fxData; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  // Re-apply when /pricing language tabs switch
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('[data-evp-lang]')) {
      window.setTimeout(applyToPricingDom, 60);
    }
  });
})();
