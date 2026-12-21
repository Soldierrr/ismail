/* app.js — form, state, persistence, image handling, download. */
(function () {
  'use strict';

  const STORE_KEY = 'flyerMaker.v2';
  const $ = id => document.getElementById(id);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- defaults (BIJAR example) ----------
  const DEFAULTS = {
    title: 'Bayero International Journal of Accounting Research',
    sub: 'Faculty of Economics and Management Sciences, Bayero University Kano',
    issn: '', template: 'classic', size: 'a4',
    abbr: 'BIJAR', spineFont: 'serif',
    vol: '13', iss: '1', pubMonth: '', badge: 'SUBMISSIONS OPEN',
    para: 'Bayero International Journal of Accounting Research is a peer-reviewed journal publishing original research. Researchers are invited to submit manuscripts for the forthcoming issue.',
    noteOn: true, nt: 'Read the Aims & Scope first',
    nb: 'Authors must read the Aims & Scope on the journal website before submitting.',
    fees: [{ id: 'f1', label: 'Processing Fee:', value: '₦10,000' }, { id: 'f2', label: 'Publication Fee:', value: '₦25,000' }],
    deadlineLabel: 'Deadline:', deadline: '',
    url: 'https://femsbukjournals.org.ng/bijar', cta: 'SUBMIT YOUR MANUSCRIPT', tag: 'Please register and submit your manuscript online',
    idxOn: true, idxLabel: 'Indexed in',
    indexing: [{ id: 'i1', name: 'Google Scholar' }, { id: 'i2', name: 'Crossref' }],
    doiOn: true, doiText: 'Unique DOI for every paper',
    fh: 'FOR QUESTIONS OR ENQUIRIES',
    contacts: [{ id: 'c1', name: 'Dr. Muhammad Salisu', role: '', phone: '+234 803 663 9130', email: '' }],
    autoBrand: true, brandSource: 'logo', colN: '#0B3C5D', colA: '#0A9BC0', colH: '#F2B01E',
  };

  // ---------- form schema (grouped into 4 clean tabs) ----------
  const TABS = [
    {
      id: 'journal', items: [
        { h: 'Journal identity' },
        { k: 'title', l: 'Journal name' },
        { k: 'sub', l: 'Faculty / university line' },
        { k: 'issn', l: 'ISSN number (optional, e.g. 1595-4072)' },
        { h: 'Brand assets' },
        { img: 'logo', l: 'Journal / university logo' },
        { img: 'cover', l: 'Journal cover (flat image)' },
      ]
    },
    {
      id: 'content', items: [
        { h: 'Issue & publication' },
        { row: [{ k: 'vol', l: 'Volume' }, { k: 'iss', l: 'Issue' }, { k: 'pubMonth', l: 'Publication month' }] },
        { k: 'badge', l: 'Badge text (blank = no badge)' },
        { k: 'para', l: 'Intro paragraph', t: 'area' },
        { k: 'noteOn', l: 'Show “Before You Submit” notice', t: 'check' },
        { k: 'nt', l: 'Notice heading' },
        { k: 'nb', l: 'Notice text', t: 'area' },
        { h: 'Fees & deadline' },
        { list: 'fees' },
        { row: [{ k: 'deadlineLabel', l: 'Deadline label' }, { k: 'deadline', l: 'Deadline (blank = none)' }] },
        { h: 'Submission' },
        { k: 'url', l: 'Submission URL (also used for the QR code)' },
        { k: 'cta', l: 'Band heading' },
        { k: 'tag', l: 'Tagline' },
      ]
    },
    {
      id: 'style', items: [
        { h: 'Colours & branding' },
        { k: 'autoBrand', l: 'Auto-match colours on upload', t: 'check' },
        { brandSource: true },
        { row: [{ k: 'colN', l: 'Main (dark)', t: 'color' }, { k: 'colA', l: 'Accent', t: 'color' }, { k: 'colH', l: 'Highlight', t: 'color' }] },
        { brand: true },
      ]
    },
    {
      id: 'footer', items: [
        { h: 'Indexing & DOI' },
        { k: 'idxOn', l: 'Show indexing services', t: 'check' },
        { k: 'idxLabel', l: 'Indexing label' },
        { list: 'indexing' },
        { k: 'doiOn', l: 'Show DOI notice', t: 'check' },
        { k: 'doiText', l: 'DOI text' },
        { h: 'Contact footer' },
        { k: 'fh', l: 'Footer heading' },
        { list: 'contacts' },
      ]
    },
  ];
  const LISTS = {
    fees: { add: '+ Add fee', fields: [{ k: 'label', l: 'Label' }, { k: 'value', l: 'Amount' }], blank: { label: '', value: '' } },
    indexing: { add: '+ Add indexing service', fields: [{ k: 'name', l: 'Name (shown if no logo)' }], img: true, blank: { name: '' } },
    contacts: { add: '+ Add contact', fields: [{ k: 'name', l: 'Name' }, { k: 'role', l: 'Title / role (optional)' }, { k: 'phone', l: 'Phone' }, { k: 'email', l: 'Email' }], blank: { name: '', role: '', phone: '', email: '' } },
  };
  const IMG_MAX = { cover: 1400 }; // others default to 800px

  // ---------- state ----------
  let state = clone(DEFAULTS);
  let imgData = {};   // key -> dataURL (persisted)
  const imgs = {};    // key -> drawable (image / trimmed canvas)
  let brandInfo = null;
  let currentSchemes = [];
  let fontsReady = Promise.resolve();

  // ---------- tiny DOM helper (no innerHTML => no escaping bugs) ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'value') el[k] = v;
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => c != null && el.append(c.nodeType ? c : document.createTextNode(c)));
    return el;
  }

  const msg = (text, isErr) => { const m = $('msg'); m.textContent = text || ''; m.className = isErr ? 'err' : ''; };

  // ---------- form building ----------
  function fieldEl(f, obj, onChange) {
    const id = 'fld_' + uid();
    const set = v => { obj[f.k] = v; onChange && onChange(f.k, v); changed(); };
    if (f.t === 'check') return h('div', { class: 'ck' },
      h('input', { type: 'checkbox', id, checked: !!obj[f.k], onchange: e => set(e.target.checked) }), h('label', { for: id }, f.l));
    if (f.t === 'area') return h('div', {}, h('label', { for: id }, f.l),
      h('textarea', { id, value: obj[f.k] || '', oninput: e => set(e.target.value) }));
    if (f.t === 'color') return h('div', {}, h('label', { for: id }, f.l),
      h('input', { type: 'color', id, 'data-key': f.k, value: obj[f.k], oninput: e => set(e.target.value) }));
    return h('div', {}, h('label', { for: id }, f.l),
      h('input', { type: 'text', id, value: obj[f.k] || '', oninput: e => set(e.target.value) }));
  }

  function imageEl(key, label) {
    const id = 'img_' + key.replace(/\W/g, '_');
    const thumb = h('img', { class: 'thumb' + (imgData[key] ? ' on' : ''), alt: '', src: imgData[key] || false });
    const file = h('input', { type: 'file', id, accept: 'image/*', onchange: e => onFile(key, e.target, thumb) });
    const clear = h('button', { type: 'button', class: 'g clr', onclick: () => { removeImage(key); thumb.classList.remove('on'); thumb.removeAttribute('src'); file.value = ''; } }, 'Remove');
    return h('div', {}, label ? h('label', { for: id }, label) : null, h('div', { class: 'img-field' }, thumb, file, clear));
  }

  const isBuiltInIdx = name => /^(google\s+scholar|cross\s?ref)$/i.test(String(name || '').trim());

  function listEl(name) {
    const def = LISTS[name], box = h('div', { id: 'list_' + name });
    const draw = () => {
      box.replaceChildren();
      state[name].forEach((item, idx) => {
        const remove = h('button', { type: 'button', class: 'x', title: 'Remove', onclick: () => {
          state[name].splice(idx, 1); if (def.img) removeImage('idx_' + item.id); draw(); changed();
        } }, '×');
        const imgSlot = def.img ? h('div', {}) : null;
        const syncSlot = () => {
          if (!imgSlot) return;
          imgSlot.replaceChildren(isBuiltInIdx(item.name)
            ? h('p', { class: 'hint' }, 'Built-in official logo included')
            : imageEl('idx_' + item.id, 'Logo (optional)'));
        };
        const fields = def.fields.map(f => fieldEl(f, item, def.img ? syncSlot : null));
        const rowKids = def.fields.length <= 2
          ? [h('div', { class: 'row' }, ...fields, remove)]
          : [h('div', { class: 'row' }, ...fields.slice(0, 2), remove), h('div', { class: 'row' }, ...fields.slice(2))];
        syncSlot();
        box.append(h('div', { class: 'list-item' }, ...rowKids, imgSlot));
      });
      box.append(h('button', { type: 'button', class: 'g sm', onclick: () => { state[name].push({ id: uid(), ...clone(def.blank) }); draw(); changed(); } }, def.add));
    };
    draw();
    return box;
  }

  function segEl(label, key, opts, onSwitch) {
    const row = h('div', { class: 'seg' });
    const draw = () => {
      row.replaceChildren(...opts.map(([val, text]) => h('button', {
        type: 'button',
        class: state[key] === val ? 'active' : '',
        onclick: () => { if (state[key] === val) return; state[key] = val; draw(); onSwitch && onSwitch(val); changed(); }
      }, text)));
    };
    draw();
    return h('div', {}, h('label', {}, label), row);
  }

  let activeTab = 'journal';

  function switchTab(id) {
    activeTab = id;
    document.querySelectorAll('#edTabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
    document.querySelectorAll('#f .tab-pane').forEach(p => p.classList.toggle('active', p.dataset.tab === id));
    const body = $('f'); if (body) body.scrollTop = 0;
  }

  function buildForm() {
    const root = $('f'); root.replaceChildren();
    TABS.forEach(tab => {
      const pane = h('div', { class: 'tab-pane' + (tab.id === activeTab ? ' active' : ''), 'data-tab': tab.id });
      tab.items.forEach(s => {
        if (s.h) pane.append(h('h2', {}, s.h));
        else if (s.row) pane.append(h('div', { class: 'row' }, ...s.row.map(f => fieldEl(f, state, colourEdited))));
        else if (s.img) pane.append(imageEl(s.img, s.l));
        else if (s.list) pane.append(listEl(s.list));
        else if (s.brandSource) pane.append(segEl('Branding colour source', 'brandSource', [['logo', 'From logo'], ['cover', 'From cover page']], refreshBrandSource));
        else if (s.brand) pane.append(h('div', {},
          h('div', { class: 'swatches', id: 'swatches' }),
          h('p', { class: 'hint', id: 'brandHint' }),
          h('div', { class: 'schemes', id: 'schemes' }),
          h('div', { class: 'btns' },
            h('button', { type: 'button', class: 'sm', onclick: shuffleSchemes }, 'Shuffle branding'),
            h('button', { type: 'button', class: 'g sm', onclick: showCurated }, 'Curated'),
            h('button', { type: 'button', class: 'g sm', onclick: () => { ['colN', 'colA', 'colH'].forEach(k => state[k] = DEFAULTS[k]); syncColours(); renderSchemes(); changed(); } }, 'Default'))));
        else pane.append(fieldEl(s, state));
      });
      root.append(pane);
    });
    showPalette();
    renderSchemes();
  }

  function colourEdited() { renderSchemes(); }
  function syncColours() { document.querySelectorAll('input[type=color][data-key]').forEach(i => { i.value = state[i.dataset.key]; }); }
  function activeBrandImg() { return state.brandSource === 'cover' ? imgs.cover : imgs.logo; }
  function getBrandInfo() {
    if (brandInfo) return brandInfo;
    return Brand.analyseColor(state.colN);
  }
  function showPalette() {
    const sw = $('swatches'); if (!sw) return;
    const isCover = state.brandSource === 'cover', srcName = isCover ? 'Cover' : 'Logo', srcImg = activeBrandImg();
    const pal = (brandInfo && brandInfo.palette) || [];
    sw.replaceChildren(...pal.map(c => h('span', { style: `background:${c}`, title: c })));
    if (pal.length) sw.prepend(h('span', { style: 'border:0;width:auto;height:auto;font-size:12px;color:var(--mu)' }, srcName + ':'));
    $('brandHint').textContent = srcImg
      ? `Matched from your ${srcName.toLowerCase()} — pick a scheme below or click Shuffle branding:`
      : `Upload a ${isCover ? 'cover image' : 'logo'} above to match its colours, or pick/shuffle below:`;
  }
  function refreshBrandSource() {
    const img = activeBrandImg();
    if (img) applyBrand(false);
    else { brandInfo = null; currentSchemes = Brand.schemes(getBrandInfo()); showPalette(); renderSchemes(); }
  }
  function applyScheme(sc) {
    state.colN = sc.N; state.colA = sc.A; state.colH = sc.H;
    syncColours(); renderSchemes(); changed();
  }
  function renderSchemes() {
    const box = $('schemes'); if (!box) return;
    if (!currentSchemes.length) currentSchemes = Brand.schemes(getBrandInfo());
    box.replaceChildren(...currentSchemes.map((sc, idx) => {
      const active = sc.N.toLowerCase() === state.colN.toLowerCase()
        && sc.A.toLowerCase() === state.colA.toLowerCase()
        && sc.H.toLowerCase() === state.colH.toLowerCase();
      return h('button', {
        type: 'button',
        class: 'scheme-card' + (active ? ' active' : ''),
        title: `${sc.name}: ${sc.N} / ${sc.A} / ${sc.H}`,
        onclick: () => applyScheme(sc)
      },
        h('span', { class: 'scheme-bar' },
          h('i', { style: `background:${sc.N}` }),
          h('i', { style: `background:${sc.A}` }),
          h('i', { style: `background:${sc.H}` })),
        h('span', { class: 'scheme-name' }, sc.name === 'Variation' ? `Option ${idx + 1}` : sc.name));
    }));
  }
  function shuffleSchemes() {
    const next = Brand.shuffle(getBrandInfo(), 6, currentSchemes);
    if (!next.length) return;
    currentSchemes = next;
    applyScheme(currentSchemes[0]);
  }
  function showCurated() {
    currentSchemes = Brand.schemes(getBrandInfo());
    renderSchemes();
  }

  // ---------- branding ----------
  function applyBrand(force) {
    const img = activeBrandImg(), label = state.brandSource === 'cover' ? 'cover image' : 'logo';
    if (!img) { if (force) msg(`Upload a ${label} first.`, true); return; }
    try {
      brandInfo = Brand.analyse(img);
      currentSchemes = Brand.schemes(brandInfo);
      if ((state.autoBrand || force) && currentSchemes.length) {
        const sc = currentSchemes[0];
        state.colN = sc.N; state.colA = sc.A; state.colH = sc.H; syncColours();
      }
      showPalette(); renderSchemes(); changed();
    } catch (e) { msg(`Could not read colours from the ${label}: ` + e.message, true); }
  }

  // ---------- images ----------
  function trimWhite(im) {
    const k = document.createElement('canvas'); k.width = im.width; k.height = im.height;
    const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, k.width, k.height).data;
    let a = k.width, b = k.height, e = -1, f = -1;
    for (let j = 0; j < k.height; j++) for (let i = 0; i < k.width; i++) {
      const p = (j * k.width + i) * 4;
      if (d[p + 3] > 20 && (d[p] < 240 || d[p + 1] < 240 || d[p + 2] < 240)) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
    }
    if (e < a) return im;
    const o = document.createElement('canvas'); o.width = e - a + 1; o.height = f - b + 1;
    o.getContext('2d').drawImage(k, a, b, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('not a readable image')); i.src = src; });

  async function setImage(key, dataURL) {
    const im = await loadImg(dataURL);
    imgData[key] = dataURL;
    imgs[key] = key === 'cover' ? im : trimWhite(im);
  }
  function removeImage(key) {
    delete imgData[key]; delete imgs[key];
    if (key === state.brandSource) { brandInfo = null; currentSchemes = Brand.schemes(getBrandInfo()); showPalette(); renderSchemes(); }
    changed();
  }
  async function onFile(key, input, thumb) {
    const file = input.files[0]; if (!file) return;
    try {
      const raw = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
      const im = await loadImg(raw);
      // downscale so it can be remembered between sessions
      const max = IMG_MAX[key] || 800, sc = Math.min(1, max / Math.max(im.width, im.height));
      const k = document.createElement('canvas'); k.width = Math.round(im.width * sc); k.height = Math.round(im.height * sc);
      k.getContext('2d').drawImage(im, 0, 0, k.width, k.height);
      const data = key === 'cover' ? k.toDataURL('image/jpeg', 0.9) : k.toDataURL('image/png');
      await setImage(key, data);
      thumb.src = data; thumb.classList.add('on');
      if (key === state.brandSource) applyBrand(false);
      msg(''); changed();
    } catch (e) { msg(`Could not load “${file.name}”: ${e.message}`, true); input.value = ''; }
  }

  // ---------- rendering ----------
  let raf = 0;
  function scheduleRender() {
    if (raf) return;
    raf = requestAnimationFrame(async () => {
      raf = 0; await fontsReady;
      try {
        const r = Flyer.render(state, imgs, $('cv'));
        $('warn').textContent = r.warnings.length ? '⚠ ' + r.warnings.join(' ⚠ ') : '';
      } catch (e) { console.error(e); $('warn').textContent = '⚠ Rendering error: ' + e.message; }
    });
  }

  // ---------- persistence ----------
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ state, imgData })); }
      catch (e) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify({ state, imgData: {} })); msg('Images are too large to remember between visits — use “Export settings” to keep them.'); }
        catch (e2) { /* storage unavailable (private mode / file://) — ignore */ }
      }
    }, 400);
  }
  function changed() { scheduleRender(); save(); }

  function normalise(s) {
    const out = { ...clone(DEFAULTS), ...(s && typeof s === 'object' ? s : {}) };
    for (const name of Object.keys(LISTS)) {
      if (!Array.isArray(out[name])) out[name] = clone(DEFAULTS[name]);
      out[name] = out[name].filter(i => i && typeof i === 'object').map(i => ({ ...clone(LISTS[name].blank), ...i, id: i.id || uid() }));
    }
    for (const k of ['colN', 'colA', 'colH']) if (!/^#[0-9a-f]{6}$/i.test(out[k])) out[k] = DEFAULTS[k];
    return out;
  }
  async function loadData(data) {
    state = normalise(data && data.state);
    imgData = {}; Object.keys(imgs).forEach(k => { if (!k.startsWith('_')) delete imgs[k]; }); brandInfo = null; currentSchemes = [];
    const src = (data && data.imgData) || {};
    await Promise.all(Object.entries(src).map(([k, v]) => typeof v === 'string' && v.startsWith('data:image') ? setImage(k, v).catch(() => {}) : null));
    if (activeBrandImg()) brandInfo = Brand.analyse(activeBrandImg());
    currentSchemes = Brand.schemes(getBrandInfo());
    syncDesignBar();
    buildForm(); changed();
  }

  // ---------- sequential design cycler (1 -> 2 -> ... -> N -> 1) ----------
  function syncDesignBar() {
    const all = Flyer.list(), idx = Math.max(0, all.findIndex(t => t.id === state.template));
    const info = $('tplInfo'), prev = $('prevDesignBtn');
    if (info) info.textContent = `Design ${idx + 1} of ${all.length}`;
    if (prev) prev.disabled = all.length <= 1;
    document.querySelectorAll('#sizeTabs button').forEach(b => b.classList.toggle('active', b.dataset.size === (state.size || 'a4')));
  }
  function setSize(sz) {
    if (state.size === sz) return;
    state.size = sz;
    syncDesignBar(); changed();
  }
  function stepDesign(delta) {
    const all = Flyer.list(); if (!all.length) return;
    const idx = Math.max(0, all.findIndex(t => t.id === state.template));
    state.template = all[(idx + delta + all.length) % all.length].id;
    syncDesignBar(); changed();
  }
  const shuffleDesign = () => stepDesign(1);
  const prevDesign = () => stepDesign(-1);

  // ---------- buttons ----------
  function safeName() { return (state.title || 'flyer').trim().slice(0, 48).replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'flyer'; }
  function downloadBlob(blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function downloadPNG() {
    await fontsReady;
    Flyer.render(state, imgs, $('cv'));
    $('cv').toBlob(b => {
      if (!b) return msg('Could not create the image — right-click the preview and choose “Save image as…”.', true);
      downloadBlob(b, safeName() + '_call_for_paper.png'); msg('Flyer downloaded.');
    }, 'image/png');
  }
  function exportSettings() {
    downloadBlob(new Blob([JSON.stringify({ app: 'flyer-maker', version: 2, state, imgData }, null, 1)], { type: 'application/json' }), safeName() + '_flyer_settings.json');
    msg('Settings exported.');
  }
  async function importSettings(input) {
    const file = input.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data.state !== 'object') throw new Error('this is not a Flyer Maker settings file');
      await loadData(data); msg(`Loaded “${file.name}”.`);
    } catch (e) { msg('Import failed: ' + e.message, true); }
    input.value = '';
  }
  async function reset() {
    if (!confirm('Reset everything to the BIJAR example? Your current details and images will be cleared.')) return;
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    await loadData(null); msg('Reset to example.');
  }

  // ---------- init ----------
  async function init() {
    if (document.fonts) {
      fontsReady = Promise.all(['800 40px "Barlow Condensed"', '700 40px Lora', '500 20px Inter', '700 20px Inter', '800 20px Inter', '800 20px Inter']
        .map(f => document.fonts.load(f, 'A₦'))).catch(() => {});
    }
    if (window.BUILTIN_LOGOS) {
      await Promise.all(Object.entries(window.BUILTIN_LOGOS).map(async ([k, src]) => {
        try { imgs['_' + k] = trimWhite(await loadImg(src)); } catch (e) {}
      }));
    }
    $('dlBtn').addEventListener('click', downloadPNG);
    $('shuffleDesignBtn').addEventListener('click', shuffleDesign);
    $('prevDesignBtn').addEventListener('click', prevDesign);
    document.querySelectorAll('#edTabs button').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.querySelectorAll('#sizeTabs button').forEach(b => b.addEventListener('click', () => setSize(b.dataset.size)));
    $('exportBtn').addEventListener('click', exportSettings);
    $('importBtn').addEventListener('click', () => $('importFile').click());
    $('importFile').addEventListener('change', e => importSettings(e.target));
    $('resetBtn').addEventListener('click', reset);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) {}
    await loadData(saved);
  }
  init();
})();
