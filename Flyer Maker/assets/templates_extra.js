/* templates_extra.js — 6 additional minimal, informational, distinct designs (10–15).
 * Registers: swiss-grid, right-sidebar, centered-showcase, bento-clean, duotone-horizon, monograph
 */
(function () {
  'use strict';
  const {
    W, MAXH, BC, IN, LO, mix, rr, wrap, fitLine, fitLines, fitImage,
    feeIconType, icon, chip, matchBuiltIn, drawBook, drawQR, drawMiniIcon,
    drawIndexingStrip, drawPill, drawISSNBadge, formatIssueLine
  } = Flyer.helpers;

  function getFees(S) {
    return (S.fees || []).filter(f => String(f.value || '').trim())
      .map(f => ({ l: String(f.label || '').replace(/:\s*$/, '').trim(), v: String(f.value).trim(), ic: feeIconType(f.label) }));
  }
  function getContacts(S) {
    return (S.contacts || []).filter(p => ['name', 'role', 'phone', 'email'].some(k => String(p[k] || '').trim()));
  }
  function drawContacts(c, contacts, x, y, w, N, A, H, dark) {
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
        if (name) { const f = fitLine(c, name, z => IN(800, z), colW, 31, 18); c.fillStyle = dark ? '#fff' : N; c.font = IN(800, f.size); c.fillText(f.text, cx, ly + f.size * 0.85); ly += f.size * 1.25; }
        if (role) { const f = fitLine(c, role, z => IN(600, z), colW, 22, 15); c.fillStyle = dark ? 'rgba(255,255,255,.78)' : '#5d7183'; c.font = IN(600, f.size); c.fillText(f.text, cx, ly + f.size * 0.85); ly += f.size * 1.35; }
        if (phone) {
          drawMiniIcon(c, 'phone', cx + 17, ly + 17, 34, N, dark, H);
          const f = fitLine(c, phone, z => IN(800, z), colW - 46, 26, 16);
          c.fillStyle = dark ? '#fff' : N; c.font = IN(800, f.size); c.fillText(f.text, cx + 44, ly + 17 + f.size * 0.35); ly += 42;
        }
        if (email) {
          drawMiniIcon(c, 'mail', cx + 17, ly + 16, 34, N, dark, H);
          const f = fitLine(c, email, z => IN(600, z), colW - 46, 22, 14);
          c.fillStyle = dark ? 'rgba(255,255,255,.88)' : '#3b5266'; c.font = IN(600, f.size); c.fillText(f.text, cx + 44, ly + 16 + f.size * 0.35); ly += 38;
        }
        rowH = Math.max(rowH, ly - curY);
      });
      curY += rowH + 18;
    }
    return curY;
  }

  function drawPanelIndexing(c, S, imgs, x, y, w, N, A) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const idxItems = (S.indexing || []).filter(i => String(i.name || '').trim() || imgs['idx_' + i.id]);
    const showIdx = S.idxOn && idxItems.length > 0, showDoi = !!S.doiOn;
    if (!showIdx && !showDoi) return 0;
    const padX = 20, innerW = w - padX * 2;
    const idxBlockH = showIdx ? 104 : 0, doiBlockH = showDoi ? 72 : 0;
    const cardH = 18 + idxBlockH + (showIdx && showDoi ? 18 : 0) + doiBlockH + 16;
    c.fillStyle = '#fff'; rr(c, x, y, w, cardH, 16); c.fill();
    c.strokeStyle = mix(N, 0.85, 255); c.lineWidth = 1.5; c.stroke();
    let cy = y + 18;
    if (showIdx) {
      c.fillStyle = A; c.font = IN(800, 14); c.textAlign = 'center';
      c.fillText((t('idxLabel') || 'Indexed in').toUpperCase(), x + w / 2, cy + 12); c.textAlign = 'left';
      cy += 24;
      const parts = idxItems.map(it => {
        const bi = matchBuiltIn(it.name), im = (bi && imgs['_' + bi]) || imgs['idx_' + it.id];
        if (im) { const mh = bi === 'cr' ? 42 : 58, s = Math.min(130 / im.width, mh / im.height); return { im, w: im.width * s, h: im.height * s }; }
        c.font = IN(800, 16); return { name: String(it.name).trim(), w: c.measureText(String(it.name).trim()).width + 20 };
      });
      const total = parts.reduce((a, p) => a + p.w, 0) + 16 * (parts.length - 1);
      const k = Math.min(1, innerW / total);
      let lx = x + (w - total * k) / 2, midY = cy + 34;
      parts.forEach(p => {
        if (p.im) fitImage(c, p.im, lx, midY - (p.h * k) / 2, p.w * k, p.h * k);
        else chip(c, p.name, lx, midY - 17 * k, 34 * k, N);
        lx += (p.w + 16) * k;
      });
      cy = y + 18 + idxBlockH;
    }
    if (showIdx && showDoi) { c.fillStyle = mix(N, 0.88, 255); c.fillRect(x + padX, cy + 8, innerW, 1.5); cy += 18; }
    if (showDoi) {
      const dim = imgs._doi, dh = 52, dw = dim ? Math.min(dh / dim.width, dh / dim.height) * dim.width : 54;
      const txt = fitLines(c, t('doiText') || 'Unique DOI for every paper', z => IN(700, z), innerW - dw - 14, 2, 18, 13);
      c.font = IN(700, txt.size);
      const tw = Math.max(0, ...txt.lines.map(l => c.measureText(l).width));
      let dx = x + (w - (dw + 14 + tw)) / 2, midY = cy + doiBlockH / 2;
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
  // 10. SWISS MINIMAL GRID (Clean left accent rail + structured typographic grid)
  // =========================================================================
  function renderSwissGrid(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, padL = 72, padR = 60, innerW = W - padL - padR;

    c.fillStyle = '#F7F8FA'; c.fillRect(0, 0, W, MAXH);
    // Signature Swiss vertical rail on far left edge
    c.fillStyle = N; c.fillRect(0, 0, 14, 760);
    c.fillStyle = A; c.fillRect(0, 760, 14, MAXH - 760);

    // Top masthead
    let y = 46, lx = padL, issnW = 0;
    if (t('issn')) issnW = drawISSNBadge(c, t('issn'), W - padR, y + 12, { align: 'right', h: 44, maxW: 300, N, H }) + 20;
    if (imgs.logo) lx += fitImage(c, imgs.logo, padL, y, 70, 70) + 18;
    const hw = innerW - (lx - padL) - issnW;
    const tf = fitLines(c, t('title'), z => IN(800, z), hw, 2, 30, 19);
    c.fillStyle = N; c.font = IN(800, tf.size);
    let hy = y + (tf.lines.length === 1 ? 36 : 26);
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.12; c.fillText(l, lx, hy); });
    if (t('sub')) { const sf = fitLine(c, t('sub'), z => IN(600, z), hw, 18, 13); c.fillStyle = '#5d7183'; c.font = IN(600, sf.size); c.fillText(sf.text, lx, hy + 24); }
    y = Math.max(y + 84, hy + 38);
    c.fillStyle = N; c.fillRect(padL, y, innerW, 2.5); y += 30;

    // Giant Swiss condensed headline
    const cf = fitLine(c, 'CALL FOR PAPER', BC, innerW, 114, 46);
    let cx = padL;
    [['CALL FOR ', N], ['PAPER', A]].forEach(([txt, col]) => { c.fillStyle = col; c.font = BC(cf.size); c.fillText(txt, cx, y + cf.size * 0.8); cx += c.measureText(txt).width; });
    y += cf.size * 0.8 + 24;

    // Crisp 3-column typographic metadata strip (ISSUE | STATUS | DEADLINE)
    const cells = [];
    const vt = formatIssueLine(S, false);
    if (vt) cells.push({ k: 'ISSUE', v: vt, col: N });
    if (t('badge')) cells.push({ k: 'STATUS', v: t('badge').toUpperCase(), col: A });
    if (t('deadline')) cells.push({ k: (t('deadlineLabel') || 'DEADLINE').replace(/:\s*$/, '').toUpperCase(), v: t('deadline'), col: N, hl: true });
    if (cells.length) {
      c.fillStyle = '#fff'; rr(c, padL, y, innerW, 82, 12); c.fill();
      c.strokeStyle = mix(N, 0.84, 255); c.lineWidth = 1.5; c.stroke();
      const cw = innerW / cells.length;
      cells.forEach((cl, i) => {
        const cx0 = padL + i * cw;
        if (i) { c.fillStyle = mix(N, 0.85, 255); c.fillRect(cx0, y + 16, 1.5, 50); }
        c.fillStyle = '#6c7e8e'; c.font = IN(800, 13); c.fillText(cl.k, cx0 + 20, y + 30);
        const vf = fitLine(c, cl.v, z => IN(800, z), cw - 36, 22, 14);
        c.fillStyle = cl.hl ? A : cl.col; c.font = IN(800, vf.size); c.fillText(vf.text, cx0 + 20, y + 62);
      });
      y += 108;
    }

    // Two-column body: Book left, editorial info + typographic fees right
    const bookX = padL + 38, bookW = 300, bookH = 436;
    drawBook(c, imgs, N, bookX, y, bookW, bookH);

    const rx = padL + 382, rw = innerW - 382;
    let ry = y + 4;
    if (t('para')) {
      let pf = 22, pl;
      for (; pf >= 18; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), rw); if (pl.length <= 7) break; }
      c.fillStyle = '#24303c'; c.font = IN(500, Math.max(pf, 18));
      pl.forEach(l => { ry += pf * 1.48; c.fillText(l, rx, ry); });
      ry += 24;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 19); const nl = t('nb') ? wrap(c, t('nb'), rw - 36) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 27 + 26;
      c.fillStyle = '#fff'; rr(c, rx, ry, rw, nh, 10); c.fill();
      c.fillStyle = H; rr(c, rx, ry, 5, nh, 2); c.fill();
      let ny = ry + 30;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), rw - 36, 21, 15); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, rx + 20, ny); ny += 30; }
      c.fillStyle = '#4a5c6c'; c.font = IN(500, 19); nl.forEach(l => { c.fillText(l, rx + 20, ny); ny += 27; });
      ry += nh + 24;
    }
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 14, fw = (rw - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = rx + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, ry, fw, 92, 12); c.fill();
          c.strokeStyle = mix(N, 0.85, 255); c.lineWidth = 1.5; c.stroke();
          icon(c, f.ic, fx + 34, ry + 46, N, 26, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 76, 17, 13);
          c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 68, ry + 36);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 76, 28, 17);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 68, ry + 70);
        });
        ry += 108;
      }
    }

    y = Math.max(y + bookH + 38, ry + 24);

    // Split dark/white Submission bar
    const url = t('url'), subH = 148, qrPanelW = 246;
    c.fillStyle = N; rr(c, padL, y, innerW - qrPanelW, subH, [16, 0, 0, 16]); c.fill();
    c.fillStyle = '#fff'; rr(c, padL + innerW - qrPanelW, y, qrPanelW, subH, [0, 16, 16, 0]); c.fill();
    c.strokeStyle = mix(N, 0.84, 255); c.lineWidth = 1.5; rr(c, padL, y, innerW, subH, 16); c.stroke();

    const uw = innerW - qrPanelW - 56;
    const cf2 = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 16, 12);
    c.fillStyle = H; c.font = IN(800, cf2.size); c.fillText(cf2.text, padL + 28, y + 38);
    if (url) {
      const uf = fitLine(c, url, z => IN(800, z), uw, 42, 16);
      c.fillStyle = '#fff'; c.font = IN(800, uf.size); c.fillText(uf.text, padL + 28, y + 90);
    }
    if (t('tag')) { const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 18, 13); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = IN(500, tf2.size); c.fillText(tf2.text, padL + 28, y + 124); }
    drawQR(c, url, padL + innerW - qrPanelW + 14, y + 16, 116, 6, warnings);
    c.fillStyle = N; c.font = IN(800, 15);
    c.fillText('SCAN TO', padL + innerW - qrPanelW + 142, y + 66);
    c.fillText('SUBMIT', padL + innerW - qrPanelW + 142, y + 88);
    y += subH + 24;

    // Indexing & DOI card
    const idxH = drawIndexingStrip(c, S, imgs, padL, y, innerW, 92, N, A, { bg: '#fff', border: mix(N, 0.85, 255), borderW: 1.5, radius: 14, divCol: mix(N, 0.82, 255) }, warnings);
    if (idxH) y += idxH + 26;

    // Clean footer
    c.fillStyle = mix(N, 0.82, 255); c.fillRect(padL, y, innerW, 1.5); y += 26;
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 17); c.fillText(t('fh').toUpperCase(), padL, y); y += 24; }
    y = drawContacts(c, getContacts(S), padL, y, innerW, N, A, H, false);
    return Math.max(minH, y + 28);
  }

  // =========================================================================
  // 11. RIGHT ACCENT PANEL (Crisp white left column + soft tinted RIGHT panel)
  // =========================================================================
  function renderRightSidebar(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH;
    const panelW = 398, mainX = 54, mainW = W - panelW - mainX - 44;
    const panelX = W - panelW;

    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);
    c.fillStyle = mix(N, 0.94, 255); c.fillRect(panelX, 0, panelW, MAXH);
    c.fillStyle = A; c.fillRect(panelX, 0, 3, MAXH);

    // ===== LEFT MAIN COLUMN =====
    let y = 52, lx = mainX;
    if (imgs.logo) lx += fitImage(c, imgs.logo, mainX, y, 74, 74) + 18;
    const hw = mainW - (lx - mainX);
    const tf = fitLines(c, t('title'), LO, hw, 3, 34, 20);
    c.fillStyle = N; c.font = LO(tf.size);
    let hy = y + tf.size * 0.9;
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.12; c.fillText(l, lx, hy); });
    if (t('sub')) { const sf = fitLines(c, t('sub'), z => IN(600, z), hw, 2, 17, 13); c.fillStyle = '#5d7183'; c.font = IN(600, sf.size); sf.lines.forEach(l => { hy += sf.size * 1.35; c.fillText(l, lx, hy); }); }
    y = Math.max(y + 88, hy + 20);
    if (t('issn')) { drawISSNBadge(c, t('issn'), mainX, y, { align: 'left', h: 42, maxW: 320, N, H }); y += 58; }

    c.fillStyle = mix(N, 0.86, 255); c.fillRect(mainX, y, mainW, 1.5); y += 26;

    // Punchy CALL FOR PAPER
    const cf = fitLine(c, 'CALL FOR PAPER', BC, mainW, 92, 40);
    let cx = mainX;
    [['CALL ', N], ['FOR', H], [' PAPER', N]].forEach(([txt, col]) => { c.fillStyle = col; c.font = BC(cf.size); c.fillText(txt, cx, y + cf.size * 0.8); cx += c.measureText(txt).width; });
    y += cf.size * 0.8 + 18;

    const vt = formatIssueLine(S, false);
    if (vt) { const vf = fitLine(c, vt, z => IN(800, z), mainW, 27, 18); c.fillStyle = A; c.font = IN(800, vf.size); c.fillText(vf.text, mainX, y + 24); y += 40; }
    let bx = mainX;
    if (t('badge')) bx += drawPill(c, t('badge').toUpperCase(), bx, y, 38, N, '#fff', null, 15) + 12;
    if (t('deadline')) drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, bx, y, 38, '#fff', N, H, 15);
    if (t('badge') || t('deadline')) y += 56;

    if (t('para')) {
      let pf = 22, pl;
      for (; pf >= 18; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), mainW); if (pl.length <= 7) break; }
      c.fillStyle = '#2B2B2B'; c.font = IN(500, Math.max(pf, 18));
      pl.forEach(l => { y += pf * 1.48; c.fillText(l, mainX, y); });
      y += 26;
    }

    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 19); const nl = t('nb') ? wrap(c, t('nb'), mainW - 44) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 27 + 30;
      c.fillStyle = mix(H, 0.9, 255); rr(c, mainX, y, mainW, nh, 14); c.fill();
      c.fillStyle = H; rr(c, mainX, y, 6, nh, 3); c.fill();
      let ny = y + 32;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), mainW - 44, 21, 15); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, mainX + 22, ny); ny += 30; }
      c.fillStyle = '#333'; c.font = IN(500, 19); nl.forEach(l => { c.fillText(l, mainX + 22, ny); ny += 27; });
      y += nh + 24;
    }

    const fees = getFees(S);
    if (fees.length) {
      fees.forEach(f => {
        c.fillStyle = mix(N, 0.96, 255); rr(c, mainX, y, mainW, 82, 14); c.fill();
        c.strokeStyle = mix(N, 0.86, 255); c.lineWidth = 1.5; c.stroke();
        icon(c, f.ic, mainX + 42, y + 41, N, 27, A, H);
        const val = fitLine(c, f.v, z => IN(800, z), mainW * 0.42, 32, 18);
        const vw = c.measureText(val.text).width;
        c.fillStyle = N; c.font = IN(800, val.size); c.textAlign = 'right';
        c.fillText(val.text, mainX + mainW - 22, y + 41 + val.size * 0.35); c.textAlign = 'left';
        const lab = fitLine(c, f.l, z => IN(700, z), mainW - vw - 116, 21, 15);
        c.fillStyle = '#3b5266'; c.font = IN(700, lab.size); c.fillText(lab.text, mainX + 82, y + 41 + lab.size * 0.35);
        y += 96;
      });
      y += 10;
    }

    const url = t('url');
    if (url) {
      c.fillStyle = N; rr(c, mainX, y, mainW, 70, 35); c.fill();
      const uf = fitLine(c, url, z => IN(800, z), mainW - 48, 38, 16);
      c.fillStyle = '#fff'; c.font = IN(800, uf.size); c.textAlign = 'center';
      c.fillText(uf.text, mainX + mainW / 2, y + 35 + uf.size * 0.35); c.textAlign = 'left';
      y += 86;
    }
    if (t('tag')) {
      const tf2 = fitLine(c, t('tag'), z => IN(600, z), mainW, 18, 13);
      c.fillStyle = '#5d7183'; c.font = IN(600, tf2.size); c.textAlign = 'center';
      c.fillText(tf2.text, mainX + mainW / 2, y + 10); c.textAlign = 'left';
      y += 38;
    }

    y += 14;
    c.fillStyle = mix(N, 0.86, 255); c.fillRect(mainX, y, mainW, 1.5); y += 26;
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), mainX, y); y += 22; }
    y = drawContacts(c, getContacts(S), mainX, y, mainW, N, A, H, false);

    // ===== RIGHT TINTED PANEL (Book + Indexing/DOI + QR) =====
    let py = 64;
    const bookW = 264, bookH = 384, bookX = panelX + (panelW - bookW) / 2 + 10;
    drawBook(c, imgs, N, bookX, py, bookW, bookH);
    py += bookH + 46;

    const idxH = drawPanelIndexing(c, S, imgs, panelX + 28, py, panelW - 56, N, A);
    if (idxH) py += idxH + 34;

    const qrW = 224, qrH = 248;
    const Ht = Math.max(minH, y + 36, py + qrH + 46);
    const qrY = Ht - qrH - 44, qrX = panelX + (panelW - qrW) / 2;
    c.fillStyle = '#fff'; rr(c, qrX, qrY, qrW, qrH, 20); c.fill();
    c.strokeStyle = mix(N, 0.82, 255); c.lineWidth = 1.5; c.stroke();
    drawQR(c, url, qrX + 18, qrY + 14, 188, 8, warnings);
    c.fillStyle = N; c.font = IN(800, 16); c.textAlign = 'center';
    c.fillText('SCAN TO SUBMIT', panelX + panelW / 2, qrY + 228); c.textAlign = 'left';

    return Ht;
  }

  // =========================================================================
  // 12. CENTERED SHOWCASE (Gallery-like symmetric composition, light & airy)
  // =========================================================================
  function renderCenteredShowcase(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 64, innerW = W - pad * 2;

    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);
    // Crisp top architectural accent bar
    c.fillStyle = N; c.fillRect(0, 0, W, 10);
    c.fillStyle = H; c.fillRect(W / 2 - 120, 0, 240, 10);

    // Centered masthead
    let y = 44;
    if (imgs.logo) { fitImage(c, imgs.logo, W / 2 - 42, y, 84, 84); y += 102; }
    const tf = fitLines(c, t('title'), LO, innerW, 2, 42, 22);
    c.fillStyle = N; c.font = LO(tf.size); c.textAlign = 'center';
    tf.lines.forEach(l => { y += tf.size * 1.12; c.fillText(l, W / 2, y); });
    if (t('sub')) { const sf = fitLine(c, t('sub'), z => IN(600, z), innerW, 19, 13); c.fillStyle = '#5d7183'; c.font = IN(600, sf.size); y += 28; c.fillText(sf.text, W / 2, y); }
    c.textAlign = 'left';
    y += 18;
    if (t('issn')) { drawISSNBadge(c, t('issn'), W / 2, y, { align: 'center', h: 42, maxW: 320, N, H }); y += 58; }

    // Centered bold CALL FOR PAPER + metadata pills
    const cf = fitLine(c, 'CALL FOR PAPER', BC, innerW, 96, 42);
    c.font = BC(cf.size);
    const totalCfW = c.measureText('CALL FOR PAPER').width;
    let cx = (W - totalCfW) / 2;
    [['CALL ', N], ['FOR', H], [' PAPER', N]].forEach(([txt, col]) => { c.fillStyle = col; c.fillText(txt, cx, y + cf.size * 0.8); cx += c.measureText(txt).width; });
    y += cf.size * 0.8 + 18;

    const vt = formatIssueLine(S, false);
    if (vt) { const vf = fitLine(c, vt, z => IN(800, z), innerW, 27, 18); c.fillStyle = A; c.font = IN(800, vf.size); c.textAlign = 'center'; c.fillText(vf.text, W / 2, y + 24); c.textAlign = 'left'; y += 40; }
    const bTxt = t('badge').toUpperCase(), dTxt = t('deadline') ? `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}` : '';
    if (bTxt || dTxt) {
      const bW = bTxt ? (c.font = IN(800, 15), c.measureText(bTxt).width + 36) : 0;
      const dW = dTxt ? (c.font = IN(800, 15), c.measureText(dTxt).width + 36) : 0;
      let mx = (W - (bW + dW + (bW && dW ? 14 : 0))) / 2;
      if (bTxt) mx += drawPill(c, bTxt, mx, y, 38, N, '#fff', null, 15) + 14;
      if (dTxt) drawPill(c, dTxt, mx, y, 38, '#fff', N, H, 15);
      y += 58;
    }

    // Unified Showcase Card (Book + Paragraph + Notice)
    const cardPad = 32, bookW = 256, bookH = 372;
    const rx = pad + cardPad + bookW + 64, rw = W - pad - cardPad - rx;
    // Measure right content first
    let pLines = [], pSize = 21, nLines = [];
    if (t('para')) { for (pSize = 21; pSize >= 17; pSize--) { c.font = IN(500, pSize); pLines = wrap(c, t('para'), rw); if (pLines.length <= 7) break; } }
    if (S.noteOn && t('nb')) { c.font = IN(500, 18); nLines = wrap(c, t('nb'), rw - 32); }
    const noteH = (S.noteOn && (t('nt') || nLines.length)) ? ((t('nt') ? 30 : 0) + nLines.length * 26 + 24) : 0;
    const rightH = pLines.length * pSize * 1.46 + (noteH ? noteH + 22 : 0);
    const showH = Math.max(bookH + 44, rightH + 44) + 20;

    c.fillStyle = mix(N, 0.96, 255); rr(c, pad, y, innerW, showH, 24); c.fill();
    c.strokeStyle = mix(N, 0.88, 255); c.lineWidth = 1.5; c.stroke();
    drawBook(c, imgs, N, pad + cardPad + 28, y + (showH - bookH) / 2, bookW, bookH);

    let ry = y + (showH - rightH) / 2;
    if (pLines.length) {
      c.fillStyle = '#24303c'; c.font = IN(500, pSize);
      pLines.forEach(l => { ry += pSize * 1.46; c.fillText(l, rx, ry); });
      ry += 22;
    }
    if (noteH) {
      c.fillStyle = '#fff'; rr(c, rx, ry, rw, noteH, 12); c.fill();
      c.fillStyle = H; rr(c, rx, ry, 5, noteH, 3); c.fill();
      let ny = ry + 28;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), rw - 32, 20, 14); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, rx + 18, ny); ny += 28; }
      c.fillStyle = '#4a5c6c'; c.font = IN(500, 18); nLines.forEach(l => { c.fillText(l, rx + 18, ny); ny += 26; });
    }
    y += showH + 26;

    // Fees row
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 18, fw = (innerW - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = pad + ci * (fw + fGap);
          c.fillStyle = '#fff'; rr(c, fx, y, fw, 92, 16); c.fill();
          c.strokeStyle = mix(A, 0.45, 255); c.lineWidth = 2; c.stroke();
          icon(c, f.ic, fx + 44, y + 46, N, 27, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 102, 18, 13);
          c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 84, y + 36);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 102, 32, 18);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 84, y + 72);
        });
        y += 108;
      }
      y += 12;
    }

    // Submission card (QR left, bold URL right)
    const url = t('url'), subH = 148;
    c.fillStyle = N; rr(c, pad, y, innerW, subH, 20); c.fill();
    c.fillStyle = '#fff'; rr(c, pad + 20, y + 14, 120, 120, 14); c.fill();
    drawQR(c, url, pad + 20, y + 14, 120, 6, warnings);
    const ux = pad + 166, uw = innerW - 190;
    const cf2 = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 16, 12);
    c.fillStyle = H; c.font = IN(800, cf2.size); c.fillText(cf2.text, ux, y + 38);
    if (url) { const uf = fitLine(c, url, z => IN(800, z), uw, 44, 16); c.fillStyle = '#fff'; c.font = IN(800, uf.size); c.fillText(uf.text, ux, y + 90); }
    if (t('tag')) { const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = IN(500, tf2.size); c.fillText(tf2.text, ux, y + 124); }
    y += subH + 22;

    // Indexing & DOI strip
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 92, N, A, { bg: '#fff', border: mix(N, 0.85, 255), borderW: 1.5, radius: 16, divCol: mix(N, 0.82, 255) }, warnings);
    if (idxH) y += idxH + 26;

    // Footer
    c.fillStyle = mix(N, 0.85, 255); c.fillRect(pad, y, innerW, 1.5); y += 26;
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 16); c.textAlign = 'center'; c.fillText(t('fh').toUpperCase(), W / 2, y); c.textAlign = 'left'; y += 24; }
    y = drawContacts(c, getContacts(S), pad, y, innerW, N, A, H, false);
    return Math.max(minH, y + 30);
  }

  // =========================================================================
  // 13. MODERN BENTO CARDS (Modular soft-grey canvas with crisp white cards)
  // =========================================================================
  function renderBento(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 44, gap = 18, innerW = W - pad * 2;

    c.fillStyle = '#EEF2F6'; c.fillRect(0, 0, W, MAXH);
    const card = (x, y, w, h, fill = '#fff') => { c.fillStyle = fill; rr(c, x, y, w, h, 22); c.fill(); };

    // Bento 1: Header card
    let y = 40;
    card(pad, y, innerW, 118);
    let lx = pad + 24, issnW = 0;
    if (t('issn')) issnW = drawISSNBadge(c, t('issn'), W - pad - 24, y + 37, { align: 'right', h: 44, maxW: 300, N, H }) + 20;
    if (imgs.logo) lx += fitImage(c, imgs.logo, pad + 24, y + 22, 74, 74) + 18;
    const hw = innerW - (lx - pad) - 24 - issnW;
    const tf = fitLines(c, t('title'), LO, hw, 2, 36, 20);
    c.fillStyle = N; c.font = LO(tf.size);
    let hy = y + (tf.lines.length === 1 ? 56 : 42);
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.12; c.fillText(l, lx, hy); });
    if (t('sub')) { const sf = fitLine(c, t('sub'), z => IN(600, z), hw, 19, 14); c.fillStyle = '#5d7183'; c.font = IN(600, sf.size); c.fillText(sf.text, lx, hy + 26); }
    y += 118 + gap;

    // Bento 2: Dark Hero Card (left) + White Book Showcase Card (right)
    const bookCardW = 364, heroW = innerW - bookCardW - gap, heroH = 472;
    card(pad, y, heroW, heroH, N);
    card(pad + heroW + gap, y, bookCardW, heroH, '#fff');
    drawBook(c, imgs, N, pad + heroW + gap + 64, y + 40, 264, 388);

    let ry = y + 38, rx = pad + 32, rw = heroW - 64;
    const cf = fitLine(c, 'CALL FOR PAPER', BC, rw, 102, 44);
    let cx = rx;
    [['CALL ', '#fff'], ['FOR', H], [' PAPER', '#fff']].forEach(([txt, col]) => { c.fillStyle = col; c.font = BC(cf.size); c.fillText(txt, cx, ry + cf.size * 0.8); cx += c.measureText(txt).width; });
    ry += cf.size * 0.8 + 20;

    const vt = formatIssueLine(S, false);
    if (vt) { const vf = fitLine(c, vt, z => IN(800, z), rw, 29, 18); c.fillStyle = mix(A, 0.55, 255); c.font = IN(800, vf.size); c.fillText(vf.text, rx, ry + 24); ry += 44; }
    let bx = rx;
    if (t('badge')) bx += drawPill(c, t('badge').toUpperCase(), bx, ry, 40, H, '#111', null, 16) + 10;
    if (t('deadline')) {
      if (bx + 200 > rx + rw) { ry += 48; bx = rx; }
      drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, bx, ry, 40, 'rgba(255,255,255,.08)', '#fff', H, 16);
    }
    if (t('badge') || t('deadline')) ry += 58;

    if (t('para')) {
      const pf = fitLines(c, t('para'), z => IN(500, z), rw, 5, 23, 17);
      c.fillStyle = 'rgba(255,255,255,.92)'; c.font = IN(500, pf.size);
      pf.lines.forEach(l => { ry += pf.size * 1.44; c.fillText(l, rx, ry); });
    }
    y += heroH + gap;

    // Bento 3: Notice card (left) + Stacked Fees card (right)
    const fees = getFees(S);
    const hasNotice = S.noteOn && (t('nt') || t('nb'));
    const feeCardW = hasNotice ? 444 : innerW, noticeW = innerW - feeCardW - gap;
    const feeH = Math.max(186, fees.length * 86 + 24);
    if (hasNotice) {
      card(pad, y, noticeW, feeH);
      c.fillStyle = H; rr(c, pad + 22, y + 24, 5, feeH - 48, 3); c.fill();
      let ny = y + 48;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), noticeW - 64, 24, 16); c.fillStyle = N; c.font = IN(800, f.size); c.fillText(f.text, pad + 42, ny); ny += 34; }
      if (t('nb')) { const nl = fitLines(c, t('nb'), z => IN(500, z), noticeW - 64, 4, 20, 15); c.fillStyle = '#3b5266'; c.font = IN(500, nl.size); nl.lines.forEach(l => { c.fillText(l, pad + 42, ny); ny += nl.size * 1.45; }); }
    }
    if (fees.length) {
      const fx0 = hasNotice ? pad + noticeW + gap : pad;
      card(fx0, y, feeCardW, feeH);
      let fy = y + 22;
      fees.forEach((f, idx) => {
        if (idx) { c.fillStyle = '#EEF2F6'; c.fillRect(fx0 + 22, fy - 6, feeCardW - 44, 1.5); }
        icon(c, f.ic, fx0 + 48, fy + 36, N, 27, A, H);
        const val = fitLine(c, f.v, z => IN(800, z), feeCardW * 0.44, 30, 17);
        const vw = c.measureText(val.text).width;
        c.fillStyle = N; c.font = IN(800, val.size); c.textAlign = 'right';
        c.fillText(val.text, fx0 + feeCardW - 24, fy + 36 + val.size * 0.35); c.textAlign = 'left';
        const lab = fitLine(c, f.l, z => IN(600, z), feeCardW - vw - 116, 19, 14);
        c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx0 + 88, fy + 36 + lab.size * 0.35);
        fy += 82;
      });
    }
    if (hasNotice || fees.length) y += feeH + gap;

    // Bento 4: Submission card (QR left, bold URL right)
    const url = t('url'), subH = 160;
    card(pad, y, innerW, subH);
    drawQR(c, url, pad + 24, y + 18, 124, 6, warnings);
    const ux = pad + 174, uw = innerW - 200;
    const cf2 = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 17, 12);
    c.fillStyle = A; c.font = IN(800, cf2.size); c.fillText(cf2.text, ux, y + 44);
    if (url) { const uf = fitLine(c, url, z => IN(800, z), uw, 46, 16); c.fillStyle = N; c.font = IN(800, uf.size); c.fillText(uf.text, ux, y + 98); }
    if (t('tag')) { const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13); c.fillStyle = '#5d7183'; c.font = IN(500, tf2.size); c.fillText(tf2.text, ux, y + 134); }
    y += subH + gap;

    // Bento 5: Indexing & DOI card
    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 96, N, A, { bg: '#fff', border: null, borderW: 0, radius: 22, divCol: '#DCE4EC' }, warnings);
    if (idxH) y += idxH + gap;

    // Bento 6: Contacts card
    const contacts = getContacts(S);
    if (contacts.length || t('fh')) {
      const rows = Math.max(1, Math.ceil(contacts.length / 2));
      const cH = (t('fh') ? 44 : 18) + (contacts.length ? rows * 116 : 20) + 18;
      card(pad, y, innerW, cH);
      let cy = y + 34;
      if (t('fh')) { c.fillStyle = A; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad + 28, cy); cy += 24; }
      const endY = drawContacts(c, contacts, pad + 28, cy, innerW - 56, N, A, H, false);
      y = Math.max(y + cH, endY) + 34;
    }
    return Math.max(minH, y + 12);
  }

  // =========================================================================
  // 14. DUOTONE HORIZON (Crisp white header + full-bleed dark middle book band)
  // =========================================================================
  function renderDuotoneHorizon(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 64, innerW = W - pad * 2;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, MAXH);

    // Clean white masthead
    let y = 44, lx = pad, issnW = 0;
    if (t('issn')) issnW = drawISSNBadge(c, t('issn'), W - pad, y + 12, { align: 'right', h: 44, maxW: 300, N, H }) + 20;
    if (imgs.logo) lx += fitImage(c, imgs.logo, pad, y, 72, 72) + 18;
    const hw = innerW - (lx - pad) - issnW;
    const tf = fitLines(c, t('title'), LO, hw, 2, 34, 20);
    c.fillStyle = N; c.font = LO(tf.size);
    let hy = y + (tf.lines.length === 1 ? 40 : 28);
    tf.lines.forEach((l, i) => { if (i) hy += tf.size * 1.12; c.fillText(l, lx, hy); });
    if (t('sub')) { const sf = fitLine(c, t('sub'), z => IN(600, z), hw, 18, 13); c.fillStyle = '#5d7183'; c.font = IN(600, sf.size); c.fillText(sf.text, lx, hy + 24); }
    y = Math.max(y + 88, hy + 38);

    // Big serif CALL FOR PAPER + metadata row
    const cf = fitLine(c, 'CALL FOR PAPER', LO, innerW, 78, 36);
    c.fillStyle = N; c.font = LO(cf.size); c.fillText(cf.text, pad, y + cf.size * 0.85);
    y += cf.size * 0.85 + 22;

    let mx = pad;
    const vt = formatIssueLine(S, false);
    if (vt) { const vf = fitLine(c, vt, z => IN(800, z), 460, 29, 18); c.fillStyle = A; c.font = IN(800, vf.size); c.fillText(vf.text, mx, y + 28); mx += c.measureText(vf.text).width + 18; }
    if (t('badge')) mx += drawPill(c, t('badge').toUpperCase(), mx, y, 38, N, '#fff', null, 15) + 12;
    if (t('deadline')) {
      if (mx + 210 > W - pad) { y += 46; mx = pad; }
      drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, mx, y, 38, '#fff', N, H, 15);
    }
    y += 62;

    // Signature Full-Bleed Dark Showcase Band (Book left + Paragraph & Notice right)
    const bandH = 446;
    const g = c.createLinearGradient(0, y, W, y + bandH);
    g.addColorStop(0, mix(N, 0.25, 0)); g.addColorStop(1, N);
    c.fillStyle = g; c.fillRect(0, y, W, bandH);
    c.fillStyle = H; c.fillRect(0, y, W, 5);
    drawBook(c, imgs, N, pad + 36, y + 34, 260, 378, { darkBg: true });

    const rx = pad + 342, rw = innerW - 342;
    let ry = y + 40;
    if (t('para')) {
      const pf = fitLines(c, t('para'), z => IN(500, z), rw, 6, 22, 17);
      c.fillStyle = 'rgba(255,255,255,.93)'; c.font = IN(500, pf.size);
      pf.lines.forEach(l => { ry += pf.size * 1.46; c.fillText(l, rx, ry); });
      ry += 26;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 18); const nl = t('nb') ? wrap(c, t('nb'), rw - 40) : [];
      const nh = (t('nt') ? 30 : 0) + nl.length * 26 + 30;
      c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, rx, ry, rw, nh, 14); c.fill();
      c.strokeStyle = H; c.lineWidth = 1.6; c.stroke();
      let ny = ry + 30;
      if (t('nt')) { const f = fitLine(c, t('nt'), z => IN(800, z), rw - 40, 21, 15); c.fillStyle = H; c.font = IN(800, f.size); c.fillText(f.text, rx + 20, ny); ny += 28; }
      c.fillStyle = 'rgba(255,255,255,.88)'; c.font = IN(500, 18); nl.forEach(l => { c.fillText(l, rx + 20, ny); ny += 26; });
    }
    y += bandH + 34;

    // Crisp white lower half: Fees + Submission + Indexing + Contacts
    const fees = getFees(S);
    if (fees.length) {
      const fCols = Math.min(2, fees.length), fGap = 20, fw = (innerW - (fCols - 1) * fGap) / fCols;
      for (let i = 0; i < fees.length; i += 2) {
        const row = fees.slice(i, i + 2);
        row.forEach((f, ci) => {
          const fx = pad + ci * (fw + fGap);
          c.fillStyle = mix(N, 0.96, 255); rr(c, fx, y, fw, 94, 16); c.fill();
          c.strokeStyle = mix(N, 0.86, 255); c.lineWidth = 1.5; c.stroke();
          icon(c, f.ic, fx + 44, y + 47, N, 27, A, H);
          const lab = fitLine(c, f.l, z => IN(600, z), fw - 102, 18, 14);
          c.fillStyle = '#5d7183'; c.font = IN(600, lab.size); c.fillText(lab.text, fx + 84, y + 36);
          const val = fitLine(c, f.v, z => IN(800, z), fw - 102, 32, 18);
          c.fillStyle = N; c.font = IN(800, val.size); c.fillText(val.text, fx + 84, y + 72);
        });
        y += 110;
      }
      y += 12;
    }

    const url = t('url'), subH = 148;
    c.fillStyle = '#fff'; rr(c, pad, y, innerW, subH, 18); c.fill();
    c.strokeStyle = N; c.lineWidth = 2; c.stroke();
    drawQR(c, url, pad + 18, y + 14, 120, 6, warnings);
    const ux = pad + 162, uw = innerW - 186;
    const cf2 = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 17, 12);
    c.fillStyle = A; c.font = IN(800, cf2.size); c.fillText(cf2.text, ux, y + 40);
    if (url) { const uf = fitLine(c, url, z => IN(800, z), uw, 44, 16); c.fillStyle = N; c.font = IN(800, uf.size); c.fillText(uf.text, ux, y + 92); }
    if (t('tag')) { const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13); c.fillStyle = '#5d7183'; c.font = IN(500, tf2.size); c.fillText(tf2.text, ux, y + 126); }
    y += subH + 22;

    const idxH = drawIndexingStrip(c, S, imgs, pad, y, innerW, 92, N, A, { bg: '#fff', border: mix(N, 0.86, 255), borderW: 1.5, radius: 16, divCol: mix(N, 0.82, 255) }, warnings);
    if (idxH) y += idxH + 24;

    c.fillStyle = mix(N, 0.86, 255); c.fillRect(pad, y, innerW, 1.5); y += 26;
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad, y); y += 22; }
    y = drawContacts(c, getContacts(S), pad, y, innerW, N, A, H, false);
    const Ht = Math.max(minH, y + 30);
    c.fillStyle = N; c.fillRect(0, Ht - 10, W, 10);
    return Ht;
  }

  // =========================================================================
  // 15. MINIMAL MONOGRAPH (Warm stone alabaster, quiet editorial typography)
  // =========================================================================
  function renderMonograph(c, S, imgs, warnings, minH = 1528) {
    const t = k => String(S[k] == null ? '' : S[k]).trim();
    const N = S.colN, A = S.colA, H = S.colH, pad = 68, innerW = W - pad * 2;
    c.fillStyle = '#F5F4F0'; c.fillRect(0, 0, W, MAXH);

    // Top 4px ink rule
    c.fillStyle = N; c.fillRect(pad, 36, innerW, 4);
    let y = 58, lx = pad, issnW = 0;
    if (t('issn')) issnW = drawISSNBadge(c, t('issn'), W - pad, y + 10, { align: 'right', h: 44, maxW: 300, N, H }) + 20;
    if (imgs.logo) lx += fitImage(c, imgs.logo, pad, y, 64, 64) + 18;
    if (t('sub')) {
      const sf = fitLines(c, t('sub').toUpperCase(), z => IN(700, z), innerW - (lx - pad) - issnW, 2, 18, 13);
      c.fillStyle = '#4a5560'; c.font = IN(700, sf.size);
      const th = sf.lines.length * sf.size * 1.3;
      let sy = y + 32 - th / 2 + sf.size * 0.85;
      sf.lines.forEach(l => { c.fillText(l, lx, sy); sy += sf.size * 1.3; });
    }
    y += 88;
    c.fillStyle = mix(N, 0.78, 255); c.fillRect(pad, y, innerW, 1.5); y += 34;

    // Eyebrow + Grand Serif Journal Title
    c.fillStyle = A; c.font = IN(800, 22); c.fillText('CALL FOR PAPER', pad, y); y += 24;
    const title = fitLines(c, t('title'), LO, innerW, 3, 62, 30);
    c.fillStyle = N; c.font = LO(title.size);
    title.lines.forEach(l => { y += title.size * 1.12; c.fillText(l, pad, y); });
    y += 30;

    // Sleek single-row metadata
    let mx = pad;
    const vt = formatIssueLine(S, false);
    if (vt) { const vf = fitLine(c, vt, z => IN(800, z), 460, 28, 18); c.fillStyle = N; c.font = IN(800, vf.size); c.fillText(vf.text, mx, y + 27); mx += c.measureText(vf.text).width + 18; }
    if (t('badge')) mx += drawPill(c, t('badge').toUpperCase(), mx, y, 38, N, '#fff', null, 15) + 12;
    if (t('deadline')) {
      if (mx + 210 > W - pad) { y += 46; mx = pad; }
      drawPill(c, `${t('deadlineLabel') || 'Deadline:'} ${t('deadline')}`, mx, y, 38, '#fff', N, H, 15);
    }
    y += 66;

    // Two-column Monograph body: Paragraph + Notice + Fees LEFT, Framed Book Mat RIGHT
    const matW = 362, matH = 498, matX = W - pad - matW, leftW = matX - pad - 42;
    c.fillStyle = '#fff'; rr(c, matX, y, matW, matH, 16); c.fill();
    c.strokeStyle = mix(N, 0.85, 255); c.lineWidth = 1.5; c.stroke();
    drawBook(c, imgs, N, matX + 60, y + 36, 274, 418);

    let ly = y + 4;
    if (t('para')) {
      let pf = 24, pl;
      for (; pf >= 19; pf--) { c.font = IN(500, pf); pl = wrap(c, t('para'), leftW); if (pl.length <= 7) break; }
      c.fillStyle = '#24303c'; c.font = IN(500, Math.max(pf, 19));
      pl.forEach(l => { ly += pf * 1.48; c.fillText(l, pad, ly); });
      ly += 26;
    }
    if (S.noteOn && (t('nt') || t('nb'))) {
      c.font = IN(500, 19); const nl = t('nb') ? wrap(c, t('nb'), leftW - 36) : [];
      const nh = (t('nt') ? 32 : 0) + nl.length * 27 + 28;
      c.fillStyle = '#fff'; rr(c, pad, ly, leftW, nh, 12); c.fill();
      c.fillStyle = A; rr(c, pad, ly, 5, nh, 2); c.fill();
      let ny = ly + 32;
      if (t('nt')) { const f = fitLine(c, t('nt'), LO, leftW - 36, 22, 15); c.fillStyle = N; c.font = LO(f.size); c.fillText(f.text, pad + 20, ny); ny += 30; }
      c.fillStyle = '#4a5560'; c.font = IN(500, 19); nl.forEach(l => { c.fillText(l, pad + 20, ny); ny += 27; });
      ly += nh + 24;
    }
    const fees = getFees(S);
    if (fees.length) {
      fees.forEach(f => {
        c.fillStyle = '#fff'; rr(c, pad, ly, leftW, 78, 12); c.fill();
        icon(c, f.ic, pad + 38, ly + 39, N, 25, A, H);
        const val = fitLine(c, f.v, z => IN(800, z), leftW * 0.42, 30, 18);
        const vw = c.measureText(val.text).width;
        c.fillStyle = N; c.font = IN(800, val.size); c.textAlign = 'right';
        c.fillText(val.text, pad + leftW - 20, ly + 39 + val.size * 0.35); c.textAlign = 'left';
        const lab = fitLine(c, f.l, z => IN(600, z), leftW - vw - 102, 20, 14);
        c.fillStyle = '#4a5560'; c.font = IN(600, lab.size); c.fillText(lab.text, pad + 74, ly + 39 + lab.size * 0.35);
        ly += 90;
      });
    }

    y = Math.max(y + matH + 36, ly + 24);

    // Unified crisp white Submission + Indexing monograph card
    const url = t('url'), topPartH = 148;
    const hasIdx = (S.idxOn && (S.indexing || []).some(i => String(i.name || '').trim() || imgs['idx_' + i.id])) || S.doiOn;
    const cardH = topPartH + (hasIdx ? 104 : 0);
    c.fillStyle = '#fff'; rr(c, pad, y, innerW, cardH, 18); c.fill();
    c.strokeStyle = mix(N, 0.84, 255); c.lineWidth = 1.5; c.stroke();

    const qrX = W - pad - 142;
    drawQR(c, url, qrX, y + 16, 116, 6, warnings);
    const uw = innerW - 196;
    const cf2 = fitLine(c, (t('cta') || 'SUBMIT YOUR MANUSCRIPT').toUpperCase(), z => IN(800, z), uw, 16, 12);
    c.fillStyle = A; c.font = IN(800, cf2.size); c.fillText(cf2.text, pad + 28, y + 40);
    if (url) { const uf = fitLine(c, url, LO, uw, 44, 18); c.fillStyle = N; c.font = LO(uf.size); c.fillText(uf.text, pad + 28, y + 92); }
    if (t('tag')) { const tf2 = fitLine(c, t('tag'), z => IN(500, z), uw, 19, 13); c.fillStyle = '#5d6b75'; c.font = IN(500, tf2.size); c.fillText(tf2.text, pad + 28, y + 126); }

    if (hasIdx) {
      c.fillStyle = '#ECEAE4'; c.fillRect(pad + 24, y + topPartH, innerW - 48, 1.5);
      drawIndexingStrip(c, S, imgs, pad + 10, y + topPartH + 6, innerW - 20, 92, N, A, { bg: null, border: null, borderW: 0, divCol: '#D8D5CD' }, warnings);
    }
    y += cardH + 30;

    // Quiet footer directly on warm stone
    if (t('fh')) { c.fillStyle = A; c.font = IN(800, 16); c.fillText(t('fh').toUpperCase(), pad, y); y += 22; }
    y = drawContacts(c, getContacts(S), pad, y, innerW, N, A, H, false);
    return Math.max(minH, y + 32);
  }

  Flyer.register('swiss-grid', 'Swiss Grid', renderSwissGrid);
  Flyer.register('right-sidebar', 'Right Panel', renderRightSidebar);
  Flyer.register('centered-showcase', 'Centered Showcase', renderCenteredShowcase);
  Flyer.register('bento-clean', 'Modern Bento', renderBento);
  Flyer.register('duotone-horizon', 'Duotone Horizon', renderDuotoneHorizon);
  Flyer.register('monograph', 'Minimal Monograph', renderMonograph);
})();
