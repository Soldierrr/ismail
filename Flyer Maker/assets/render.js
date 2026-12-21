/* render.js — draws the flyer onto a canvas.
 * Exposes: Flyer.render(state, imgs, outCanvas) -> { height, warnings:[...] }
 */
(function () {
  'use strict';

  // roundRect polyfill for older browsers
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
      this.closePath();
    };
  }

  const W = 1080, MAXH = 5000;
  const BC = s => `800 ${s}px "Barlow Condensed",Impact,sans-serif`;
  const IN = (w, s) => `${w} ${s}px Inter,Arial,sans-serif`;
  const LO = s => `700 ${s}px Lora,Georgia,serif`;

  // ---------- helpers ----------
  const mix = (hex, p, t = 0) => `rgb(${Brand.fromHex(hex).map(x => Math.round(x + (t - x) * p))})`;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  function wrap(c, text, w) {
    const out = []; let line = '';
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (c.measureText(next).width > w && line) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
    return out;
  }
  function ellipsize(c, text, w) {
    if (c.measureText(text).width <= w) return text;
    let t = text;
    while (t.length && c.measureText(t + '…').width > w) t = t.slice(0, -1);
    return t.trimEnd() + '…';
  }
  // shrink a single line until it fits; returns {size, text, cut}
  function fitLine(c, text, font, maxW, start, min) {
    let s = start;
    for (; s > min; s--) { c.font = font(s); if (c.measureText(text).width <= maxW) break; }
    c.font = font(s);
    const fitted = ellipsize(c, text, maxW);
    return { size: s, text: fitted, cut: fitted !== text };
  }
  // shrink a paragraph until it fits in maxLines; returns {size, lines, cut}
  function fitLines(c, text, font, maxW, maxLines, start, min) {
    let s = start, L = [];
    for (; s >= min; s--) {
      c.font = font(s); L = wrap(c, text, maxW).map(l => ellipsize(c, l, maxW));
      if (L.length <= maxLines) return { size: s, lines: L, cut: false };
    }
    s = min; c.font = font(s);
    L = L.slice(0, maxLines);
    L[maxLines - 1] = ellipsize(c, L[maxLines - 1] + '…', maxW);
    return { size: s, lines: L, cut: true };
  }
  // draw image to fit inside box (contain); returns drawn width
  function fitImage(c, im, x, y, w, h) {
    const s = Math.min(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
    c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    return iw;
  }
  // draw image to fill box, cropping the overflow (cover) — keeps proportions
  function coverImage(c, im, x, y, w, h) {
    const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
    c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
  }

  function feeIconType(label) {
    const s = String(label || '').toLowerCase();
    if (/process|review|submi|handl|assess|screen/.test(s)) return 'fee-process';
    if (/publi|print|apc|article|journal|issue/.test(s)) return 'fee-pub';
    return 'fee-card';
  }

  function icon(c, type, x, y, N, r = 42, A = N, H = N) {
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    const k = r / 42;
    if (type.startsWith('fee-') || type === 'clock') {
      // minimal tinted rounded-square badge
      const sz = 78 * k, rad = 20 * k;
      c.fillStyle = type === 'clock' ? mix(H, 0.74, 255) : mix(N, 0.91, 255);
      rr(c, x - sz / 2, y - sz / 2, sz, sz, rad); c.fill();
      c.strokeStyle = type === 'clock' ? H : mix(N, 0.78, 255);
      c.lineWidth = 2 * k; c.stroke();
      c.strokeStyle = N; c.fillStyle = N; c.lineWidth = 3 * k;
      if (type === 'fee-process') {
        // minimal manuscript/receipt with accent checkmark
        c.beginPath();
        c.moveTo(x - 14 * k, y - 19 * k); c.lineTo(x + 6 * k, y - 19 * k);
        c.lineTo(x + 15 * k, y - 10 * k); c.lineTo(x + 15 * k, y + 19 * k);
        c.lineTo(x - 14 * k, y + 19 * k); c.closePath(); c.stroke();
        c.beginPath(); c.moveTo(x + 6 * k, y - 19 * k); c.lineTo(x + 6 * k, y - 10 * k); c.lineTo(x + 15 * k, y - 10 * k); c.stroke();
        c.lineWidth = 2.6 * k;
        c.beginPath(); c.moveTo(x - 7 * k, y - 4 * k); c.lineTo(x + 5 * k, y - 4 * k); c.stroke();
        c.beginPath(); c.moveTo(x - 7 * k, y + 3 * k); c.lineTo(x + 1 * k, y + 3 * k); c.stroke();
        // small accent check
        c.strokeStyle = A; c.lineWidth = 3 * k;
        c.beginPath(); c.moveTo(x - 6 * k, y + 11 * k); c.lineTo(x - 2 * k, y + 15 * k); c.lineTo(x + 7 * k, y + 7 * k); c.stroke();
      } else if (type === 'fee-pub') {
        // minimal publication seal / ribbon emblem
        c.beginPath(); c.arc(x, y - 5 * k, 14 * k, 0, Math.PI * 2); c.stroke();
        c.beginPath();
        c.moveTo(x - 8 * k, y + 8 * k); c.lineTo(x - 10 * k, y + 21 * k); c.lineTo(x, y + 16 * k);
        c.lineTo(x + 10 * k, y + 21 * k); c.lineTo(x + 8 * k, y + 8 * k); c.stroke();
        c.strokeStyle = A; c.lineWidth = 3 * k;
        c.beginPath(); c.moveTo(x - 6 * k, y - 5 * k); c.lineTo(x - 1.5 * k, y - 0.5 * k); c.lineTo(x + 7 * k, y - 9.5 * k); c.stroke();
      } else if (type === 'fee-card') {
        // minimal payment card
        rr(c, x - 20 * k, y - 14 * k, 40 * k, 28 * k, 6 * k); c.stroke();
        c.fillStyle = A; c.fillRect(x - 19 * k, y - 6 * k, 38 * k, 6 * k);
        c.fillStyle = N; rr(c, x - 13 * k, y + 5 * k, 11 * k, 4.5 * k, 2 * k); c.fill();
      } else {
        // minimal clock
        c.beginPath(); c.arc(x, y, 18 * k, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(x, y - 10 * k); c.lineTo(x, y); c.lineTo(x + 7 * k, y + 5 * k); c.stroke();
      }
      c.restore();
      return;
    }
    c.fillStyle = N; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 3.2;
    if (type === 'phone') {
      const sx = x - 44 * k, cy = y;
      c.beginPath();
      c.moveTo(sx + 30 * k, cy - 18 * k); c.lineTo(sx + 42 * k, cy - 22 * k); c.lineTo(sx + 48 * k, cy - 8 * k);
      c.lineTo(sx + 42 * k, cy - 2 * k); c.lineTo(sx + 50 * k, cy + 12 * k); c.lineTo(sx + 56 * k, cy + 8 * k);
      c.lineTo(sx + 62 * k, cy + 20 * k); c.lineTo(sx + 52 * k, cy + 28 * k);
      c.quadraticCurveTo(sx + 26 * k, cy + 20 * k, sx + 30 * k, cy - 18 * k); c.fill();
    } else if (type === 'mail') {
      c.lineWidth = 3; c.strokeRect(x - 20 * k, y - 14 * k, 40 * k, 28 * k);
      c.beginPath(); c.moveTo(x - 20 * k, y - 14 * k); c.lineTo(x, y + 2 * k); c.lineTo(x + 20 * k, y - 14 * k); c.stroke();
    }
    c.restore();
  }

  // ---------- built-in static logo matching ----------
  function matchBuiltIn(name) {
    const s = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (s === 'google scholar') return 'gs';
    if (s === 'crossref' || s === 'cross ref') return 'cr';
    return null;
  }
  function chip(c, text, x, y, h, N) {
    c.font = IN(800, h * 0.5);
    const w = c.measureText(text).width + 24;
    c.fillStyle = N; rr(c, x, y, w, h, h / 2); c.fill();
    c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(text, x + 12, y + h / 2 + 1); c.textBaseline = 'alphabetic';
    return w;
  }
  function placeholder(c, lines, cx, cy, color = '#8a96a0', size = 16) {
    c.save(); c.fillStyle = color; c.font = IN(700, size); c.textAlign = 'center';
    lines.forEach((l, i) => c.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * size * 1.3 + size * 0.35));
    c.restore();
  }

  // ---------- shared high-level components (reused by all templates) ----------
  function drawBook(c, imgs, N, x0, y0, cw, ch, opts = {}) {
    const sw = opts.sw != null ? opts.sw : Math.round(cw * 0.133);
    const sp = opts.sp != null ? opts.sp : Math.round(sw * 0.25);
    const darkBg = !!opts.darkBg;
    // soft studio floor contact shadow
    c.save();
    c.shadowColor = darkBg ? 'rgba(0,0,0,.55)' : 'rgba(0,0,0,.28)';
    c.shadowBlur = 18; c.shadowOffsetX = 0; c.shadowOffsetY = 8;
    c.fillStyle = darkBg ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.18)';
    c.beginPath();
    c.moveTo(x0 - sw + 4, y0 + ch - sp); c.lineTo(x0, y0 + ch); c.lineTo(x0 + cw - 2, y0 + ch);
    c.lineTo(x0 + cw - 2, y0 + ch + 3); c.lineTo(x0, y0 + ch + 4); c.lineTo(x0 - sw + 4, y0 + ch - sp + 3);
    c.closePath(); c.fill();
    c.restore();
    // ambient cast shadow behind book
    c.save();
    c.shadowColor = darkBg ? 'rgba(0,0,0,.48)' : 'rgba(0,0,0,.18)';
    c.shadowBlur = 28; c.shadowOffsetX = -6; c.shadowOffsetY = 14;
    c.fillStyle = N;
    c.beginPath();
    c.moveTo(x0 - sw, y0 + sp); c.lineTo(x0, y0); c.lineTo(x0 + cw, y0);
    c.lineTo(x0 + cw, y0 + ch); c.lineTo(x0, y0 + ch); c.lineTo(x0 - sw, y0 + ch - sp);
    c.closePath(); c.fill();
    c.restore();
    // solid cover-matched 3D spine
    let spineCol = N;
    if (imgs.cover) {
      if (!imgs.cover._spineColor) {
        try {
          const info = Brand.analyse(imgs.cover);
          imgs.cover._spineColor = (info.palette && info.palette[0]) || N;
        } catch (e) { imgs.cover._spineColor = N; }
      }
      spineCol = imgs.cover._spineColor;
    }
    let g = c.createLinearGradient(x0 - sw, 0, x0, 0);
    g.addColorStop(0, mix(spineCol, 0.25, 0)); g.addColorStop(0.25, spineCol);
    g.addColorStop(0.88, mix(spineCol, 0.1, 0)); g.addColorStop(1, mix(spineCol, 0.3, 0));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x0 - sw, y0 + sp); c.lineTo(x0, y0); c.lineTo(x0, y0 + ch); c.lineTo(x0 - sw, y0 + ch - sp); c.closePath(); c.fill();
    // front cover
    if (imgs.cover) coverImage(c, imgs.cover, x0, y0, cw, ch);
    else { c.fillStyle = mix(N, 0.85, 255); c.fillRect(x0, y0, cw, ch); placeholder(c, ['Upload your cover'], x0 + cw / 2, y0 + ch / 2, N, 20); }
    // hinge crease + edge finish
    g = c.createLinearGradient(x0, 0, x0 + 16, 0);
    g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(0.22, 'rgba(255,255,255,.18)');
    g.addColorStop(0.45, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x0, y0, 16, ch);
    c.strokeStyle = darkBg ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.1)'; c.lineWidth = 1;
    c.strokeRect(x0 + 0.5, y0 + 0.5, cw - 1, ch - 1);
  }

  function drawQR(c, url, x, y, boxSize, pad, warnings) {
    const inner = boxSize - pad * 2;
    if (!url) { placeholder(c, ['Add a', 'submission URL'], x + boxSize / 2, y + boxSize / 2, '#8a96a0', Math.max(12, Math.round(boxSize * 0.09))); return; }
    if (typeof window.qrcode !== 'function') {
      warnings.push('QR code library failed to load (vendor/qrcode.min.js missing?).');
      placeholder(c, ['QR code', 'unavailable'], x + boxSize / 2, y + boxSize / 2, '#c0392b', 14); return;
    }
    try {
      const q = qrcode(0, 'M'); q.addData(url); q.make();
      const n = q.getModuleCount(), cl = Math.floor(inner / n);
      if (cl < 2) throw new Error('URL is too long for a readable QR code');
      const ox = x + (boxSize - cl * n) / 2, oy = y + (boxSize - cl * n) / 2;
      c.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(ox + k * cl, oy + r * cl, cl, cl);
    } catch (e) {
      warnings.push('Could not make a QR code: ' + (e && e.message ? e.message : e));
      placeholder(c, ['QR code', 'unavailable'], x + boxSize / 2, y + boxSize / 2, '#c0392b', 14);
    }
  }

  function drawMiniIcon(c, type, cx, cy, sz, N, dark = false, accent = null) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const k = sz / 56;
    c.fillStyle = dark ? 'rgba(255,255,255,.1)' : mix(N, 0.91, 255);
    rr(c, cx - sz / 2, cy - sz / 2, sz, sz, 14 * k); c.fill();
    c.strokeStyle = dark ? 'rgba(255,255,255,.2)' : mix(N, 0.78, 255);
    c.lineWidth = 1.8 * k; c.stroke();
    c.strokeStyle = dark ? (accent || '#fff') : N; c.lineWidth = 2.6 * k;
    if (type === 'phone') {
      c.beginPath();
      c.moveTo(cx - 8 * k, cy - 11 * k); c.lineTo(cx - 2 * k, cy - 11 * k); c.lineTo(cx + 1 * k, cy - 4 * k);
      c.lineTo(cx - 3 * k, cy - 1 * k); c.quadraticCurveTo(cx - 1 * k, cy + 4 * k, cx + 4 * k, cy + 6 * k);
      c.lineTo(cx + 7 * k, cy + 2 * k); c.lineTo(cx + 12 * k, cy + 5 * k); c.lineTo(cx + 12 * k, cy + 11 * k);
      c.quadraticCurveTo(cx - 11 * k, cy + 13 * k, cx - 8 * k, cy - 11 * k); c.stroke();
    } else {
      rr(c, cx - 12 * k, cy - 9 * k, 24 * k, 18 * k, 3 * k); c.stroke();
      c.beginPath(); c.moveTo(cx - 11 * k, cy - 8 * k); c.lineTo(cx, cy + 1 * k); c.lineTo(cx + 11 * k, cy - 8 * k); c.stroke();
    }
    c.restore();
  }

  function drawIndexingStrip(c, S, imgs, x, y, w, h, N, A, opts, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const idxItems = (S.indexing || []).filter(i => String(i.name || '').trim() || imgs['idx_' + i.id]);
    const segs = [];
    if (S.idxOn && idxItems.length) segs.push('idx');
    if (S.doiOn) segs.push('doi');
    if (!segs.length) return 0;
    const bg = opts.bg !== undefined ? opts.bg : '#fff';
    const border = opts.border !== undefined ? opts.border : A;
    const borderW = opts.borderW != null ? opts.borderW : 4;
    const rad = opts.radius != null ? opts.radius : 28;
    const textCol = opts.textCol || N;
    const divCol = opts.divCol || N;
    const chipBg = opts.chipBg || N;
    if (bg) { c.fillStyle = bg; rr(c, x, y, w, h, rad); c.fill(); }
    if (border && borderW) { c.strokeStyle = border; c.lineWidth = borderW; rr(c, x, y, w, h, rad); c.stroke(); }
    const segW = w / segs.length, mid = y + h / 2, scaleH = h / 112;
    segs.forEach((sg, si) => {
      const sx = x + si * segW;
      if (si) { c.fillStyle = divCol; c.fillRect(sx - 1, y + h * 0.22, 2, h * 0.56); }
      if (sg === 'idx') {
        const label = t('idxLabel');
        const lf = Math.round(23 * scaleH);
        c.font = IN(700, lf); const lw = label ? c.measureText(label).width + 18 : 0;
        const parts = idxItems.map(it => {
          const bi = matchBuiltIn(it.name);
          const im = (bi && imgs['_' + bi]) || imgs['idx_' + it.id];
          if (im) {
            const mh = (bi === 'cr' ? 52 : 70) * scaleH, mw = 152 * scaleH;
            const s = Math.min(mw / im.width, mh / im.height);
            return { im, w: im.width * s, h: im.height * s, lightPill: !!opts.darkLogos };
          }
          c.font = IN(800, 25 * scaleH); return { name: String(it.name).trim(), w: c.measureText(String(it.name).trim()).width + 24 };
        });
        const total = lw + parts.reduce((a, p) => a + p.w + (p.lightPill ? 16 : 0), 0) + 20 * (parts.length - 1);
        const k = Math.min(1, (segW - 36) / total);
        if (k < 0.55) warnings.push('Too many indexing entries — they are drawn very small.');
        let lx = sx + (segW - total * k) / 2;
        if (label) { c.fillStyle = textCol; c.font = IN(700, lf * k); c.fillText(label, lx, mid + lf * k * 0.34); lx += lw * k; }
        parts.forEach(p => {
          if (p.im) {
            const pw = p.w * k, ph = p.h * k;
            if (p.lightPill) {
              c.fillStyle = '#fff'; rr(c, lx, mid - (ph + 14) / 2, pw + 16 * k, ph + 14, 10); c.fill();
              fitImage(c, p.im, lx + 8 * k, mid - ph / 2, pw, ph);
              lx += (p.w + 16 + 20) * k;
            } else {
              fitImage(c, p.im, lx, mid - ph / 2, pw, ph);
              lx += (p.w + 20) * k;
            }
          } else {
            chip(c, p.name, lx, mid - 25 * scaleH * k, 50 * scaleH * k, chipBg);
            lx += (p.w + 20) * k;
          }
        });
      } else {
        const dim = imgs._doi, dh = 72 * scaleH;
        const dw = dim ? Math.min(dh / dim.width, dh / dim.height) * dim.width : (c.font = IN(800, 24 * scaleH), c.measureText('DOI').width + 24);
        const txt = fitLines(c, t('doiText'), z => IN(700, z), segW - 52 - dw, 2, Math.round(23 * scaleH), 13);
        c.font = IN(700, txt.size);
        const tw = Math.max(0, ...txt.lines.map(l => c.measureText(l).width));
        let dx = sx + (segW - (dw + (tw ? 16 + tw : 0))) / 2;
        if (dim) {
          c.save(); c.beginPath(); c.arc(dx + dw / 2, mid, Math.min(dw, dh) / 2 - 1, 0, Math.PI * 2); c.clip();
          fitImage(c, dim, dx, mid - dh / 2, dw, dh);
          c.restore();
        } else chip(c, 'DOI', dx, mid - 24 * scaleH, 48 * scaleH, chipBg);
        dx += dw + 16; c.fillStyle = textCol; c.font = IN(700, txt.size);
        txt.lines.forEach((l, i) => c.fillText(l, dx, mid + (txt.lines.length === 2 ? (i ? txt.size * 1.05 : -txt.size * 0.15) : txt.size * 0.35)));
      }
    });
    return h;
  }

  function drawPill(c, text, x, y, h, bg, fg, stroke, fontSize) {
    const fs = fontSize || Math.round(h * 0.48);
    c.font = IN(800, fs);
    const w = c.measureText(text).width + h * 0.9;
    if (bg) { c.fillStyle = bg; rr(c, x, y, w, h, h / 2); c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; rr(c, x, y, w, h, h / 2); c.stroke(); }
    c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(text, x + h * 0.45, y + h / 2 + 1);
    c.textBaseline = 'alphabetic';
    return w;
  }

  function formatIssueLine(S, short = false) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const vol = t('vol') ? `${short ? 'Vol.' : 'Volume'} ${t('vol')}` : '';
    const iss = t('iss') ? `Issue ${t('iss')}` : '';
    const vi = [vol, iss].filter(Boolean).join(short ? ' · ' : ', ');
    const pm = t('pubMonth');
    return [vi, pm].filter(Boolean).join(' · ');
  }

  function formatISSN(raw) {
    return String(raw || '').trim().replace(/^issn[\s:.\-]*/i, '').trim();
  }
  // Crisp two-segment academic ISSN badge: [ ISSN | 1595-4072 ]
  function drawISSNBadge(c, raw, x, y, opts = {}) {
    const num = formatISSN(raw);
    if (!num) return 0;
    const h = opts.h || 44, rad = opts.radius || 10, maxW = opts.maxW || 310;
    const dark = !!opts.dark, N = opts.N || '#0B3C5D', H = opts.H || '#F2B01E';
    const tagFs = Math.round(h * 0.39), numFs = Math.round(h * 0.52);
    c.font = IN(800, tagFs);
    const tagW = c.measureText('ISSN').width + 24;
    const nf = fitLine(c, num.toUpperCase(), z => IN(800, z), maxW - tagW - 26, numFs, 14);
    const numW = c.measureText(nf.text).width + 26;
    const totalW = tagW + numW;
    const bx = opts.align === 'right' ? x - totalW : opts.align === 'center' ? x - totalW / 2 : x;

    c.save();
    // outer pill/box background
    c.fillStyle = dark ? 'rgba(255,255,255,.09)' : '#fff';
    rr(c, bx, y, totalW, h, rad); c.fill();
    // left solid "ISSN" tag clipped to outer shape
    c.save(); rr(c, bx, y, totalW, h, rad); c.clip();
    c.fillStyle = dark ? H : N;
    c.fillRect(bx, y, tagW, h);
    c.restore();
    // crisp outer border
    c.strokeStyle = dark ? 'rgba(255,255,255,.32)' : mix(N, 0.55, 255);
    c.lineWidth = 1.8; rr(c, bx, y, totalW, h, rad); c.stroke();
    // "ISSN" label text
    c.fillStyle = dark ? '#111' : '#fff';
    c.font = IN(800, tagFs); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('ISSN', bx + tagW / 2, y + h / 2 + 1);
    // ISSN number text
    c.fillStyle = dark ? '#fff' : N;
    c.font = IN(800, nf.size);
    c.fillText(nf.text, bx + tagW + numW / 2, y + h / 2 + 1);
    c.restore();
    return totalW;
  }

  // ---------- template registry ----------
  const TEMPLATES = {};
  const TEMPLATE_ORDER = [];
  function register(id, name, fn) {
    if (!TEMPLATES[id]) TEMPLATE_ORDER.push({ id, name });
    TEMPLATES[id] = fn;
  }

  // ---------- Classic template (original polished design + ISSN) ----------
  function renderClassic(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);

    // ===== header (grows for long titles) =====
    const logoBoxH = 120;
    let logoW = 0;
    if (imgs.logo) logoW = Math.min(150 / imgs.logo.width, logoBoxH / imgs.logo.height) * imgs.logo.width;
    const tx = imgs.logo ? 62 + logoW + 38 : 70;
    const mw = 1000 - tx;
    const title = fitLines(c, t('title'), LO, mw, 3, 46, 22);
    if (title.cut) warnings.push('Journal name is too long and was shortened.');
    const sub = t('sub') ? fitLines(c, t('sub'), LO, mw, 2, 22, 14) : { size: 0, lines: [] };
    if (sub.cut) warnings.push('Faculty / university line is too long and was shortened.');
    const tl = title.lines.length, sl = sub.lines.length;
    const textH = title.size * 0.9 + (tl - 1) * title.size * 1.14 +
      (sl ? sub.size * 1.55 + (sl - 1) * sub.size * 1.3 : 0) + (sl ? sub.size : title.size) * 0.25;
    const cardH = Math.max(160, textH + 52), bandH = 28 + cardH + 27, dy = bandH - 215;

    let g = c.createLinearGradient(0, 0, 0, bandH); g.addColorStop(0, N); g.addColorStop(1, mix(N, 0.3));
    c.fillStyle = g; c.fillRect(0, 0, W, bandH);
    c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    c.fillStyle = '#fff'; rr(c, 30, 28, 1020, cardH, 30); c.fill(); c.restore();
    if (imgs.logo) fitImage(c, imgs.logo, 62, 28 + (cardH - logoBoxH) / 2, logoW, logoBoxH);
    c.fillStyle = A; c.fillRect(tx - 14, 52, 3, cardH - 48);
    let ty = 28 + cardH / 2 - textH / 2 + title.size * 0.9;
    c.fillStyle = N; c.font = LO(title.size);
    title.lines.forEach((l, i) => { if (i) ty += title.size * 1.14; c.fillText(l, tx + 10, ty); });
    if (sl) {
      c.fillStyle = '#3b5266'; c.font = LO(sub.size);
      sub.lines.forEach((l, i) => { ty += i ? sub.size * 1.3 : sub.size * 1.55; c.fillText(l, tx + 10, ty); });
    }
    c.fillStyle = A; c.fillRect(0, bandH, W, 8);

    // ===== book (standing 3D studio mockup) + prominent two-tone ISSN badge underneath =====
    const x0 = 108, y0 = 272 + dy, cw = 330, ch = 508;
    drawBook(c, imgs, N, x0, y0, cw, ch);
    let bookBottom = y0 + ch + 40;
    if (t('issn')) {
      const py = y0 + ch + 26;
      drawISSNBadge(c, t('issn'), x0 + cw / 2 - 14, py, { align: 'center', h: 46, maxW: cw + 30, N, H });
      bookBottom = py + 62;
    }

    // ===== right column =====
    const rx = 500, rw = 540;
    let y = 296 + dy;
    let s = fitLine(c, 'CALL FOR PAPER', BC, rw, 94, 30).size, x = rx;
    [['CALL ', N], ['FOR', H], [' PAPER', N]].forEach(([txt, col]) => { c.fillStyle = col; c.fillText(txt, x, y + s * 0.78); x += c.measureText(txt).width; });
    y += s * 0.78 + 30;

    // volume / issue / publication month + badge
    const badge = t('badge').toUpperCase();
    const vt = formatIssueLine(S, false);
    let bw = 0, b1 = '', b2 = '', bf = 19;
    if (badge) {
      const words = badge.split(/\s+/), half = Math.ceil(words.length / 2);
      b1 = words.slice(0, half).join(' '); b2 = words.slice(half).join(' ');
      const maxBw = vt ? rw * 0.5 : rw;
      for (; bf > 12; bf--) { c.font = IN(800, bf); bw = 74 + Math.max(c.measureText(b1).width, c.measureText(b2).width); if (bw <= maxBw) break; }
      if (bw > maxBw) { c.font = IN(800, bf); b1 = ellipsize(c, b1, maxBw - 74); b2 = ellipsize(c, b2, maxBw - 74); bw = maxBw; warnings.push('Badge text is too long and was shortened.'); }
    }
    if (vt || badge) {
      let vs = 60, vw = 0;
      if (vt) {
        const f = fitLine(c, vt, BC, rw - (badge ? bw + 18 : 0), 60, 20); vs = f.size;
        c.fillStyle = A; c.fillText(f.text, rx, y + vs * 0.8); vw = c.measureText(f.text).width + 18;
      }
      if (badge) {
        c.fillStyle = N; rr(c, rx + vw, y + vs * 0.4 - 30, bw, 66, 18); c.fill();
        c.fillStyle = '#fff';
        const mx = rx + vw + 16, my = y + vs * 0.4 + 3;
        c.beginPath(); c.moveTo(mx, my - 8); c.lineTo(mx + 10, my - 8); c.lineTo(mx + 27, my - 20); c.lineTo(mx + 27, my + 20); c.lineTo(mx + 10, my + 8); c.lineTo(mx, my + 8); c.fill();
        c.font = IN(800, bf);
        if (b2) { c.fillText(b1, mx + 40, my - bf * 0.1); c.fillText(b2, mx + 40, my + bf * 1.05); }
        else c.fillText(b1, mx + 40, my + bf * 0.35);
      }
      y += vs + 22;
    }
    c.fillStyle = A; rr(c, rx, y, 100, 6, 3); c.fill(); y += 44;

    // paragraph (shrinks a little if long)
    if (t('para')) {
      let pf = 26, pl;
      for (; pf >= 20; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw); if (pl.length <= 9) break; }
      pf = Math.max(pf, 20); c.font = IN(500, pf); c.fillStyle = '#2B2B2B';
      pl.forEach(l => { c.fillText(l, rx, y); y += pf * 1.54; });
      y += 14;
    }

    // notice
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 22);
      const nl = wrap(c, t('nb'), rw - 110), h = 34 + (t('nt') ? 40 : 0) + nl.length * 31 + 10;
      c.fillStyle = mix(H, 0.88, 255); rr(c, rx, y, rw, h, 20); c.fill(); c.strokeStyle = H; c.lineWidth = 3.5; c.stroke();
      const iy = y + h / 2;
      c.strokeStyle = N; c.lineWidth = 2.6; c.beginPath();
      c.moveTo(rx + 22, iy - 20); c.lineTo(rx + 40, iy - 26); c.lineTo(rx + 58, iy - 20); c.lineTo(rx + 58, iy + 22); c.lineTo(rx + 40, iy + 16); c.lineTo(rx + 22, iy + 22); c.closePath();
      c.moveTo(rx + 40, iy - 26); c.lineTo(rx + 40, iy + 16); c.stroke();
      let ny = y + 34;
      if (t('nt')) { c.fillStyle = N; const f = fitLine(c, t('nt'), z => IN(800, z), rw - 100, 30, 16); c.fillText(f.text, rx + 80, ny); ny += 40; }
      c.fillStyle = '#333'; c.font = IN(500, 22); nl.forEach(l => { c.fillText(l, rx + 80, ny); ny += 31; });
      y += h;
    }

    // ===== CTA band =====
    const T = Math.max(bookBottom + 20, y + 44);
    c.fillStyle = A; c.fillRect(0, T, W, 240);
    c.fillStyle = '#fff'; rr(c, 62, T + 14, 184, 184, 18); c.fill();
    const url = t('url');
    drawQR(c, url, 62, T + 14, 184, 10, warnings);
    const onAWhite = Brand.contrast(A, '#ffffff') >= Brand.contrast(A, N);
    const bandFg = onAWhite ? '#fff' : N;
    const bandSub = onAWhite ? 'rgba(255,255,255,.92)' : mix(N, 0.35, 0);
    const bandDiv = onAWhite ? 'rgba(255,255,255,.35)' : N;
    c.fillStyle = bandFg; c.font = IN(800, 17); c.textAlign = 'center'; c.fillText('SCAN TO SUBMIT', 154, T + 224);
    c.fillStyle = bandDiv; c.fillRect(272, T + 24, 3, 192);
    if (t('cta')) { c.fillStyle = bandFg; const f = fitLine(c, t('cta'), BC, 720, 66, 24); c.fillText(f.text, 665, T + 80); }
    if (url) {
      c.fillStyle = N; rr(c, 310, T + 102, 720, 68, 34); c.fill();
      if (Brand.contrast(N, A) < 1.5) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.stroke(); }
      c.fillStyle = '#fff'; const f = fitLine(c, url, z => IN(800, z), 660, 44, 14);
      if (f.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillText(f.text, 670, T + 136 + f.size * 0.35);
    }
    if (t('tag')) { c.fillStyle = bandSub; const f = fitLine(c, t('tag'), z => IN(700, z), 720, 22, 14); c.fillText(f.text, 665, T + 206); }
    c.textAlign = 'left';

    // ===== fees & deadline (rows of up to 3) =====
    const items = (S.fees || []).filter(f => String(f.value || '').trim())
      .map(f => ({ l: String(f.label || '').trim(), v: String(f.value).trim(), ic: feeIconType(f.label) }));
    if (t('deadline')) items.push({ l: t('deadlineLabel'), v: t('deadline'), ic: 'clock', hl: true });
    let ey = T + 240;
    for (let r = 0; r < items.length; r += 3) {
      const row = items.slice(r, r + 3), fy = ey + (r ? 20 : 28), iw = 1020 / row.length;
      c.fillStyle = '#fff'; rr(c, 30, fy, 1020, 146, 30); c.fill(); c.strokeStyle = A; c.lineWidth = 4; c.stroke();
      row.forEach((it, i) => {
        const ix = 30 + i * iw;
        if (it.hl) { c.fillStyle = mix(H, 0.82, 255); rr(c, ix + 8, fy + 10, iw - 16, 126, 22); c.fill(); c.strokeStyle = H; c.lineWidth = 3.5; c.stroke(); }
        if (i) { c.fillStyle = N; c.fillRect(ix - 1, fy + 24, 3, 98); }
        const val = fitLine(c, it.v, z => IN(800, z), iw - 140, row.length > 2 ? 42 : 50, 18);
        const lab = it.l ? fitLine(c, it.l, z => IN(700, z), iw - 140, 27, 14) : null;
        c.font = IN(800, val.size); let tw = c.measureText(val.text).width;
        if (lab) { c.font = IN(700, lab.size); tw = Math.max(tw, c.measureText(lab.text).width); }
        const sx = ix + (iw - (102 + tw)) / 2;
        icon(c, it.ic, sx + 42, fy + 73, N, 42, A, H);
        c.fillStyle = N;
        if (lab) { c.font = IN(700, lab.size); c.fillText(lab.text, sx + 102, fy + 66); c.font = IN(800, val.size); c.fillText(val.text, sx + 102, fy + 66 + val.size * 0.95); }
        else { c.font = IN(800, val.size); c.fillText(val.text, sx + 102, fy + 73 + val.size * 0.35); }
      });
      ey = fy + 146;
    }

    // ===== indexing / DOI strip =====
    const idxH = drawIndexingStrip(c, S, imgs, 30, ey + 24, 1020, 112, N, A, {}, warnings);
    if (idxH) ey += 24 + idxH;

    // ===== contact footer (editorial layout) =====
    const contacts = (S.contacts || []).filter(p => ['name', 'role', 'phone', 'email'].some(k => String(p[k] || '').trim()));
    const fo = ey + 26, fh = t('fh');
    const drawMiniIcon = (type, cx, cy, sz) => {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      const k = sz / 56;
      c.fillStyle = mix(N, 0.91, 255); rr(c, cx - sz / 2, cy - sz / 2, sz, sz, 14 * k); c.fill();
      c.strokeStyle = mix(N, 0.78, 255); c.lineWidth = 1.8 * k; c.stroke();
      c.strokeStyle = N; c.lineWidth = 2.6 * k;
      if (type === 'phone') {
        c.beginPath();
        c.moveTo(cx - 8 * k, cy - 11 * k); c.lineTo(cx - 2 * k, cy - 11 * k); c.lineTo(cx + 1 * k, cy - 4 * k);
        c.lineTo(cx - 3 * k, cy - 1 * k); c.quadraticCurveTo(cx - 1 * k, cy + 4 * k, cx + 4 * k, cy + 6 * k);
        c.lineTo(cx + 7 * k, cy + 2 * k); c.lineTo(cx + 12 * k, cy + 5 * k); c.lineTo(cx + 12 * k, cy + 11 * k);
        c.quadraticCurveTo(cx - 11 * k, cy + 13 * k, cx - 8 * k, cy - 11 * k); c.stroke();
      } else {
        rr(c, cx - 12 * k, cy - 9 * k, 24 * k, 18 * k, 3 * k); c.stroke();
        c.beginPath(); c.moveTo(cx - 11 * k, cy - 8 * k); c.lineTo(cx, cy + 1 * k); c.lineTo(cx + 11 * k, cy - 8 * k); c.stroke();
      }
      c.restore();
    };

    const headH = fh ? 58 : 22;
    let footCardH = 0;
    const isSplit = contacts.length === 1 && (String(contacts[0].name || '').trim() || String(contacts[0].role || '').trim()) && (String(contacts[0].phone || '').trim() || String(contacts[0].email || '').trim());
    if (contacts.length === 1) {
      const p = contacts[0], both = String(p.phone || '').trim() && String(p.email || '').trim();
      footCardH = isSplit ? (both ? 148 : 118) : 118;
    } else if (contacts.length > 1) {
      const rows = Math.ceil(contacts.length / 2);
      footCardH = rows * 144 + (rows - 1) * 16;
    }
    const footH = Math.max(150, headH + footCardH + (contacts.length ? 30 : 20));
    let Ht = Math.ceil(fo + footH);
    if (Ht > MAXH) { warnings.push('Flyer is very long and was cut off at the bottom — try shortening the text.'); Ht = MAXH; }
    g = c.createLinearGradient(0, fo, 0, fo + footH); g.addColorStop(0, mix(N, 0.94, 255)); g.addColorStop(1, mix(N, 0.87, 255));
    c.fillStyle = g; c.fillRect(0, fo, W, footH);
    c.fillStyle = mix(A, 0.55, 255); c.fillRect(0, fo, W, 3);

    if (fh) {
      const f = fitLine(c, fh.toUpperCase(), z => IN(800, z), 740, 20, 13);
      const tw = c.measureText(f.text).width, hy = fo + 36;
      const lineW = Math.max(40, (980 - tw - 44) / 2);
      c.fillStyle = mix(N, 0.72, 255);
      c.fillRect(W / 2 - tw / 2 - 22 - lineW, hy - 1, lineW, 2);
      c.fillRect(W / 2 + tw / 2 + 22, hy - 1, lineW, 2);
      c.fillStyle = N; c.textAlign = 'center'; c.font = IN(800, f.size);
      c.fillText(f.text, W / 2, hy + f.size * 0.35); c.textAlign = 'left';
    }

    const cy0 = fo + headH;
    if (contacts.length === 1) {
      const p = contacts[0], name = String(p.name || '').trim(), role = String(p.role || '').trim();
      const phone = String(p.phone || '').trim(), email = String(p.email || '').trim();
      c.fillStyle = '#fff'; rr(c, 30, cy0, 1020, footCardH, 24); c.fill();
      c.strokeStyle = mix(N, 0.8, 255); c.lineWidth = 2; c.stroke();
      const midY = cy0 + footCardH / 2;
      if (isSplit) {
        // Left: identity (Name + Role with crisp vertical accent rule)
        const leftW = 470, lx = 64;
        const nf = name ? fitLine(c, name, z => IN(800, z), leftW - 24, 33, 18) : null;
        const rf = role ? fitLine(c, role, z => IN(700, z), leftW - 24, 21, 14) : null;
        const idH = (nf ? nf.size * 1.15 : 0) + (rf ? rf.size * 1.35 : 0) + (nf && rf ? 6 : 0);
        c.fillStyle = A; rr(c, lx, midY - idH / 2 - 2, 5, idH + 4, 3); c.fill();
        let iy = midY - idH / 2;
        if (nf) { c.fillStyle = N; c.font = IN(800, nf.size); c.fillText(nf.text, lx + 20, iy + nf.size * 0.88); iy += nf.size * 1.15 + 6; }
        if (rf) { c.fillStyle = A; c.font = IN(700, rf.size); c.fillText(rf.text, lx + 20, iy + rf.size * 0.88); }
        // Center divider
        c.fillStyle = mix(N, 0.82, 255); c.fillRect(558, cy0 + 22, 2, footCardH - 44);
        // Right: phone / email with minimal tinted square icons
        const rx2 = 592, rightW = 428;
        const reach = [];
        if (phone) reach.push({ ic: 'phone', f: fitLine(c, phone, z => IN(800, z), rightW - 72, 31, 18) });
        if (email) reach.push({ ic: 'mail', f: fitLine(c, email, z => IN(700, z), rightW - 72, 24, 14) });
        const step = reach.length > 1 ? 58 : 0, startY = midY - (reach.length - 1) * step / 2;
        reach.forEach((it, idx) => {
          const ry = startY + idx * step;
          drawMiniIcon(it.ic, rx2 + 26, ry, 48);
          c.fillStyle = N; c.font = it.ic === 'phone' ? IN(800, it.f.size) : IN(700, it.f.size);
          c.fillText(it.f.text, rx2 + 64, ry + it.f.size * 0.35);
        });
      } else {
        // Only identity or only phone/email — clean centered single block
        const lines = [];
        if (name) lines.push({ f: fitLine(c, name, z => IN(800, z), 860, 34, 18), col: N, w: 800 });
        if (role) lines.push({ f: fitLine(c, role, z => IN(700, z), 860, 22, 14), col: A, w: 700 });
        if (phone) lines.push({ f: fitLine(c, phone, z => IN(800, z), 860, 32, 18), col: N, w: 800 });
        if (email) lines.push({ f: fitLine(c, email, z => IN(700, z), 860, 25, 14), col: '#2B2B2B', w: 700 });
        const th = lines.reduce((a, l) => a + l.f.size * 1.32, 0);
        let ly = midY - th / 2;
        c.textAlign = 'center';
        lines.forEach(l => { c.fillStyle = l.col; c.font = IN(l.w, l.f.size); c.fillText(l.f.text, W / 2, ly + l.f.size * 0.9); ly += l.f.size * 1.32; });
        c.textAlign = 'left';
      }
    } else if (contacts.length > 1) {
      // Multi-contact: clean 2-column cards
      for (let i = 0; i < contacts.length; i += 2) {
        const row = contacts.slice(i, i + 2), ry = cy0 + (i / 2) * 160, cw2 = row.length === 1 ? 1020 : 500;
        row.forEach((p, ci) => {
          const cx0 = 30 + ci * 520, name = String(p.name || '').trim(), role = String(p.role || '').trim();
          const phone = String(p.phone || '').trim(), email = String(p.email || '').trim();
          c.fillStyle = '#fff'; rr(c, cx0, ry, cw2, 144, 22); c.fill();
          c.strokeStyle = mix(N, 0.8, 255); c.lineWidth = 2; c.stroke();
          c.fillStyle = A; rr(c, cx0 + 22, ry + 22, 4, 100, 2); c.fill();
          let ly = ry + 24;
          const mw2 = cw2 - 58;
          if (name) { const f = fitLine(c, name, z => IN(800, z), mw2, 26, 16); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, cx0 + 38, ly + f.size * 0.85); ly += f.size * 1.2 + 2; }
          if (role) { const f = fitLine(c, role, z => IN(700, z), mw2, 18, 13); c.fillStyle = A; c.font = IN(700, f.size); c.fillText(f.text, cx0 + 38, ly + f.size * 0.85); ly += f.size * 1.25 + 4; }
          if (phone) { const f = fitLine(c, phone, z => IN(700, z), mw2, 22, 14); c.fillStyle = '#2B2B2B'; c.font = IN(700, f.size); c.fillText(f.text, cx0 + 38, ly + f.size * 0.85); ly += f.size * 1.2; }
          if (email) { const f = fitLine(c, email, z => IN(600, z), mw2, 18, 12); c.fillStyle = '#556575'; c.font = IN(600, f.size); c.fillText(f.text, cx0 + 38, ly + f.size * 0.85); }
        });
      }
    }

    return Ht;
  }

  register('classic', 'Classic', renderClassic);

  function render(S, imgs, out) {
    const warnings = [];
    const A4_H = 1528;
    const isSquare = S.size === 'square';
    const cv = document.createElement('canvas'); cv.width = W; cv.height = isSquare ? W : MAXH;
    const c = cv.getContext('2d');
    if (isSquare && typeof window.Flyer.renderSquare === 'function') {
      window.Flyer.renderSquare(c, S, imgs, warnings);
      out.width = W; out.height = W;
      out.getContext('2d').drawImage(cv, 0, 0);
      return { height: W, warnings };
    }
    const fn = TEMPLATES[S.template] || TEMPLATES.classic;
    // Let each template size tightly to its own content (no surplus blank footer space)
    const rawH = Math.min(MAXH, Math.max(800, Math.ceil(fn(c, S, imgs, warnings, 0) || A4_H)));
    out.width = W; out.height = rawH;
    out.getContext('2d').drawImage(cv, 0, 0);
    return { height: rawH, warnings };
  }

  window.Flyer = {
    render,
    register,
    renderSquare: null,
    list: () => TEMPLATE_ORDER.slice(),
    helpers: { W, MAXH, BC, IN, LO, mix, rr, wrap, ellipsize, fitLine, fitLines, fitImage, coverImage, feeIconType, icon, chip, placeholder, matchBuiltIn, drawBook, drawQR, drawMiniIcon, drawIndexingStrip, drawPill, drawISSNBadge, formatIssueLine },
  };
})();
