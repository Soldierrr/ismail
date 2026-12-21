/* templates.js — 5 additional professional Call-for-Papers layouts.
 * Registers: editorial, executive, magazine, split, midnight
 */
(function () {
  'use strict';
  const {
    W, MAXH, BC, IN, LO, mix, rr, wrap, fitLine, fitLines, fitImage,
    feeIconType, icon, chip, matchBuiltIn, drawBook, drawQR, drawMiniIcon, drawIndexingStrip, drawPill, drawISSNBadge, formatIssueLine
  } = Flyer.helpers;

  // dark-background minimal fee icon
  function darkFeeIcon(c, type, x, y, sz, H) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const k = sz / 78;
    c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, x - sz / 2, y - sz / 2, sz, sz, 18 * k); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2 * k; c.stroke();
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 3 * k;
    if (type === 'fee-process') {
      c.beginPath();
      c.moveTo(x - 14 * k, y - 19 * k); c.lineTo(x + 6 * k, y - 19 * k);
      c.lineTo(x + 15 * k, y - 10 * k); c.lineTo(x + 15 * k, y + 19 * k);
      c.lineTo(x - 14 * k, y + 19 * k); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(x + 6 * k, y - 19 * k); c.lineTo(x + 6 * k, y - 10 * k); c.lineTo(x + 15 * k, y - 10 * k); c.stroke();
      c.strokeStyle = H; c.beginPath(); c.moveTo(x - 6 * k, y + 8 * k); c.lineTo(x - 2 * k, y + 12 * k); c.lineTo(x + 7 * k, y + 4 * k); c.stroke();
    } else if (type === 'fee-pub') {
      c.beginPath(); c.arc(x, y - 5 * k, 14 * k, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x - 8 * k, y + 8 * k); c.lineTo(x - 10 * k, y + 21 * k); c.lineTo(x, y + 16 * k);
      c.lineTo(x + 10 * k, y + 21 * k); c.lineTo(x + 8 * k, y + 8 * k); c.stroke();
      c.strokeStyle = H; c.beginPath(); c.moveTo(x - 6 * k, y - 5 * k); c.lineTo(x - 1.5 * k, y - 0.5 * k); c.lineTo(x + 7 * k, y - 9.5 * k); c.stroke();
    } else {
      rr(c, x - 20 * k, y - 14 * k, 40 * k, 28 * k, 6 * k); c.stroke();
      c.fillStyle = H; c.fillRect(x - 19 * k, y - 6 * k, 38 * k, 6 * k);
    }
    c.restore();
  }

  function getFees(S) {
    return (S.fees || []).filter(f => String(f.value || '').trim())
      .map(f => ({ l: String(f.label || '').replace(/:\s*$/, '').trim(), v: String(f.value).trim(), ic: feeIconType(f.label) }));
  }
  function getContacts(S) {
    return (S.contacts || []).filter(p => ['name', 'role', 'phone', 'email'].some(k => String(p[k] || '').trim()));
  }

  // Reusable clean contact columns (works on both light & dark backgrounds)
  function drawContactsGrid(c, contacts, x, y, w, N, A, H, dark) {
    if (!contacts.length) return y;
    const cols = contacts.length > 1 ? 2 : 1, gap = 28, colW = (w - (cols - 1) * gap) / cols;
    let curY = y;
    for (let i = 0; i < contacts.length; i += cols) {
      const row = contacts.slice(i, i + cols);
      let rowH = 0;
      row.forEach((p, ci) => {
        const cx = x + ci * (colW + gap), name = String(p.name || '').trim(), role = String(p.role || '').trim();
        const phone = String(p.phone || '').trim(), email = String(p.email || '').trim();
        let ly = curY;
        if (name) {
          const f = fitLine(c, name, z => IN(800, z), colW, 32, 18);
          c.fillStyle = dark ? '#fff' : N; c.font = IN(800, f.size); c.fillText(f.text, cx, ly + f.size * 0.85);
          ly += f.size * 1.25;
        }
        if (role) {
          const f = fitLine(c, role, z => IN(600, z), colW, 23, 15);
          c.fillStyle = dark ? 'rgba(255,255,255,.78)' : '#5d7183'; c.font = IN(600, f.size); c.fillText(f.text, cx, ly + f.size * 0.85);
          ly += f.size * 1.35;
        }
        if (phone) {
          drawMiniIcon(c, 'phone', cx + 17, ly + 17, 34, N, dark, H);
          const f = fitLine(c, phone, z => IN(800, z), colW - 46, 27, 16);
          c.fillStyle = dark ? '#fff' : N; c.font = IN(800, f.size); c.fillText(f.text, cx + 44, ly + 17 + f.size * 0.35);
          ly += 42;
        }
        if (email) {
          drawMiniIcon(c, 'mail', cx + 17, ly + 16, 34, N, dark, H);
          const f = fitLine(c, email, z => IN(600, z), colW - 46, 22, 14);
          c.fillStyle = dark ? 'rgba(255,255,255,.88)' : '#3b5266'; c.font = IN(600, f.size); c.fillText(f.text, cx + 44, ly + 16 + f.size * 0.35);
          ly += 38;
        }
        rowH = Math.max(rowH, ly - curY);
      });
      curY += rowH + 20;
    }
    return curY;
  }

  // =========================================================================
  // 1. EDITORIAL LIGHT (Template 1)
  // =========================================================================
  function renderEditorial(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 68, innerW = W - pad * 2;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);

    // Top masthead: logo + university/faculty + prominent ISSN badge right
    let y = 48, lx = pad;
    let issnW = 0;
    if (t('issn')) {
      issnW = drawISSNBadge(c, t('issn'), W - pad, y + 14, { align: 'right', h: 44, maxW: 310, N, H }) + 22;
    }
    if (imgs.logo) { lx += fitImage(c, imgs.logo, pad, y, 76, 72) + 22; }
    if (t('sub')) {
      const f = fitLines(c, t('sub').toUpperCase(), z => IN(700, z), innerW - (lx - pad) - issnW, 2, 18, 12);
      c.fillStyle = N; c.font = IN(700, f.size);
      const th = f.lines.length * f.size * 1.3;
      let sy = y + 36 - th / 2 + f.size * 0.85;
      f.lines.forEach(l => { c.fillText(l, lx, sy); sy += f.size * 1.3; });
    }
    y += 90;
    c.fillStyle = N; c.fillRect(pad, y, innerW, 2.5); y += 36;

    // Eyebrow: CALL FOR PAPER + horizontal rule
    c.fillStyle = A; c.font = IN(800, 21);
    const cfp = 'CALL FOR PAPER';
    c.fillText(cfp, pad, y);
    const cfpW = c.measureText(cfp).width;
    c.fillStyle = mix(N, 0.72, 255); c.fillRect(pad + cfpW + 22, y - 7, innerW - cfpW - 22, 1.5);
    y += 26;

    // Big serif journal title
    const title = fitLines(c, t('title'), LO, innerW, 3, 66, 30);
    if (title.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = N; c.font = LO(title.size);
    title.lines.forEach(l => { y += title.size * 1.12; c.fillText(l, pad, y); });
    y += 32;

    // Metadata strip: Volume/Issue/Month + badge + deadline pill
    let mx = pad;
    const vt = formatIssueLine(S, false);
    if (vt) {
      const f = fitLine(c, vt, z => IN(800, z), 480, 30, 18);
      c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, mx, y + 29);
      mx += c.measureText(f.text).width + 18;
    }
    if (t('badge')) mx += drawPill(c, t('badge').toUpperCase(), mx, y, 40, N, '#fff', null, 16) + 12;
    if (t('deadline')) {
      const dlText = `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`;
      if (mx + 220 > W - pad) { y += 48; mx = pad; }
      drawPill(c, dlText, mx, y, 40, '#fff', N, H, 16);
    }
    y += 68;

    // Two-column body: Book left, info right
    const bookX = pad + 44, bookW = 340, bookH = 496;
    drawBook(c, imgs, N, bookX, y, bookW, bookH);

    const rx = pad + 432, rw = innerW - 432;
    let ry = y + 6;
    if (t('para')) {
      let pf = 25, pl;
      for (; pf >= 19; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw); if (pl.length <= 7) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 19));
      pl.forEach(l => { ry += pf * 1.48; c.fillText(l, rx, ry); });
      ry += 28;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      const nt = t('nt'), nb = t('nb');
      c.font = IN(500, 21); const nl = nb ? wrap(c, nb, rw - 24) : [];
      const nh = (nt ? 34 : 0) + nl.length * 30 + 10;
      c.fillStyle = H; rr(c, rx, ry, 5, nh, 3); c.fill();
      let ny = ry + 24;
      if (nt) { const f = fitLine(c, nt, z => IN(800, z), rw - 24, 24, 16); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, rx + 20, ny); ny += 34; }
      c.fillStyle = '#333'; c.font = IN(500, 21); nl.forEach(l => { c.fillText(l, rx + 20, ny); ny += 30; });
      ry += nh + 28;
    }
    const fees = getFees(S);
    if (fees.length) {
      c.fillStyle = mix(N, 0.85, 255); c.fillRect(rx, ry, rw, 1.5); ry += 12;
      fees.forEach(f => {
        icon(c, f.ic, rx + 28, ry + 34, N, 29, A, H);
        const val = fitLine(c, f.v, z => IN(800, z), rw * 0.44, 34, 18);
        const vw = c.measureText(val.text).width;
        c.fillStyle = N; c.font = IN(800, val.size); c.textAlign = 'right';
        c.fillText(val.text, rx + rw, ry + 34 + val.size * 0.35); c.textAlign = 'left';
        const lab = fitLine(c, f.l, z => IN(600, z), rw - vw - 86, 21, 14);
        c.fillStyle = '#3b5266'; c.font = IN(600, lab.size);
        c.fillText(lab.text, rx + 70, ry + 34 + lab.size * 0.35);
        ry += 78;
        c.fillStyle = mix(N, 0.88, 255); c.fillRect(rx, ry - 8, rw, 1.5);
      });
    }

    y = Math.max(y + bookH + 42, ry + 26);

    // Indexing & DOI strip
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 102, N, A, { border: N, borderW: 2.2, radius: 22 }, warnings);
    if (idxH) y += idxH + 34;

    // QR + Submission URL row
    const url = t('url');
    c.fillStyle = '#fff'; rr(c, pad, y, 146, 146, 14); c.fill();
    c.strokeStyle = mix(N, 0.82, 255); c.lineWidth = 2; c.stroke();
    drawQR(c, url, pad, y, 146, 10, warnings);
    const sx = pad + 178, sw2 = innerW - 178;
    const ctaLine = (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase() + '  ·  SCAN OR VISIT';
    const cf = fitLine(c, ctaLine, z => IN(800, z), sw2, 16, 12);
    c.fillStyle = A; c.font = IN(800, cf.size); c.fillText(cf.text, sx, y + 34);
    if (url) {
      const uf = fitLine(c, url, z => IN(800, z), sw2, 44, 16);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = N; c.font = IN(800, uf.size); c.fillText(uf.text, sx, y + 86);
    }
    if (t('tag')) {
      const tf = fitLine(c, t('tag'), z => IN(500, z), sw2, 20, 13);
      c.fillStyle = '#4a5c6c'; c.font = IN(500, tf.size); c.fillText(tf.text, sx, y + 124);
    }
    y += 174;

    // Footer
    c.fillStyle = N; c.fillRect(pad, y, innerW, 2.5); y += 30;
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad, y); y += 22; }
    y = drawContactsGrid(c, getContacts(S), pad, y, innerW, N, A, H, false);
    return y + 36;
  }

  // =========================================================================
  // 2. EXECUTIVE DARK (Template 2)
  // =========================================================================
  function renderExecutive(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 64, innerW = W - pad * 2;
    const bgDark1 = mix(N, 0.35, 0), bgDark2 = mix(N, 0.62, 0);
    let g = c.createLinearGradient(0, 0, W, 1800);
    g.addColorStop(0, bgDark1); g.addColorStop(0.5, mix(N, 0.45, 0)); g.addColorStop(1, bgDark2);
    c.fillStyle = g; c.fillRect(0, 0, W, MAXH);
    // subtle top glow
    g = c.createRadialGradient(260, 140, 20, 260, 140, 560);
    g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, 760);

    // Top header: white logo badge + university line + prominent ISSN badge right
    let y = 48, lx = pad, issnW = 0;
    if (t('issn')) {
      issnW = drawISSNBadge(c, t('issn'), W - pad, y + 20, { align: 'right', h: 46, maxW: 310, dark: true, N, H }) + 22;
    }
    if (imgs.logo) {
      c.fillStyle = '#fff'; rr(c, pad, y, 86, 86, 18); c.fill();
      fitImage(c, imgs.logo, pad + 8, y + 8, 70, 70);
      lx += 108;
    }
    if (t('sub')) {
      const f = fitLines(c, t('sub').toUpperCase(), z => IN(700, z), innerW - (lx - pad) - issnW, 2, 19, 13);
      c.fillStyle = 'rgba(255,255,255,.88)'; c.font = IN(700, f.size);
      const th = f.lines.length * f.size * 1.3;
      let sy = y + 43 - th / 2 + f.size * 0.85;
      f.lines.forEach(l => { c.fillText(l, lx, sy); sy += f.size * 1.3; });
    }
    y += 116;

    // Huge CALL FOR PAPER
    const cfSize = fitLine(c, 'CALL FOR PAPER', BC, innerW, 120, 44).size;
    let cx = pad;
    [['CALL ', '#fff'], ['FOR', H], [' PAPER', '#fff']].forEach(([txt, col]) => {
      c.fillStyle = col; c.font = BC(cfSize); c.fillText(txt, cx, y + cfSize * 0.82); cx += c.measureText(txt).width;
    });
    y += cfSize * 0.82 + 24;

    // Volume/Issue/Month + gold badge + deadline pill
    let mx = pad;
    const vt = formatIssueLine(S, false);
    if (vt) {
      const f = fitLine(c, vt, z => IN(800, z), 460, 31, 18);
      c.fillStyle = mix(A, 0.55, 255); c.font = IN(800, f.size); c.fillText(f.text, mx, y + 29);
      mx += c.measureText(f.text).width + 18;
    }
    if (t('badge')) mx += drawPill(c, t('badge').toUpperCase(), mx, y, 40, H, '#111', null, 16) + 12;
    if (t('deadline')) {
      if (mx + 220 > W - pad) { y += 48; mx = pad; }
      drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, mx, y, 40, 'rgba(255,255,255,.06)', '#fff', H, 16);
    }
    y += 66;

    // Serif journal title in white
    const title = fitLines(c, t('title'), LO, innerW, 2, 42, 22);
    if (title.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = '#fff'; c.font = LO(title.size);
    title.lines.forEach(l => { y += title.size * 1.15; c.fillText(l, pad, y); });
    y += 34;

    // Two-column body: Book left + glass cards right
    const bookX = pad + 42, bookW = 330, bookH = 486;
    drawBook(c, imgs, N, bookX, y, bookW, bookH, { darkBg: true });
    const bookBot = y + bookH + 34;

    const rx = pad + 408, rw = innerW - 408;
    let ry = y;
    const glass = (gx, gy, gw, gh, stroke, fill) => {
      c.fillStyle = fill || 'rgba(255,255,255,.07)'; rr(c, gx, gy, gw, gh, 20); c.fill();
      c.strokeStyle = stroke || 'rgba(255,255,255,.18)'; c.lineWidth = 1.6; c.stroke();
    };
    if (t('para')) {
      let pf = 21, pl;
      for (; pf >= 16; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw - 48); if (pl.length <= 6) break; }
      const ph = pl.length * pf * 1.48 + 38;
      glass(rx, ry, rw, ph);
      c.fillStyle = 'rgba(255,255,255,.92)'; c.font = IN(500, Math.max(pf, 16));
      let py = ry + 20; pl.forEach(l => { py += pf * 1.45; c.fillText(l, rx + 24, py); });
      ry += ph + 16;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 18); const nl = t('nb') ? wrap(c, t('nb'), rw - 48) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 26 + 34;
      glass(rx, ry, rw, nh, H, 'rgba(242,176,30,.08)');
      let ny = ry + 34;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), rw - 48, 22, 15); c.fillStyle = H; c.font = IN(800, f.size); c.fillText(f.text, rx + 24, ny); ny += 30; }
      c.fillStyle = 'rgba(255,255,255,.88)'; c.font = IN(500, 18); nl.forEach(l => { c.fillText(l, rx + 24, ny); ny += 26; });
      ry += nh + 16;
    }
    getFees(S).forEach(f => {
      glass(rx, ry, rw, 84);
      darkFeeIcon(c, f.ic, rx + 46, ry + 42, 54, H);
      const lab = fitLine(c, f.l, z => IN(600, z), rw - 110, 18, 13);
      c.fillStyle = 'rgba(255,255,255,.72)'; c.font = IN(600, lab.size); c.fillText(lab.text, rx + 88, ry + 32);
      const val = fitLine(c, f.v, z => IN(800, z), rw - 110, 32, 18);
      c.fillStyle = '#fff'; c.font = IN(800, val.size); c.fillText(val.text, rx + 88, ry + 66);
      ry += 98;
    });

    y = Math.max(bookBot, ry + 16);

    // Crisp white Indexing & DOI pill
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 96, N, A, { bg: '#fff', border: null, borderW: 0, radius: 26, divCol: mix(N, 0.8, 255) }, warnings);
    if (idxH) y += idxH + 22;

    // Crisp white QR + Submission URL card
    const url = t('url');
    c.fillStyle = '#fff'; rr(c, pad, y, innerW, 166, 26); c.fill();
    drawQR(c, url, pad + 26, y + 17, 132, 8, warnings);
    const ux = pad + 184, uw = innerW - 210;
    if (url) {
      const uf = fitLine(c, url, z => IN(800, z), uw, 44, 16);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = N; c.font = IN(800, uf.size); c.fillText(uf.text, ux, y + 78);
    }
    if (t('tag')) {
      const tf = fitLine(c, t('tag'), z => IN(500, z), uw, 21, 13);
      c.fillStyle = '#4a5c6c'; c.font = IN(500, tf.size); c.fillText(tf.text, ux, y + 116);
    }
    y += 190;

    // Glass contact card at bottom
    const contacts = getContacts(S);
    if (contacts.length || t('fh')) {
      const startY = y;
      // measure by drawing onto temp or computing height cleanly
      const rows = Math.max(1, Math.ceil(contacts.length / 2));
      const estH = (t('fh') ? 44 : 16) + (contacts.length ? rows * 116 : 20) + 22;
      glass(pad, startY, innerW, estH);
      let fy = startY + 34;
      if (t('fh')) { c.fillStyle = H; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad + 28, fy); fy += 24; }
      const endY = drawContactsGrid(c, contacts, pad + 28, fy, innerW - 56, N, A, H, true);
      y = Math.max(startY + estH, endY) + 34;
    }
    return y + 16;
  }

  // =========================================================================
  // 3. MAGAZINE LIGHT (Template 3 — Book on Right)
  // =========================================================================
  function renderMagazine(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 68, innerW = W - pad * 2;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);

    // Header: logo + serif title/sub + prominent ISSN badge on right
    let y = 48, lx = pad, issnW = 0;
    if (t('issn')) {
      issnW = drawISSNBadge(c, t('issn'), W - pad, y + 12, { align: 'right', h: 44, maxW: 300, N, H }) + 20;
    }
    if (imgs.logo) lx += fitImage(c, imgs.logo, pad, y, 68, 68) + 18;
    const hw = innerW - (lx - pad) - issnW;
    const tf = fitLines(c, t('title'), LO, hw, 2, 38, 22);
    if (tf.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = N; c.font = LO(tf.size);
    let hy = y + tf.size * 0.9;
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.12; c.fillText(l, lx, hy); });
    if (t('sub')) {
      const sf = fitLine(c, t('sub'), z => IN(500, z), hw, 20, 14);
      c.fillStyle = '#5d7183'; c.font = IN(500, sf.size); c.fillText(sf.text, lx, hy + 26);
      hy += 36;
    }
    y = Math.max(y + 84, hy + 16);
    c.fillStyle = N; c.fillRect(pad, y, innerW, 2); y += 26;

    // Metadata bar: Volume/Issue/Month + badge left, Deadline right
    let mx = pad;
    const vt = formatIssueLine(S, false);
    if (vt) {
      const f = fitLine(c, vt, z => IN(800, z), 440, 29, 18);
      c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, mx, y + 28);
      mx += c.measureText(f.text).width + 16;
    }
    if (t('badge')) drawPill(c, t('badge').toUpperCase(), mx, y, 38, N, '#fff', null, 15);
    if (t('deadline')) {
      const dlText = `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`;
      c.font = IN(700, 16);
      const dw = c.measureText(dlText).width + 34;
      drawPill(c, dlText, W - pad - dw, y, 38, mix(H, 0.9, 255), N, H, 16);
    }
    y += 66;

    // Giant editorial CALL FOR PAPER banner
    const cf = fitLine(c, 'CALL FOR PAPER', LO, innerW, 102, 42);
    c.fillStyle = N; c.font = LO(cf.size); c.fillText(cf.text, pad, y + cf.size * 0.85);
    y += cf.size * 0.85 + 24;
    c.fillStyle = mix(N, 0.88, 255); c.fillRect(pad, y, innerW, 1.5); y += 38;

    // Reversed 2-column body: text/notice/fees LEFT, book RIGHT
    const leftW = 524, bookW = 342, bookH = 504, bookX = W - pad - bookW;
    drawBook(c, imgs, N, bookX, y, bookW, bookH);

    let ly = y;
    if (t('para')) {
      let pf = 24, pl;
      for (; pf >= 19; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), leftW); if (pl.length <= 7) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 19));
      pl.forEach(l => { ly += pf * 1.48; c.fillText(l, pad, ly); });
      ly += 30;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 20); const nl = t('nb') ? wrap(c, t('nb'), leftW - 44) : [];
      const nh = (t('nt') ? 34 : 0) + nl.length * 29 + 38;
      c.fillStyle = mix(N, 0.96, 255); rr(c, pad, ly, leftW, nh, 12); c.fill();
      c.fillStyle = H; rr(c, pad, ly, 5, nh, 3); c.fill();
      let ny = ly + 36;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), leftW - 44, 23, 16); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, pad + 22, ny); ny += 32; }
      c.fillStyle = '#3b5266'; c.font = IN(500, 20); nl.forEach(l => { c.fillText(l, pad + 22, ny); ny += 29; });
      ly += nh + 26;
    }
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 16, fw = (leftW - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = pad + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, ly, fw, 104, 14); c.fill();
          c.strokeStyle = mix(N, 0.86, 255); c.lineWidth = 1.5; c.stroke();
          icon(c, f.ic, fx + 36, ly + 52, N, 28, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 84, 18, 13);
          c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 72, ly + 40);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 84, 30, 17);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 72, ly + 78);
        });
        ly += 120;
      }
    }

    y = Math.max(y + bookH + 44, ly + 24);

    // Submission row: URL left, framed QR right
    c.fillStyle = N; c.fillRect(pad, y, innerW, 2); y += 30;
    const url = t('url'), qrW = 248, qrH = 136;
    c.fillStyle = '#fff'; rr(c, W - pad - qrW, y, qrW, qrH, 16); c.fill();
    c.strokeStyle = mix(N, 0.84, 255); c.lineWidth = 1.8; c.stroke();
    drawQR(c, url, W - pad - qrW + 14, y + 12, 112, 6, warnings);
    c.fillStyle = N; c.font = IN(800, 15);
    c.fillText('SCAN TO', W - pad - qrW + 140, y + 60);
    c.fillText('SUBMIT', W - pad - qrW + 140, y + 82);

    const uw = innerW - qrW - 28;
    const ctaF = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 16, 12);
    c.fillStyle = H; c.font = IN(800, ctaF.size); c.fillText(ctaF.text, pad, y + 28);
    if (url) {
      const uf = fitLine(c, url, LO, uw, 46, 18);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = N; c.font = LO(uf.size); c.fillText(uf.text, pad, y + 84);
    }
    if (t('tag')) {
      const tf = fitLine(c, t('tag'), z => IN(500, z), uw, 20, 13);
      c.fillStyle = '#4a5c6c'; c.font = IN(500, tf.size); c.fillText(tf.text, pad, y + 120);
    }
    y += qrH + 28;

    // Indexing & DOI strip
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 92, N, A, { bg: '#fff', border: mix(N, 0.86, 255), borderW: 1.5, radius: 14, divCol: mix(N, 0.82, 255) }, warnings);
    if (idxH) y += idxH + 30;

    // Contacts footer
    if (t('fh')) { c.fillStyle = '#5d7183'; c.font = IN(800, 15); c.fillText(t('fh').toUpperCase(), pad, y); y += 22; }
    y = drawContactsGrid(c, getContacts(S), pad, y, innerW, N, A, H, false);
    return y + 32;
  }

  // =========================================================================
  // 4. SPLIT HERO BANNER (Template 4 / 5 — Overlapping Book)
  // =========================================================================
  function renderSplitHero(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 68, innerW = W - pad * 2;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);

    // Dark top hero band
    const heroH = 478;
    let g = c.createLinearGradient(0, 0, W, heroH);
    g.addColorStop(0, mix(N, 0.2, 0)); g.addColorStop(1, N);
    c.fillStyle = g; c.fillRect(0, 0, W, heroH);

    // Header inside dark hero
    let y = 44, lx = pad, issnW = 0;
    if (t('issn')) {
      issnW = drawISSNBadge(c, t('issn'), W - pad, y + 10, { align: 'right', h: 44, maxW: 300, dark: true, N, H }) + 20;
    }
    if (imgs.logo) {
      c.fillStyle = '#fff'; rr(c, pad, y, 64, 64, 14); c.fill();
      fitImage(c, imgs.logo, pad + 6, y + 6, 52, 52);
      lx += 82;
    }
    const hw = innerW - (lx - pad) - issnW;
    const tf = fitLines(c, t('title'), LO, hw, 2, 32, 18);
    if (tf.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = '#fff'; c.font = LO(tf.size);
    let hy = y + tf.size * 0.88;
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.1; c.fillText(l, lx, hy); });
    if (t('sub')) {
      const sf = fitLine(c, t('sub'), z => IN(500, z), hw, 17, 12);
      c.fillStyle = 'rgba(255,255,255,.78)'; c.font = IN(500, sf.size); c.fillText(sf.text, lx, hy + 22);
    }
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(pad, 134, innerW, 1.5);

    // Metadata row inside hero
    let mx = pad, my = 162;
    const vt = formatIssueLine(S, false);
    if (vt) {
      const f = fitLine(c, vt, z => IN(800, z), 380, 27, 17);
      c.fillStyle = '#fff'; c.font = IN(800, f.size); c.fillText(f.text, mx, my + 27);
      mx += c.measureText(f.text).width + 16;
    }
    if (t('badge')) mx += drawPill(c, t('badge').toUpperCase(), mx, my, 36, A, '#fff', null, 15) + 12;
    if (t('deadline')) drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, mx, my, 36, 'rgba(255,255,255,.06)', H, H, 15);

    // Bold 2-line CALL FOR / PAPER on left of hero
    c.fillStyle = '#fff';
    c.font = IN(800, 96); c.fillText('CALL FOR', pad, 322);
    c.fillText('PAPER', pad, 418);

    // Overlapping standing 3D book on the right (starts inside hero, crosses into white body!)
    const bookW = 290, bookH = 420, bookX = W - pad - bookW, bookY = 216;
    drawBook(c, imgs, N, bookX, bookY, bookW, bookH);

    // Paragraph on white body, left of the overlapping book
    const leftW = bookX - pad - 68;
    let py = heroH + 42;
    if (t('para')) {
      let pf = 22, pl;
      for (; pf >= 17; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), leftW); if (pl.length <= 6) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 17));
      pl.forEach(l => { py += pf * 1.48; c.fillText(l, pad, py); });
    }
    y = Math.max(bookY + bookH + 46, py + 40);

    // Full-width left-accented notice card
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 20); const nl = t('nb') ? wrap(c, t('nb'), innerW - 56) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 29 + 38;
      c.fillStyle = mix(N, 0.96, 255); rr(c, pad, y, innerW, nh, 14); c.fill();
      c.fillStyle = A; rr(c, pad, y, 6, nh, 3); c.fill();
      let ny = y + 36;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), innerW - 56, 23, 15); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, pad + 28, ny); ny += 32; }
      c.fillStyle = '#3b5266'; c.font = IN(500, 20); nl.forEach(l => { c.fillText(l, pad + 28, ny); ny += 29; });
      y += nh + 28;
    }

    // Side-by-side fee cards
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 20, fw = (innerW - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = pad + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, y, fw, 92, 16); c.fill();
          c.strokeStyle = mix(N, 0.85, 255); c.lineWidth = 1.8; c.stroke();
          icon(c, f.ic, fx + 44, y + 46, N, 27, A, H);
          const txt = `${f.l}  ${f.v}`;
          const tf2 = fitLine(c, txt, z => IN(800, z), fw - 102, 26, 15);
          c.fillStyle = N; c.font = IN(800, tf2.size); c.fillText(tf2.text, fx + 84, y + 46 + tf2.size * 0.35);
        });
        y += 110;
      }
      y += 14;
    }

    // Soft-tinted Submission card (URL left, white QR card right)
    const url = t('url'), subH = 166;
    c.fillStyle = mix(N, 0.95, 255); rr(c, pad, y, innerW, subH, 20); c.fill();
    const qrW = 248, qrH = 128;
    c.fillStyle = '#fff'; rr(c, W - pad - qrW - 20, y + 19, qrW, qrH, 14); c.fill();
    c.strokeStyle = mix(N, 0.86, 255); c.lineWidth = 1.5; c.stroke();
    drawQR(c, url, W - pad - qrW - 8, y + 27, 112, 6, warnings);
    c.fillStyle = N; c.font = IN(800, 15);
    c.fillText('SCAN TO', W - pad - qrW + 118, y + 76);
    c.fillText('SUBMIT', W - pad - qrW + 118, y + 98);

    const uw = innerW - qrW - 76;
    const ctaF = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 16, 12);
    c.fillStyle = A; c.font = IN(800, ctaF.size); c.fillText(ctaF.text, pad + 28, y + 44);
    if (url) {
      const uf = fitLine(c, url, z => IN(800, z), uw, 44, 16);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = N; c.font = IN(800, uf.size); c.fillText(uf.text, pad + 28, y + 98);
    }
    if (t('tag')) {
      const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13);
      c.fillStyle = '#4a5c6c'; c.font = IN(500, tf2.size); c.fillText(tf2.text, pad + 28, y + 134);
    }
    y += subH + 26;

    // Borderless Indexing & DOI strip
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 92, N, A, { bg: null, border: null, borderW: 0, divCol: mix(N, 0.82, 255) }, warnings);
    if (idxH) y += idxH + 24;

    // Dark footer band
    const contacts = getContacts(S);
    const fo = y, rows = Math.max(1, Math.ceil(contacts.length / 2));
    const footH = (t('fh') ? 46 : 20) + (contacts.length ? rows * 114 : 24) + 28;
    c.fillStyle = N; c.fillRect(0, fo, W, footH);
    let fy = fo + 38;
    if (t('fh')) { c.fillStyle = H; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad, fy); fy += 24; }
    const endY = drawContactsGrid(c, contacts, pad, fy, innerW, N, A, H, true);
    return Math.max(fo + footH, endY + 26);
  }

  // =========================================================================
  // 5. MIDNIGHT LUXURY (Template 6 — Framed Dark, Book on Right)
  // =========================================================================
  function renderMidnight(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 64, innerW = W - pad * 2;
    let g = c.createLinearGradient(0, 0, W, 1800);
    g.addColorStop(0, mix(N, 0.45, 0)); g.addColorStop(1, mix(N, 0.68, 0));
    c.fillStyle = g; c.fillRect(0, 0, W, MAXH);

    const frame = (fx, fy, fw, fh, rad = 18) => {
      c.fillStyle = 'rgba(255,255,255,.05)'; rr(c, fx, fy, fw, fh, rad); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.5; c.stroke();
    };

    // Framed header bar (logo + journal title + university + prominent ISSN badge right)
    let y = 44;
    frame(pad, y, innerW, 102, 18);
    let lx = pad + 24, issnW = 0;
    if (t('issn')) {
      issnW = drawISSNBadge(c, t('issn'), W - pad - 24, y + 29, { align: 'right', h: 44, maxW: 290, dark: true, N, H }) + 20;
    }
    if (imgs.logo) {
      c.fillStyle = '#fff'; rr(c, lx, y + 18, 66, 66, 14); c.fill();
      fitImage(c, imgs.logo, lx + 6, y + 24, 54, 54);
      lx += 86;
    }
    const hw = innerW - (lx - pad) - 24 - issnW;
    const tf = fitLines(c, t('title'), LO, hw, 2, 34, 18);
    if (tf.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = '#fff'; c.font = LO(tf.size);
    let hy = y + 36 + (tf.lines.length === 1 ? 10 : 0);
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.1; c.fillText(l, lx, hy); });
    if (t('sub')) {
      const sf = fitLine(c, t('sub'), z => IN(500, z), hw, 17, 12);
      c.fillStyle = 'rgba(255,255,255,.74)'; c.font = IN(500, sf.size); c.fillText(sf.text, lx, hy + 24);
    }
    y += 136;

    // 2-column hero: Metadata + 2-line CALL FOR / PAPERS + deadline + paragraph LEFT, Book RIGHT
    const bookW = 304, bookH = 442, bookX = W - pad - bookW, leftW = bookX - pad - 56;
    drawBook(c, imgs, N, bookX, y + 6, bookW, bookH, { darkBg: true });

    let ly = y, mx = pad;
    const vt = formatIssueLine(S, false);
    if (vt) {
      const f = fitLine(c, vt, z => IN(800, z), 360, 27, 17);
      c.fillStyle = '#fff'; c.font = IN(800, f.size); c.fillText(f.text, mx, ly + 27);
      mx += c.measureText(f.text).width + 14;
    }
    if (t('badge')) drawPill(c, t('badge').toUpperCase(), mx, ly, 38, H, '#111', null, 15);
    ly += 56;

    c.font = IN(800, 102);
    c.fillStyle = '#fff'; c.fillText('CALL FOR', pad, ly + 84);
    c.fillStyle = H; c.fillText('PAPER', pad, ly + 178);
    ly += 204;

    if (t('deadline')) {
      drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, pad, ly, 40, 'rgba(255,255,255,.07)', H, 'rgba(255,255,255,.22)', 17);
      ly += 58;
    }
    if (t('para')) {
      let pf = 23, pl;
      for (; pf >= 18; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), leftW); if (pl.length <= 6) break; }
      c.fillStyle = 'rgba(255,255,255,.88)'; c.font = IN(500, Math.max(pf, 18));
      pl.forEach(l => { ly += pf * 1.48; c.fillText(l, pad, ly); });
    }
    y = Math.max(y + bookH + 42, ly + 36);

    // Full-width glass notice card
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 19); const nl = t('nb') ? wrap(c, t('nb'), innerW - 56) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 28 + 38;
      frame(pad, y, innerW, nh, 18);
      let ny = y + 36;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), innerW - 56, 22, 15); c.fillStyle = H; c.font = IN(800, f.size); c.fillText(f.text, pad + 28, ny); ny += 30; }
      c.fillStyle = 'rgba(255,255,255,.84)'; c.font = IN(500, 19); nl.forEach(l => { c.fillText(l, pad + 28, ny); ny += 28; });
      y += nh + 24;
    }

    // Side-by-side glass fee cards
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 20, fw = (innerW - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = pad + ci * (fw + fGap);
          frame(fx, y, fw, 92, 16);
          darkFeeIcon(c, f.ic, fx + 44, y + 46, 52, H);
          const tf2 = fitLine(c, `${f.l}  ${f.v}`, z => IN(800, z), fw - 102, 26, 15);
          c.fillStyle = '#fff'; c.font = IN(800, tf2.size); c.fillText(tf2.text, fx + 84, y + 46 + tf2.size * 0.35);
        });
        y += 110;
      }
      y += 14;
    }

    // Framed Submission card (URL left, white QR card right)
    const url = t('url'), subH = 166;
    frame(pad, y, innerW, subH, 20);
    const qrW = 248, qrH = 128;
    c.fillStyle = '#fff'; rr(c, W - pad - qrW - 20, y + 19, qrW, qrH, 14); c.fill();
    drawQR(c, url, W - pad - qrW - 8, y + 27, 112, 6, warnings);
    c.fillStyle = N; c.font = IN(800, 15);
    c.fillText('SCAN TO', W - pad - qrW + 118, y + 76);
    c.fillText('SUBMIT', W - pad - qrW + 118, y + 98);

    const uw = innerW - qrW - 76;
    const ctaF = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 16, 12);
    c.fillStyle = H; c.font = IN(800, ctaF.size); c.fillText(ctaF.text, pad + 28, y + 44);
    if (url) {
      const uf = fitLine(c, url, LO, uw, 44, 16);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = '#fff'; c.font = LO(uf.size); c.fillText(uf.text, pad + 28, y + 98);
    }
    if (t('tag')) {
      const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13);
      c.fillStyle = 'rgba(255,255,255,.72)'; c.font = IN(500, tf2.size); c.fillText(tf2.text, pad + 28, y + 134);
    }
    y += subH + 24;

    // Framed dark Indexing & DOI strip (official logos sit on crisp mini white pills)
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 96, N, A, {
      bg: 'rgba(255,255,255,.05)', border: 'rgba(255,255,255,.16)', borderW: 1.5, radius: 16,
      textCol: 'rgba(255,255,255,.9)', divCol: 'rgba(255,255,255,.18)', chipBg: A, darkLogos: true
    }, warnings);
    if (idxH) y += idxH + 30;

    // Footer
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(pad, y, innerW, 1.5); y += 30;
    if (t('fh')) { c.fillStyle = H; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad, y); }
    y += 24;
    y = drawContactsGrid(c, getContacts(S), pad, y, innerW, N, A, H, true);
    return y + 32;
  }

  // Compact crisp white Indexing & DOI card designed specifically for dark side panels
  function drawSidebarIndexing(c, S, imgs, x, y, w, N, A) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const idxItems = (S.indexing || []).filter(i => String(i.name || '').trim() || imgs['idx_' + i.id]);
    const showIdx = S.idxOn && idxItems.length > 0;
    const showDoi = !!S.doiOn;
    if (!showIdx && !showDoi) return 0;

    const padX = 20, innerW = w - padX * 2;
    const idxBlockH = showIdx ? 104 : 0;
    const doiBlockH = showDoi ? 72 : 0;
    const cardH = 18 + idxBlockH + (showIdx && showDoi ? 18 : 0) + doiBlockH + 16;

    c.fillStyle = '#fff'; rr(c, x, y, w, cardH, 18); c.fill();
    let cy = y + 18;
    if (showIdx) {
      const label = (t('idxLabel') || 'Indexed in').toUpperCase();
      c.fillStyle = A; c.font = IN(800, 13); c.textAlign = 'center';
      c.fillText(label, x + w / 2, cy + 12); c.textAlign = 'left';
      cy += 24;
      const parts = idxItems.map(it => {
        const bi = matchBuiltIn(it.name);
        const im = (bi && imgs['_' + bi]) || imgs['idx_' + it.id];
        if (im) {
          const mh = bi === 'cr' ? 42 : 58, mw = 128;
          const s = Math.min(mw / im.width, mh / im.height);
          return { im, w: im.width * s, h: im.height * s };
        }
        c.font = IN(800, 16); return { name: String(it.name).trim(), w: c.measureText(String(it.name).trim()).width + 20 };
      });
      const total = parts.reduce((a, p) => a + p.w, 0) + 16 * (parts.length - 1);
      const k = Math.min(1, innerW / total);
      let lx = x + (w - total * k) / 2;
      const midY = cy + 34;
      parts.forEach(p => {
        if (p.im) fitImage(c, p.im, lx, midY - (p.h * k) / 2, p.w * k, p.h * k);
        else chip(c, p.name, lx, midY - 17 * k, 34 * k, N);
        lx += (p.w + 16) * k;
      });
      cy = y + 18 + idxBlockH;
    }
    if (showIdx && showDoi) {
      c.fillStyle = mix(N, 0.88, 255); c.fillRect(x + padX, cy + 8, innerW, 1.5);
      cy += 18;
    }
    if (showDoi) {
      const dim = imgs._doi, dh = 52;
      const dw = dim ? Math.min(dh / dim.width, dh / dim.height) * dim.width : 54;
      const txt = fitLines(c, t('doiText') || 'Unique DOI for every paper', z => IN(700, z), innerW - dw - 14, 2, 17, 12);
      c.font = IN(700, txt.size);
      const tw = Math.max(0, ...txt.lines.map(l => c.measureText(l).width));
      let dx = x + (w - (dw + 14 + tw)) / 2;
      const midY = cy + doiBlockH / 2;
      if (dim) {
        c.save(); c.beginPath(); c.arc(dx + dw / 2, midY, Math.min(dw, dh) / 2 - 1, 0, Math.PI * 2); c.clip();
        fitImage(c, dim, dx, midY - dh / 2, dw, dh); c.restore();
      } else chip(c, 'DOI', dx, midY - 18, 36, N);
      dx += dw + 14; c.fillStyle = N; c.font = IN(700, txt.size);
      txt.lines.forEach((l, i) => c.fillText(l, dx, midY + (txt.lines.length === 2 ? (i ? txt.size * 0.95 : -txt.size * 0.2) : txt.size * 0.35)));
    }
    return cardH;
  }

  // =========================================================================
  // 6. SIDEBAR MODERN (Uploaded 1 — Dark Left Panel w/ Indexing & QR, Crisp Right)
  // =========================================================================
  function renderSidebarModern(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH;
    const sideW = 392, rx = sideW + 52, rw = W - rx - 48;

    // White canvas + dark left sidebar (drawn full MAXH, cropped at Ht)
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);
    const g = c.createLinearGradient(0, 0, 0, 1750);
    g.addColorStop(0, mix(N, 0.12, 0)); g.addColorStop(1, mix(N, 0.36, 0));
    c.fillStyle = g; c.fillRect(0, 0, sideW, MAXH);

    // ===== RIGHT MAIN COLUMN =====
    let ry = 56;
    c.fillStyle = A; c.font = IN(800, 21); c.fillText('CALL FOR PAPER', rx, ry); ry += 20;

    const title = fitLines(c, t('title'), LO, rw, 3, 46, 26);
    if (title.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = N; c.font = LO(title.size);
    title.lines.forEach(l => { ry += title.size * 1.14; c.fillText(l, rx, ry); });
    ry += 14;

    if (t('sub')) {
      const sf = fitLines(c, t('sub').toUpperCase(), z => IN(700, z), rw, 2, 18, 13);
      c.fillStyle = '#5d7183'; c.font = IN(700, sf.size);
      sf.lines.forEach(l => { ry += sf.size * 1.35; c.fillText(l, rx, ry); });
      ry += 16;
    }
    if (t('issn')) {
      drawISSNBadge(c, t('issn'), rx, ry, { align: 'left', h: 44, maxW: 320, N, H });
      ry += 60;
    }

    // Bold condensed Vol. X · Issue Y · Month
    const vt = formatIssueLine(S, true);
    if (vt) {
      const vf = fitLine(c, vt, BC, rw, 66, 30);
      c.fillStyle = A; c.font = BC(vf.size); c.fillText(vf.text, rx, ry + vf.size * 0.8);
      ry += vf.size * 0.8 + 18;
    }

    // Badges row (SUBMISSIONS OPEN + Deadline)
    let bx = rx;
    if (t('badge')) bx += drawPill(c, t('badge').toUpperCase(), bx, ry, 40, N, '#fff', null, 16) + 12;
    if (t('deadline')) drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, bx, ry, 40, '#fff', N, H, 16);
    if (t('badge') || t('deadline')) ry += 58;
    c.fillStyle = H; rr(c, rx, ry, 72, 5, 3); c.fill(); ry += 30;

    // Paragraph
    if (t('para')) {
      let pf = 22, pl;
      for (; pf >= 17; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw); if (pl.length <= 7) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 17));
      pl.forEach(l => { ry += pf * 1.48; c.fillText(l, rx, ry); });
      ry += 26;
    }

    // Warm highlighted notice card
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 19); const nl = t('nb') ? wrap(c, t('nb'), rw - 44) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 27 + 34;
      c.fillStyle = mix(H, 0.86, 255); rr(c, rx, ry, rw, nh, 16); c.fill();
      c.strokeStyle = H; c.lineWidth = 2; c.stroke();
      let ny = ry + 34;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), rw - 44, 21, 14); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, rx + 22, ny); ny += 30; }
      c.fillStyle = '#333'; c.font = IN(500, 19); nl.forEach(l => { c.fillText(l, rx + 22, ny); ny += 27; });
      ry += nh + 26;
    }

    // Side-by-side fee cards
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 16, fw = (rw - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = rx + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, ry, fw, 94, 18); c.fill();
          c.strokeStyle = A; c.lineWidth = 2.2; c.stroke();
          icon(c, f.ic, fx + 38, ry + 47, N, 27, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 86, 16, 12);
          c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 74, ry + 36);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 86, 29, 16);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 74, ry + 72);
        });
        ry += 112;
      }
      ry += 10;
    }

    // Bold dark URL pill + tagline
    const url = t('url');
    if (url) {
      c.fillStyle = N; rr(c, rx, ry, rw, 72, 36); c.fill();
      const uf = fitLine(c, url, z => IN(800, z), rw - 52, 40, 16);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = '#fff'; c.font = IN(800, uf.size); c.textAlign = 'center';
      c.fillText(uf.text, rx + rw / 2, ry + 36 + uf.size * 0.35); c.textAlign = 'left';
      ry += 92;
    }
    if (t('tag')) {
      const tf = fitLine(c, t('tag'), z => IN(600, z), rw, 19, 13);
      c.fillStyle = '#4a5c6c'; c.font = IN(600, tf.size); c.textAlign = 'center';
      c.fillText(tf.text, rx + rw / 2, ry + 10); c.textAlign = 'left';
      ry += 40;
    }

    // Right column contact footer
    ry += 16;
    c.fillStyle = mix(N, 0.85, 255); c.fillRect(rx, ry, rw, 1.5); ry += 32;
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 15); c.fillText(t('fh').toUpperCase(), rx, ry); ry += 22; }
    ry = drawContactsGrid(c, getContacts(S), rx, ry, rw, N, A, H, false);

    // ===== LEFT DARK SIDEBAR =====
    let sy = 50;
    if (imgs.logo) {
      c.fillStyle = '#fff'; rr(c, (sideW - 116) / 2, sy, 116, 116, 24); c.fill();
      fitImage(c, imgs.logo, (sideW - 116) / 2 + 12, sy + 12, 92, 92);
      sy += 152;
    }
    const bookW = 264, bookH = 384, bookX = (sideW - bookW) / 2 + 12;
    drawBook(c, imgs, N, bookX, sy, bookW, bookH, { darkBg: true });
    sy += bookH + 44;

    // Indexing & DOI cleanly housed in the sidebar!
    const sideCardW = sideW - 56;
    const idxH = drawSidebarIndexing(c, S, imgs, 28, sy, sideCardW, N, A);
    if (idxH) sy += idxH + 34;

    // Compute final height so QR card sits neatly anchored at the bottom of the sidebar
    const qrBoxW = 224, qrBoxH = 248;
    const Ht = Math.max(minH, ry + 36, sy + qrBoxH + 46);
    const qrY = Ht - qrBoxH - 44, qrX = (sideW - qrBoxW) / 2;
    c.fillStyle = '#fff'; rr(c, qrX, qrY, qrBoxW, qrBoxH, 22); c.fill();
    drawQR(c, url, qrX + 18, qrY + 16, 188, 8, warnings);
    c.fillStyle = N; c.font = IN(800, 16); c.textAlign = 'center';
    c.fillText('SCAN TO SUBMIT', sideW / 2, qrY + 228); c.textAlign = 'left';

    return Ht;
  }

  // =========================================================================
  // 7. SIDEBAR EDITORIAL (Uploaded 2 — Classic Serif Dark Left Sidebar)
  // =========================================================================
  function renderSidebarEditorial(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH;
    const sideW = 382, rx = sideW + 54, rw = W - rx - 50;

    c.fillStyle = '#FAFAFB'; c.fillRect(0, 0, W, MAXH);
    const g = c.createLinearGradient(0, 0, 0, 1750);
    g.addColorStop(0, mix(N, 0.18, 0)); g.addColorStop(1, mix(N, 0.42, 0));
    c.fillStyle = g; c.fillRect(0, 0, sideW, MAXH);

    // ===== RIGHT MAIN COLUMN =====
    let ry = 56, mx = rx;
    const vt = formatIssueLine(S, false);
    if (vt) {
      const f = fitLine(c, vt, z => IN(800, z), 380, 29, 18);
      c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, mx, ry + 27);
      mx += c.measureText(f.text).width + 16;
    }
    if (t('badge')) drawPill(c, t('badge').toUpperCase(), mx, ry, 38, N, '#fff', null, 15);
    ry += 50;
    if (t('deadline')) {
      drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, rx, ry, 38, '#fff', N, H, 16);
      ry += 52;
    }
    c.fillStyle = mix(N, 0.88, 255); c.fillRect(rx, ry, rw, 1.5); ry += 36;

    // Bold 2-line SERIF CALL FOR / PAPER (faithful to template 2 typography!)
    c.fillStyle = N; c.font = LO(88);
    c.fillText('CALL FOR', rx, ry + 72);
    c.fillText('PAPER', rx, ry + 154);
    ry += 184;

    if (t('para')) {
      let pf = 22, pl;
      for (; pf >= 17; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw); if (pl.length <= 7) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 17));
      pl.forEach(l => { ry += pf * 1.48; c.fillText(l, rx, ry); });
      ry += 32;
    }

    // White notice card with left gold accent
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 19); const nl = t('nb') ? wrap(c, t('nb'), rw - 48) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 27 + 38;
      c.fillStyle = '#fff'; rr(c, rx, ry, rw, nh, 14); c.fill();
      c.strokeStyle = mix(N, 0.88, 255); c.lineWidth = 1.5; c.stroke();
      c.fillStyle = H; rr(c, rx, ry, 6, nh, 3); c.fill();
      let ny = ry + 36;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), rw - 48, 21, 14); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, rx + 24, ny); ny += 30; }
      c.fillStyle = '#4a5c6c'; c.font = IN(500, 19); nl.forEach(l => { c.fillText(l, rx + 24, ny); ny += 27; });
      ry += nh + 28;
    }

    // Side-by-side crisp white fee cards
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 18, fw = (rw - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = rx + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, ry, fw, 96, 16); c.fill();
          c.strokeStyle = mix(N, 0.88, 255); c.lineWidth = 1.5; c.stroke();
          icon(c, f.ic, fx + 38, ry + 48, N, 27, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 86, 16, 12);
          c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 74, ry + 38);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 86, 28, 16);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 74, ry + 72);
        });
        ry += 114;
      }
      ry += 12;
    }

    // Rich dark submission box (serif URL + tagline)
    const url = t('url'), boxH = 152;
    c.fillStyle = N; rr(c, rx, ry, rw, boxH, 18); c.fill();
    const ctaF = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), rw - 52, 15, 12);
    c.fillStyle = H; c.font = IN(800, ctaF.size); c.fillText(ctaF.text, rx + 28, ry + 38);
    if (url) {
      const uf = fitLine(c, url, LO, rw - 52, 44, 18);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = '#fff'; c.font = LO(uf.size); c.fillText(uf.text, rx + 28, ry + 90);
    }
    if (t('tag')) {
      const tf = fitLine(c, t('tag'), z => IN(500, z), rw - 52, 18, 13);
      c.fillStyle = 'rgba(255,255,255,.78)'; c.font = IN(500, tf.size); c.fillText(tf.text, rx + 28, ry + 126);
    }
    ry += boxH + 38;

    // Contact footer on right
    c.fillStyle = mix(N, 0.88, 255); c.fillRect(rx, ry, rw, 1.5); ry += 30;
    if (t('fh')) { c.fillStyle = '#5d7183'; c.font = IN(800, 15); c.fillText(t('fh').toUpperCase(), rx, ry); ry += 22; }
    ry = drawContactsGrid(c, getContacts(S), rx, ry, rw, N, A, H, false);

    // ===== LEFT DARK EDITORIAL SIDEBAR =====
    let sy = 48;
    if (imgs.logo) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(sideW / 2, sy + 48, 48, 0, Math.PI * 2); c.fill();
      c.strokeStyle = H; c.lineWidth = 2.5; c.stroke();
      fitImage(c, imgs.logo, sideW / 2 - 34, sy + 14, 68, 68);
      sy += 120;
    }
    // Centered white serif journal title + university + ISSN badge
    const stf = fitLines(c, t('title'), LO, sideW - 52, 3, 28, 16);
    c.fillStyle = '#fff'; c.font = LO(stf.size); c.textAlign = 'center';
    stf.lines.forEach(l => { sy += stf.size * 1.18; c.fillText(l, sideW / 2, sy); });
    if (t('sub')) {
      const ssf = fitLines(c, t('sub'), z => IN(500, z), sideW - 52, 2, 15, 11);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = IN(500, ssf.size);
      sy += 8; ssf.lines.forEach(l => { sy += ssf.size * 1.35; c.fillText(l, sideW / 2, sy); });
    }
    c.textAlign = 'left';
    sy += 18;
    if (t('issn')) {
      drawISSNBadge(c, t('issn'), sideW / 2, sy, { align: 'center', h: 38, maxW: sideW - 44, dark: true, N, H });
      sy += 56;
    }
    sy += 12;

    // Book centered in sidebar
    const bookW = 248, bookH = 360, bookX = (sideW - bookW) / 2 + 10;
    drawBook(c, imgs, N, bookX, sy, bookW, bookH, { darkBg: true });
    sy += bookH + 38;

    // Indexing & DOI white card in sidebar
    const idxH = drawSidebarIndexing(c, S, imgs, 26, sy, sideW - 52, N, A);
    if (idxH) sy += idxH + 32;

    // QR anchored at bottom of sidebar
    const qrSz = 172, qrBlockH = qrSz + 42;
    const Ht = Math.max(minH, ry + 36, sy + qrBlockH + 40);
    const qrY = Ht - qrBlockH - 36, qrX = (sideW - qrSz) / 2;
    c.fillStyle = '#fff'; rr(c, qrX, qrY, qrSz, qrSz, 18); c.fill();
    drawQR(c, url, qrX, qrY, qrSz, 12, warnings);
    c.fillStyle = H; c.font = IN(800, 15); c.textAlign = 'center';
    c.fillText('SCAN TO SUBMIT', sideW / 2, qrY + qrSz + 28); c.textAlign = 'left';

    return Ht;
  }

  // =========================================================================
  // 8. ACADEMIC CREAM (Uploaded 3 — Double-Framed Parchment Classic Serif)
  // =========================================================================
  function renderAcademicCream(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH;
    const pad = 92, innerW = W - pad * 2;

    // Warm academic cream parchment
    c.fillStyle = '#FAF6EE'; c.fillRect(0, 0, W, MAXH);

    // Centered masthead: logo + serif title + university + ISSN badge + diamond ornament
    let y = 78;
    if (imgs.logo) {
      fitImage(c, imgs.logo, W / 2 - 42, y, 84, 84);
      y += 104;
    }
    const tf = fitLines(c, t('title'), LO, innerW, 2, 40, 22);
    if (tf.cut) warnings.push('Journal name is too long and was shortened.');
    c.fillStyle = N; c.font = LO(tf.size); c.textAlign = 'center';
    tf.lines.forEach(l => { y += tf.size * 1.15; c.fillText(l, W / 2, y); });
    if (t('sub')) {
      const sf = fitLine(c, t('sub'), z => IN(500, z), innerW, 20, 13);
      c.fillStyle = '#5d6b75'; c.font = IN(500, sf.size); y += 30; c.fillText(sf.text, W / 2, y);
    }
    c.textAlign = 'left';
    y += 18;
    if (t('issn')) {
      drawISSNBadge(c, t('issn'), W / 2, y, { align: 'center', h: 42, maxW: 320, N, H });
      y += 58;
    }
    // Ornamental diamond divider
    c.fillStyle = mix(H, 0.35, 255);
    c.fillRect(W / 2 - 150, y + 6, 134, 1.5);
    c.fillRect(W / 2 + 16, y + 6, 134, 1.5);
    c.fillStyle = H; c.save(); c.translate(W / 2, y + 7); c.rotate(Math.PI / 4); c.fillRect(-5, -5, 10, 10); c.restore();
    y += 38;

    // Centered classic SERIF CALL FOR PAPER
    const cf = fitLine(c, 'CALL FOR PAPER', LO, innerW, 84, 36);
    c.fillStyle = N; c.font = LO(cf.size); c.textAlign = 'center';
    c.fillText(cf.text, W / 2, y + cf.size * 0.85); c.textAlign = 'left';
    y += cf.size * 0.85 + 26;

    // Centered metadata row: Volume/Issue/Month + crisp rectangular badges (no overlap!)
    const vt = formatIssueLine(S, false);
    const badge = t('badge').toUpperCase();
    const dlText = t('deadline') ? `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}` : '';
    const vW = vt ? (c.font = LO(26), Math.min(460, c.measureText(vt).width)) : 0;
    const bW = badge ? (c.font = IN(800, 15), c.measureText(badge).width + 32) : 0;
    const dW = dlText ? (c.font = IN(700, 15), c.measureText(dlText).width + 30) : 0;
    const partsW = [vW, bW, dW].filter(Boolean);
    const totalMetaW = partsW.reduce((a, b) => a + b, 0) + 18 * Math.max(0, partsW.length - 1);
    let mx = (W - Math.min(innerW, totalMetaW)) / 2;
    if (vt) { const vf = fitLine(c, vt, LO, 460, 26, 17); c.fillStyle = N; c.font = LO(vf.size); c.fillText(vf.text, mx, y + 27); mx += c.measureText(vf.text).width + 18; }
    if (badge) {
      c.fillStyle = N; rr(c, mx, y, bW, 38, 4); c.fill();
      c.fillStyle = '#fff'; c.font = IN(800, 15); c.textAlign = 'center';
      c.fillText(badge, mx + bW / 2, y + 24); c.textAlign = 'left'; mx += bW + 18;
    }
    if (dlText) {
      c.fillStyle = mix(H, 0.86, 255); rr(c, mx, y, dW, 38, 4); c.fill();
      c.strokeStyle = H; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = N; c.font = IN(700, 15); c.textAlign = 'center';
      c.fillText(dlText, mx + dW / 2, y + 24); c.textAlign = 'left';
    }
    y += 74;

    // Two-column body: Book left, paragraph + cream notice + fee cards right
    const bookX = pad + 36, bookW = 304, bookH = 442;
    drawBook(c, imgs, N, bookX, y, bookW, bookH);

    const rx = pad + 380, rw = innerW - 380;
    let ry = y + 4;
    if (t('para')) {
      let pf = 21, pl;
      for (; pf >= 16; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw); if (pl.length <= 7) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 16));
      pl.forEach(l => { ry += pf * 1.48; c.fillText(l, rx, ry); });
      ry += 24;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 18); const nl = t('nb') ? wrap(c, t('nb'), rw - 40) : [];
      const nh = (t('nt') ? 30 : 0) + nl.length * 26 + 32;
      c.fillStyle = '#F2EAD9'; rr(c, rx, ry, rw, nh, 8); c.fill();
      c.strokeStyle = mix(H, 0.4, 255); c.lineWidth = 1.5; c.stroke();
      let ny = ry + 32;
      if (t('nt')) { const f = fitLine(c, t('nt'), LO, rw - 40, 21, 14); c.fillStyle = N; c.font = LO(f.size); c.fillText(f.text, rx + 20, ny); ny += 28; }
      c.fillStyle = '#3b4a54'; c.font = IN(500, 18); nl.forEach(l => { c.fillText(l, rx + 20, ny); ny += 26; });
      ry += nh + 22;
    }
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 14, fw = (rw - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = rx + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, ry, fw, 92, 8); c.fill();
          c.strokeStyle = mix(N, 0.82, 255); c.lineWidth = 1.5; c.stroke();
          icon(c, f.ic, fx + 34, ry + 46, N, 25, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 76, 15, 11);
          c.fillStyle = '#5d6b75'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 66, ry + 36);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 76, 24, 15);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 66, ry + 68);
        });
        ry += 108;
      }
    }

    y = Math.max(y + bookH + 46, ry + 26);

    // Framed Submission row between classic horizontal rules
    c.fillStyle = mix(H, 0.35, 255); c.fillRect(pad, y, innerW, 1.5); y += 26;
    const url = t('url'), qrW = 244, qrH = 130;
    c.fillStyle = '#fff'; rr(c, W - pad - qrW, y, qrW, qrH, 10); c.fill();
    c.strokeStyle = mix(N, 0.8, 255); c.lineWidth = 1.5; c.stroke();
    drawQR(c, url, W - pad - qrW + 12, y + 10, 110, 6, warnings);
    c.fillStyle = N; c.font = IN(800, 14);
    c.fillText('SCAN TO', W - pad - qrW + 136, y + 58);
    c.fillText('SUBMIT', W - pad - qrW + 136, y + 78);

    const uw = innerW - qrW - 28;
    const ctaF = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 15, 12);
    c.fillStyle = A; c.font = IN(800, ctaF.size); c.fillText(ctaF.text, pad, y + 28);
    if (url) {
      const uf = fitLine(c, url, LO, uw, 44, 18);
      if (uf.cut) warnings.push('Submission URL is too long to show in full.');
      c.fillStyle = N; c.font = LO(uf.size); c.fillText(uf.text, pad, y + 82);
    }
    if (t('tag')) {
      const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13);
      c.fillStyle = '#5d6b75'; c.font = IN(500, tf2.size); c.fillText(tf2.text, pad, y + 116);
    }
    y += qrH + 26;
    c.fillStyle = mix(H, 0.35, 255); c.fillRect(pad, y, innerW, 1.5); y += 28;

    // Crisp white Indexing & DOI card
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 92, N, A, { bg: '#fff', border: mix(N, 0.84, 255), borderW: 1.5, radius: 10, divCol: mix(N, 0.8, 255) }, warnings);
    if (idxH) y += idxH + 30;

    // Classic centered footer
    c.fillStyle = mix(H, 0.35, 255); c.fillRect(pad, y, innerW, 1.5); y += 28;
    if (t('fh')) {
      c.fillStyle = N; c.font = IN(800, 15); c.textAlign = 'center';
      c.fillText(t('fh').toUpperCase(), W / 2, y); c.textAlign = 'left';
      y += 24;
    }
    y = drawContactsGrid(c, getContacts(S), pad, y, innerW, N, A, H, false);
    const Ht = Math.max(minH, y + 54);

    // Double architectural border frame around the entire parchment flyer
    c.strokeStyle = mix(N, 0.45, 255); c.lineWidth = 2.5; c.strokeRect(32, 32, W - 64, Ht - 64);
    c.strokeStyle = mix(H, 0.25, 255); c.lineWidth = 1.5; c.strokeRect(44, 44, W - 88, Ht - 88);
    return Ht;
  }

  // =========================================================================
  // SQUARE (1080 × 1080) — Theme-aware social-media poster for ALL 9 designs
  // =========================================================================
  function renderSquare(c, S, imgs, warnings) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, tpl = S.template || 'classic';
    const isDark = tpl === 'executive' || tpl === 'midnight';
    const isCream = tpl === 'academic-cream';
    const isStone = tpl === 'monograph';
    const isBento = tpl === 'bento-clean';
    const isSwiss = tpl === 'swiss-grid';
    const isSide = tpl === 'sidebar-modern' || tpl === 'sidebar-editorial';
    const bookRight = tpl === 'magazine' || tpl === 'split' || tpl === 'midnight' || tpl === 'right-sidebar' || tpl === 'bento-clean' || tpl === 'monograph';
    const serifHead = tpl === 'magazine' || tpl === 'sidebar-editorial' || tpl === 'academic-cream' || tpl === 'duotone-horizon' || tpl === 'monograph';

    // Background tailored to active template
    if (isDark) {
      const g = c.createLinearGradient(0, 0, W, W);
      g.addColorStop(0, mix(N, 0.36, 0)); g.addColorStop(1, mix(N, 0.64, 0));
      c.fillStyle = g; c.fillRect(0, 0, W, W);
    } else if (isCream) {
      c.fillStyle = '#FAF6EE'; c.fillRect(0, 0, W, W);
    } else if (isStone) {
      c.fillStyle = '#F5F4F0'; c.fillRect(0, 0, W, W);
    } else if (isBento) {
      c.fillStyle = '#EEF2F6'; c.fillRect(0, 0, W, W);
    } else {
      c.fillStyle = '#fff'; c.fillRect(0, 0, W, W);
    }
    if (isSwiss) { c.fillStyle = N; c.fillRect(0, 0, 12, 540); c.fillStyle = A; c.fillRect(0, 540, 12, 540); }
    if (tpl === 'classic' || tpl === 'split' || tpl === 'duotone-horizon') {
      const g = c.createLinearGradient(0, 0, W, 140);
      g.addColorStop(0, N); g.addColorStop(1, mix(N, 0.28, 0));
      c.fillStyle = g; c.fillRect(0, 0, W, 140);
      c.fillStyle = A; c.fillRect(0, 140, W, 6);
    }
    if (isSide) {
      const g = c.createLinearGradient(0, 0, 0, W);
      g.addColorStop(0, mix(N, 0.16, 0)); g.addColorStop(1, mix(N, 0.4, 0));
      c.fillStyle = g; c.fillRect(0, 0, 344, W);
    }

    const pad = isCream ? 58 : 44, innerW = W - pad * 2;
    const fg = isDark ? '#fff' : N;
    const subCol = isDark ? 'rgba(255,255,255,.78)' : '#4a5c6c';

    // Top masthead (when not sidebar)
    let topY = isCream ? 44 : 28;
    if (!isSide) {
      const darkHdr = isDark || tpl === 'classic' || tpl === 'split';
      let lx = pad, issnW = 0;
      if (t('issn')) {
        issnW = drawISSNBadge(c, t('issn'), W - pad, topY + 22, { align: 'right', h: 42, maxW: 290, dark: darkHdr, N, H }) + 18;
      }
      if (imgs.logo) {
        if (darkHdr) { c.fillStyle = '#fff'; rr(c, pad, topY + 8, 72, 72, 14); c.fill(); fitImage(c, imgs.logo, pad + 7, topY + 15, 58, 58); lx += 88; }
        else { lx += fitImage(c, imgs.logo, pad, topY + 8, 72, 72) + 18; }
      }
      const hw = innerW - (lx - pad) - issnW;
      const tf = fitLines(c, t('title'), LO, hw, 2, 32, 19);
      c.fillStyle = darkHdr ? '#fff' : N; c.font = LO(tf.size);
      let hy = topY + (tf.lines.length === 1 ? 46 : 34);
      tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.1; c.fillText(l, lx, hy); });
      if (t('sub')) {
        const sf = fitLine(c, t('sub'), z => IN(600, z), hw, 18, 13);
        c.fillStyle = darkHdr ? 'rgba(255,255,255,.8)' : '#5d7183'; c.font = IN(600, sf.size);
        c.fillText(sf.text, lx, hy + 24);
      }
      topY = (tpl === 'classic' || tpl === 'split') ? 166 : 138;
      if (!darkHdr) { c.fillStyle = isCream ? mix(H, 0.35, 255) : mix(N, 0.84, 255); c.fillRect(pad, topY - 12, innerW, 1.5); }
    } else {
      // Sidebar left panel: logo + book + QR
      let sy = 36;
      if (imgs.logo) {
        c.fillStyle = '#fff'; rr(c, (344 - 84) / 2, sy, 84, 84, 18); c.fill();
        fitImage(c, imgs.logo, (344 - 84) / 2 + 8, sy + 8, 68, 68);
        sy += 106;
      }
      drawBook(c, imgs, N, 66, sy, 224, 326, { darkBg: true });
      sy += 350;
      if (t('issn')) { drawISSNBadge(c, t('issn'), 172, sy, { align: 'center', h: 38, maxW: 300, dark: true, N, H }); sy += 54; }
      // QR card at bottom of sidebar
      const qrY = W - 214;
      c.fillStyle = '#fff'; rr(c, 74, qrY, 196, 186, 18); c.fill();
      drawQR(c, t('url'), 98, qrY + 10, 148, 6, warnings);
      c.fillStyle = N; c.font = IN(800, 14); c.textAlign = 'center';
      c.fillText('SCAN TO SUBMIT', 172, qrY + 174); c.textAlign = 'left';
    }

    // Main hero area (Book + Headline/Issue/Paragraph/Fees)
    const bx = isSide ? 380 : (bookRight ? pad : pad + 312);
    const bw = isSide ? W - 380 - 40 : innerW - 312;
    let y = isSide ? 42 : topY + 6;

    if (!isSide) {
      const bookW = 248, bookH = 360;
      const bookX = bookRight ? W - pad - bookW : pad + 34;
      drawBook(c, imgs, N, bookX, y + 6, bookW, bookH, { darkBg: isDark });
    } else {
      // Journal title on right column for sidebar
      const tf = fitLines(c, t('title'), LO, bw, 2, 34, 20);
      c.fillStyle = N; c.font = LO(tf.size);
      tf.lines.forEach(l => { y += tf.size * 1.12; c.fillText(l, bx, y); });
      if (t('sub')) { const sf = fitLine(c, t('sub'), z => IN(600, z), bw, 17, 12); c.fillStyle = '#5d7183'; c.font = IN(600, sf.size); y += 24; c.fillText(sf.text, bx, y); }
      y += 16;
    }

    // CALL FOR PAPER headline
    const headFont = serifHead ? LO : BC;
    const hf = fitLine(c, 'CALL FOR PAPER', headFont, bw, serifHead ? 64 : 84, 34);
    let hx = bx;
    if (serifHead) {
      c.fillStyle = fg; c.font = LO(hf.size); c.fillText('CALL FOR PAPER', hx, y + hf.size * 0.82);
    } else {
      [['CALL ', fg], ['FOR', H], [' PAPER', fg]].forEach(([txt, col]) => {
        c.fillStyle = col; c.font = BC(hf.size); c.fillText(txt, hx, y + hf.size * 0.82); hx += c.measureText(txt).width;
      });
    }
    y += hf.size * 0.82 + 18;

    // Issue + Month + Badge + Deadline
    const vt = formatIssueLine(S, false);
    if (vt) {
      const vf = fitLine(c, vt, z => IN(800, z), bw, 26, 17);
      c.fillStyle = isDark ? mix(A, 0.55, 255) : A; c.font = IN(800, vf.size); c.fillText(vf.text, bx, y + 24);
      y += 38;
    }
    let px = bx;
    if (t('badge')) px += drawPill(c, t('badge').toUpperCase(), px, y, 36, isDark ? H : N, isDark ? '#111' : '#fff', null, 14) + 10;
    if (t('deadline')) drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, px, y, 36, isDark ? 'rgba(255,255,255,.08)' : '#fff', isDark ? '#fff' : N, H, 14);
    if (t('badge') || t('deadline')) y += 52;

    // Concise intro paragraph (max 4 lines in square)
    if (t('para')) {
      const pf = fitLines(c, t('para'), z => IN(500, z), bw, 4, 21, 16);
      c.fillStyle = isDark ? 'rgba(255,255,255,.88)' : '#2B2B2B'; c.font = IN(500, pf.size);
      pf.lines.forEach(l => { y += pf.size * 1.4; c.fillText(l, bx, y); });
      y += 20;
    }

    // Fees row inside main column (up to 2 side-by-side)
    const fees = getFees(S).slice(0, 3);
    if (fees.length) {
      const fGap = 14, fw = (bw - (fees.length - 1) * fGap) / fees.length;
      fees.forEach((f, i) => {
        const fx = bx + i * (fw + fGap);
        c.fillStyle = isDark ? 'rgba(255,255,255,.07)' : '#fff'; rr(c, fx, y, fw, 76, 14); c.fill();
        c.strokeStyle = isDark ? 'rgba(255,255,255,.18)' : mix(A, 0.45, 255); c.lineWidth = 1.8; c.stroke();
        if (isDark) darkFeeIcon(c, f.ic, fx + 34, y + 38, 46, H);
        else icon(c, f.ic, fx + 34, y + 38, N, 23, A, H);
        const lab = fitLine(c, f.l, z => IN(600, z), fw - 74, 15, 11);
        c.fillStyle = subCol; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 66, y + 30);
        const val = fitLine(c, f.v, z => IN(800, z), fw - 74, 26, 15);
        c.fillStyle = fg; c.font = IN(800, val.size); c.fillText(val.text, fx + 66, y + 60);
      });
      y += 94;
    }

    // Bottom submission band + Indexing + Contact (compact, anchored cleanly inside 1080×1080)
    const url = t('url');
    const stripX = isSide ? 380 : pad, stripW = isSide ? W - 380 - 40 : innerW;
    let botY = Math.max(y + 12, isSide ? 640 : 580);

    // Submission card (with QR on non-sidebar; URL pill on sidebar)
    if (isSide) {
      if (url) {
        c.fillStyle = N; rr(c, stripX, botY, stripW, 64, 32); c.fill();
        const uf = fitLine(c, url, z => IN(800, z), stripW - 44, 36, 16);
        c.fillStyle = '#fff'; c.font = IN(800, uf.size); c.textAlign = 'center';
        c.fillText(uf.text, stripX + stripW / 2, botY + 32 + uf.size * 0.35); c.textAlign = 'left';
        botY += 80;
      }
    } else {
      const subH = 148;
      c.fillStyle = isDark ? 'rgba(255,255,255,.07)' : (tpl === 'classic' ? A : mix(N, 0.94, 255));
      rr(c, stripX, botY, stripW, subH, 20); c.fill();
      if (isDark) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; c.stroke(); }
      const onBandWhite = isDark || (tpl === 'classic' && Brand.contrast(A, '#ffffff') >= Brand.contrast(A, N));
      c.fillStyle = '#fff'; rr(c, stripX + 18, botY + 14, 120, 120, 12); c.fill();
      drawQR(c, url, stripX + 18, botY + 14, 120, 6, warnings);
      const ux = stripX + 162, uw = stripW - 186;
      const cf = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 18, 13);
      c.fillStyle = isDark ? H : (onBandWhite ? 'rgba(255,255,255,.92)' : (tpl === 'classic' ? N : A)); c.font = IN(800, cf.size);
      c.fillText(cf.text, ux, botY + 40);
      if (url) {
        const uf = fitLine(c, url, z => IN(800, z), uw, 44, 16);
        c.fillStyle = onBandWhite ? '#fff' : N; c.font = IN(800, uf.size); c.fillText(uf.text, ux, botY + 92);
      }
      if (t('tag')) {
        const tf2 = fitLine(c, t('tag'), z => IN(600, z), uw, 18, 13);
        c.fillStyle = onBandWhite ? 'rgba(255,255,255,.85)' : '#4a5c6c'; c.font = IN(600, tf2.size); c.fillText(tf2.text, ux, botY + 126);
      }
      botY += subH + 18;
    }

    // Indexing & DOI strip
    const idxH = drawIndexingStrip(c, S, imgs, stripX, botY, stripW, 82, N, A, {
      bg: '#fff', border: isDark ? null : mix(N, 0.84, 255), borderW: isDark ? 0 : 1.5, radius: 16, divCol: mix(N, 0.8, 255)
    }, warnings);
    if (idxH) botY += idxH + 20;

    // Compact contact row
    const contacts = getContacts(S).slice(0, 2);
    if (contacts.length) {
      if (t('fh')) {
        c.fillStyle = isDark ? H : A; c.font = IN(800, 15);
        c.fillText(t('fh').toUpperCase(), stripX, botY + 14); botY += 26;
      }
      drawContactsGrid(c, contacts, stripX, botY, stripW, N, A, H, isDark);
    }

    if (isCream) {
      c.strokeStyle = mix(N, 0.45, 255); c.lineWidth = 2.5; c.strokeRect(24, 24, W - 48, W - 48);
      c.strokeStyle = mix(H, 0.25, 255); c.lineWidth = 1.5; c.strokeRect(34, 34, W - 68, W - 68);
    }
  }

  Flyer.renderSquare = renderSquare;
  Flyer.register('editorial', 'Editorial Light', renderEditorial);
  Flyer.register('executive', 'Executive Dark', renderExecutive);
  Flyer.register('magazine', 'Magazine Light', renderMagazine);
  Flyer.register('split', 'Split Hero', renderSplitHero);
  Flyer.register('midnight', 'Midnight Luxury', renderMidnight);
  Flyer.register('sidebar-modern', 'Sidebar Modern', renderSidebarModern);
  Flyer.register('sidebar-editorial', 'Sidebar Editorial', renderSidebarEditorial);
  Flyer.register('academic-cream', 'Academic Classic', renderAcademicCream);
})();
