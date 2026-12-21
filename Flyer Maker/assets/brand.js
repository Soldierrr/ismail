/* brand.js — professional colour schemes derived from an uploaded logo.
 * Exposes:
 *   Brand.analyse(img)          -> info {palette:[hex], base:{h,s,l}, second:{h,s,l}|null, mono}
 *   Brand.analyseColor(hex)     -> info from a single colour (used when there is no logo)
 *   Brand.schemes(info)         -> curated list [{name, N, A, H}]
 *   Brand.shuffle(info, n, avoid) -> n random (but professional) variations
 *   Brand.fromImage(img)        -> {N, A, H, palette}  (first curated scheme)
 *   Brand.contrast(hexA, hexB)  -> WCAG contrast ratio
 * Roles: N = main (dark), A = accent (band / borders), H = highlight (“FOR”, notice, deadline)
 */
(function () {
  'use strict';

  // ---------- colour helpers ----------
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const toHex = ([r, g, b]) => '#' + [r, g, b].map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('');
  const fromHex = hx => { const n = parseInt(String(hx).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return { h, s, l };
  }
  function hslToRgb({ h, s, l }) {
    h = ((h % 360) + 360) % 360;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  const lum = rgb => {
    const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrastRgb = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const contrast = (a, b) => contrastRgb(fromHex(a), fromHex(b));
  const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
  const WHITE = [255, 255, 255];

  // build a colour from HSL and darken it (same hue) until white text on it hits `minContrast`
  function tone(h, s, l, minContrast = 0) {
    const c = { h, s: clamp(s, 0, 1), l: clamp(l, 0.04, 0.96) };
    while (minContrast && contrastRgb(hslToRgb(c), WHITE) < minContrast && c.l > 0.05) c.l -= 0.01;
    return toHex(hslToRgb(c));
  }

  // ---------- professional building blocks ----------
  // Saturation caps keep everything “corporate”: deep mains, muted accents, metallic highlights.
  const deep  = (h, s, l = 0.2)  => tone(h, clamp(s, 0.3, 0.6), l, 10);     // main / headings
  const mid   = (h, s, l = 0.4)  => tone(h, clamp(s * 0.8, 0.3, 0.58), l, 4.5); // band colour, white text on it
  const HIGHLIGHTS = {
    gold:      () => tone(43, 0.68, 0.5),
    champagne: () => tone(40, 0.45, 0.58),
    bronze:    () => tone(28, 0.5, 0.48),
    amber:     () => tone(36, 0.72, 0.52),
  };
  const NEUTRAL_MAINS = {
    navy:     () => tone(215, 0.52, 0.2, 10),
    charcoal: h => tone(h, 0.1, 0.17, 12),
    ink:      () => tone(225, 0.35, 0.13, 12),
    forest:   () => tone(155, 0.4, 0.17, 10),
  };
  const NEUTRAL_ACCENTS = {
    slate:  () => tone(208, 0.24, 0.4, 4.5),
    steel:  () => tone(196, 0.36, 0.38, 4.5),
    teal:   () => tone(184, 0.45, 0.34, 4.5),
    stone:  () => tone(30, 0.08, 0.4, 4.5),
  };

  // ---------- logo analysis (small k-means on downscaled pixels) ----------
  function samplePixels(img) {
    const max = 96, sc = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
    const k = document.createElement('canvas'); k.width = w; k.height = h;
    const x = k.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, px = [];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) continue;
      px.push([d[i], d[i + 1], d[i + 2]]);
    }
    return px;
  }
  function kmeans(px, k) {
    if (!px.length) return [];
    const sorted = px.slice().sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    let cent = [];
    for (let i = 0; i < k; i++) cent.push(sorted[Math.floor((i + 0.5) * sorted.length / k)].slice());
    const assign = new Array(px.length).fill(0);
    for (let it = 0; it < 12; it++) {
      const sum = cent.map(() => [0, 0, 0, 0]);
      px.forEach((p, i) => {
        let best = 0, bd = Infinity;
        cent.forEach((c, j) => { const dd = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (dd < bd) { bd = dd; best = j; } });
        assign[i] = best; const s = sum[best]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
      });
      cent = sum.map((s, j) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cent[j]);
    }
    const counts = cent.map(() => 0); assign.forEach(a => counts[a]++);
    return cent.map((c, j) => ({ rgb: c, weight: counts[j] / px.length, ...rgbToHsl(c) }))
      .filter(c => c.weight > 0.01).sort((a, b) => b.weight - a.weight);
  }

  function analyse(img) {
    const clusters = kmeans(samplePixels(img), 6);
    const palette = clusters.map(c => toHex(c.rgb));
    const chroma = clusters.filter(c => c.s >= 0.25 && c.l > 0.1 && c.l < 0.92);
    if (!chroma.length) return { palette, base: { h: 215, s: 0.45, l: 0.3 }, second: null, mono: true };
    // brand colour = most prominent saturated colour
    const base = chroma[0];
    // gold / yellow in a logo is treated as a highlight, not a second brand colour
    const second = chroma.find(c => c !== base && hueDist(c.h, base.h) >= 30 && !(c.h > 35 && c.h < 65)) || null;
    const logoGold = chroma.find(c => c !== base && c.h > 35 && c.h < 65) || null;
    return { palette, base: { h: base.h, s: base.s, l: base.l }, second: second && { h: second.h, s: second.s, l: second.l }, logoGold: !!logoGold, mono: false };
  }
  function analyseColor(hex) {
    const c = rgbToHsl(fromHex(hex));
    return { palette: [], base: c, second: null, mono: c.s < 0.15 };
  }

  // ---------- curated schemes ----------
  function schemes(info) {
    const { h, s } = info.base, out = [];
    const add = (name, N, A, H) => { if (!out.some(o => o.N === N && o.A === A && o.H === H)) out.push({ name, N, A, H }); };
    const nearNavy = hueDist(h, 215) < 30;

    add('Signature', deep(h, s), mid(h, s), HIGHLIGHTS.gold());
    add(nearNavy ? 'Ink & brand' : 'Navy & brand', nearNavy ? NEUTRAL_MAINS.ink() : NEUTRAL_MAINS.navy(), mid(h, s), HIGHLIGHTS.gold());
    add('Charcoal', NEUTRAL_MAINS.charcoal(h), mid(h, s, 0.38), HIGHLIGHTS.champagne());
    add('Slate', deep(h, s), NEUTRAL_ACCENTS.slate(), HIGHLIGHTS.gold());
    add('Editorial', nearNavy ? NEUTRAL_MAINS.charcoal(h) : NEUTRAL_MAINS.navy(), NEUTRAL_ACCENTS.slate(), tone(h, clamp(s, 0.45, 0.7), 0.46));
    if (info.second) add('Logo duo', deep(h, s), mid(info.second.h, info.second.s), HIGHLIGHTS.gold());
    else add('Tonal', deep(h, s, 0.16), mid(h, s * 0.65, 0.36), HIGHLIGHTS.bronze());
    return out;
  }

  // ---------- random (still professional) variations ----------
  function shuffle(info, n = 6, avoid = []) {
    const { h, s } = info.base, sec = info.second;
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const jitter = (v, d) => v + (Math.random() * 2 - 1) * d;
    const mains = [
      () => deep(jitter(h, 6), s, jitter(0.2, 0.04)),
      () => deep(jitter(h, 6), s, 0.15),
      NEUTRAL_MAINS.navy, NEUTRAL_MAINS.ink, () => NEUTRAL_MAINS.charcoal(h), NEUTRAL_MAINS.forest,
    ];
    const accents = [
      () => mid(jitter(h, 8), s, jitter(0.4, 0.05)),
      () => mid(h, s * 0.6, 0.36),
      () => mid(h + 20, s), () => mid(h - 20, s),
      NEUTRAL_ACCENTS.slate, NEUTRAL_ACCENTS.steel, NEUTRAL_ACCENTS.teal, NEUTRAL_ACCENTS.stone,
    ];
    if (sec) accents.push(() => mid(sec.h, sec.s), () => mid(sec.h, sec.s, 0.34));
    const highs = [...Object.values(HIGHLIGHTS), () => tone(h, clamp(s, 0.35, 0.55), 0.55)];
    const seen = new Set(avoid.map(o => o.N + o.A + o.H)), out = [];
    for (let tries = 0; out.length < n && tries < 400; tries++) {
      const N = pick(mains)(), A = pick(accents)(), H = pick(highs)();
      const hN = rgbToHsl(fromHex(N)), hA = rgbToHsl(fromHex(A)), hH = rgbToHsl(fromHex(H));
      // rules: accent must read as distinct from main; highlight must not clash with accent
      if (Math.abs(hA.l - hN.l) < 0.1) continue;
      if (hueDist(hH.h, hA.h) < 18 && hA.s > 0.3 && hH.h !== hA.h) continue;
      if (hN.s < 0.15 && hA.s < 0.15) continue; // too grey overall
      const key = N + A + H; if (seen.has(key)) continue;
      seen.add(key); out.push({ name: 'Variation', N, A, H });
    }
    return out;
  }

  function fromImage(img) {
    const info = analyse(img), sc = schemes(info)[0];
    return { N: sc.N, A: sc.A, H: sc.H, palette: info.palette };
  }

  window.Brand = { analyse, analyseColor, schemes, shuffle, fromImage, contrast, toHex, fromHex };
})();
