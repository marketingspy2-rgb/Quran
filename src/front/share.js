// «شارك» on an ayah: a picture of its own lines from the mushaf page (a green band on the ayah, the rest faded) with the
// first of its explanation, or a carousel of the whole explanation with its headings and coloured verses. Drawn on a
// canvas in the page's own fonts, so the picture matches what the reader sees; it goes out with the link that opens this
// ayah (#m546/59:5). Below it, sharing anything else that is read: its link.
const SHARE = (() => {
'use strict';
const { bsml, names, FRAME, SN, NAMES, ICO, isH, plain } = MUSHAF;
  const C = { paper: '#FCF9F1', ink: '#1C1814', soft: '#93795A', gold: '#9C7E4E', beige: '#EADCBD', light: '#FBF6EA', band: 'rgba(120,228,170,.45)' };
  const V = 'Vazirmatn', HEAD = '#2D5A8C', VERSE = '#1E7A55';
  let K = null, PGN = 0, OWN = '', L = null, NEXTK = null, on = false, opener = null, paras = [], rich = [], mode = 'pic', size = 'story', imgs = [];
  const el = () => $('mpShr');
  const link = () => `${SITE}#m${PGN}/${K}`;
  const ref = () => { const [s, a] = K.split(':'); return `سورة ${NAMES[s] || ''} · الآية ${AR(a)}`; };
  // the older pages talk about the page and its commentators in places: those sentences do not open a picture. The new
  // pages (they end with the closing line OWN) have none, and every sentence of theirs counts.
  const META = /الصفحة|التفسير|المفسر|الآية الجاية|ذكرنا|سبق|[:：]$/;
  const sentences = () => paras.flatMap(p => p.split(/(?<=[.؟!])\s+/)).map(x => x.trim()).filter(x => x && x.length < 260 && !/[:：]$/.test(x));
  // a picture is sent alone, so a text that had to be cut never ends on a question whose answer was cut off
  const lead = (max = 230) => { const all = sentences(), ss = OWN ? all : all.filter(x => !META.test(x)); const src = ss.length ? ss : all; const t = []; for (const x of src) { if ([...t, x].join(' ').length > max) break; t.push(x); } while (t.length > 1 && t.length < src.length && /؟[»"]?$/.test(t[t.length - 1]) && t.slice(0, -1).join(' ').length >= 60) t.pop(); return t.join(' ') || (src[0] || ''); };
  function wrap(ctx, text, w) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
    if (line) out.push(line);
    return out;
  }
  // a justified Arabic line: the gaps grow, the words keep their shape (the last line of a paragraph stays to the right)
  function justify(ctx, line, xr, y, w, last) {
    const ws = line.split(' ');
    ctx.textAlign = 'right';
    if (last || ws.length < 2) { ctx.fillText(line, xr, y); return; }
    const widths = ws.map(t => ctx.measureText(t).width), gap = (w - widths.reduce((a, b) => a + b, 0)) / (ws.length - 1);
    if (gap > ctx.measureText(' ').width * 3.2) { ctx.fillText(line, xr, y); return; }
    let x = xr; ws.forEach((t, i) => { ctx.fillText(t, x, y); x -= widths[i] + gap; });
  }
  // the explanation as the popup shows it: headings, and paragraphs as words whose pieces know if they are verse (.qv)
  function toRich(html) {
    if (isH(html)) return { h: plain(html) };
    const d = document.createElement('div'); d.innerHTML = html;
    const words = []; let glue = false;
    const walk = n => {
      if (n.nodeType === 3) {
        const v = !!(n.parentElement && n.parentElement.closest('.qv'));
        n.textContent.replace(/\s+/g, ' ').split(/( )/).forEach(t => {
          if (t === ' ') { glue = false; return; }
          if (!t) return;
          if (glue && words.length) words[words.length - 1].push({ t, v }); else words.push([{ t, v }]);
          glue = true;
        });
      } else n.childNodes.forEach(walk);
    };
    walk(d);
    return words.length ? { w: words } : null;
  }
  const wW = (ctx, wd) => wd.reduce((a, p) => a + ctx.measureText(p.t).width, 0);
  function wrapW(ctx, words, w) {
    const out = []; let line = [], lw = 0; const sp = ctx.measureText(' ').width;
    for (const wd of words) { const x = wW(ctx, wd); if (line.length && lw + sp + x > w) { out.push(line); line = [wd]; lw = x; } else { lw += (line.length ? sp : 0) + x; line.push(wd); } }
    if (line.length) out.push(line);
    return out;
  }
  function justifyW(ctx, line, xr, y, w, last, ink, verse) {
    const ws = line.map(wd => wW(ctx, wd)), sp = ctx.measureText(' ').width;
    let gap = line.length > 1 ? (w - ws.reduce((a, b) => a + b, 0)) / (line.length - 1) : 0;
    if (last || line.length < 2 || gap > sp * 3.2) gap = sp;
    ctx.textAlign = 'right'; let x = xr;
    line.forEach((wd, i) => { let px = x; wd.forEach(p => { ctx.fillStyle = p.v ? verse : ink; ctx.fillText(p.t, px, y); px -= ctx.measureText(p.t).width; }); x -= ws[i] + gap; });
  }
  // a centred navy heading with a short line on each side, as in the popup
  function heading(ctx, text, cx, y, w, fs) {
    ctx.font = `700 ${fs}px ${V}`; ctx.fillStyle = HEAD; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.direction = 'rtl';
    const lines = wrap(ctx, text, w - 2 * (fs * 1.6 + 24));
    lines.forEach((ln, i) => ctx.fillText(ln, cx, y + fs * 1.5 * i + fs));
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)), my = y + fs * .62, lw = fs * 1.6;
    ctx.globalAlpha = .45; ctx.fillRect(cx - tw / 2 - 24 - lw, my, lw, 3); ctx.fillRect(cx + tw / 2 + 24, my, lw, 3); ctx.globalAlpha = 1;
    return lines.length * fs * 1.5;
  }
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  function frame(ctx, W, H) {
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(169,140,95,.5)'; ctx.lineWidth = 3; rr(ctx, 34, 34, W - 68, H - 68, 34); ctx.stroke();
    ctx.strokeStyle = 'rgba(169,140,95,.25)'; ctx.lineWidth = 1.5; rr(ctx, 48, 48, W - 96, H - 96, 26); ctx.stroke();
  }
  // the surah title, drawn like the page: the Complex's frame glyph over a beige band, the calligraphic name inside
  function title(ctx, cx, cy, w) {
    const bw = w / 8, s = +K.split(':')[0];
    ctx.save();
    ctx.fillStyle = C.beige; ctx.fillRect(cx - w / 2 + w * .006, cy - bw * .43, w * .988, bw * .86);
    ctx.fillStyle = '#FDF9F0'; ctx.beginPath(); ctx.ellipse(cx, cy, w * .245, bw * .33, 0, 0, Math.PI * 2); ctx.fill();
    ctx.font = `${bw}px qbs`; ctx.fillStyle = C.gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fw = ctx.measureText(FRAME).width; ctx.save(); ctx.translate(cx, cy); ctx.scale(w / fw, 1); ctx.fillText(FRAME, 0, 0); ctx.restore();
    ctx.font = `${bw * .6}px qsn`; ctx.fillStyle = '#2E2418'; ctx.direction = 'rtl'; ctx.fillText(SN(s), cx, cy);
    ctx.restore();
  }
  // the ayah's own lines from the page, the ayah on a green band and the rest of each line faded
  function mushaf(ctx, xr, y, w, maxH) {
    const fam = 'qp' + PGN, rows = L.filter(l => l.r && l.r.some(r => r[0] === K));
    const toks = rows.map(l => l.r.flatMap(r => r[1].split(' ').map(g => ({ g, k: r[0] }))));
    const kt = toks[toks.length - 1].filter(t => t.k === K), numTok = K !== NEXTK && kt.length ? kt[kt.length - 1] : null;
    ctx.font = `100px ${fam}`;
    const nat = toks.map(r => r.reduce((a, t) => a + ctx.measureText(t.g).width, 0));
    const fullW = Math.max(...L.filter(l => l.r && !l.c).map(l => l.r.reduce((a, r) => a + ctx.measureText(r[1].replace(/ /g, '')).width, 0))) || Math.max(...nat);
    let fs = 100 * w / fullW;
    if (rows.length * fs * 1.9 > maxH) fs = maxH / (rows.length * 1.9);
    const lh = fs * 1.9;
    ctx.font = `${fs}px ${fam}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    toks.forEach((r, i) => {
      const cy = y + lh * i + lh / 2, ws = r.map(t => ctx.measureText(t.g).width), sum = ws.reduce((a, b) => a + b, 0);
      const full = !rows[i].c, gap = full && r.length > 1 ? (w - sum) / (r.length - 1) : fs * .22;
      let x = full ? xr : xr - (w - (sum + gap * (r.length - 1))) / 2;
      const pos = r.map((t, j) => { x -= ws[j]; const p = x; x -= gap; return p; });
      const on = r.map((t, j) => t.k === K ? j : -1).filter(j => j >= 0);
      if (on.length) {
        const a = Math.min(...on.map(j => pos[j])), b = Math.max(...on.map(j => pos[j] + ws[j])), pd = lh * .16;
        ctx.fillStyle = C.band; rr(ctx, a - pd, cy - lh * .42, b - a + 2 * pd, lh * .84, lh * .28); ctx.fill();
      }
      ctx.lineJoin = 'round';   // the QCF4 letters carry their own weight; only the ayah number gets the page's thin stroke
      r.forEach((t, j) => { const col = t === numTok ? '#6E4712' : t.k === K ? C.ink : 'rgba(30,26,21,.28)'; ctx.fillStyle = col; ctx.fillText(t.g, pos[j], cy); if (t === numTok) { ctx.strokeStyle = col; ctx.lineWidth = fs * .018; ctx.strokeText(t.g, pos[j], cy); } });
    });
    ctx.direction = 'rtl';
    return rows.length * lh;
  }
  function refLine(ctx, cx, y, sz) {
    ctx.font = `600 ${sz}px ${V}`; ctx.fillStyle = C.gold; ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
    ctx.fillText(ref() + ' · صفحة ' + AR(PGN), cx, y);
  }
  function divider(ctx, cx, y, w) {
    const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, 'rgba(169,140,95,0)'); g.addColorStop(.5, 'rgba(169,140,95,.8)'); g.addColorStop(1, 'rgba(169,140,95,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - w / 2, y, w, 2);
    ctx.save(); ctx.translate(cx, y + 1); ctx.rotate(Math.PI / 4); ctx.fillStyle = C.gold; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
  }
  function para(ctx, text, xr, y, w, fs, lhK, color, maxLines) {
    ctx.font = `500 ${fs}px ${V}`; ctx.fillStyle = color; ctx.direction = 'rtl'; ctx.textBaseline = 'alphabetic';
    let lines = wrap(ctx, text, w); if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += '…'; }
    lines.forEach((ln, i) => justify(ctx, ln, xr, y + fs * lhK * i + fs, w, i === lines.length - 1));
    return lines.length * fs * lhK;
  }
  const canvas = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.direction = 'rtl'; return [c, ctx]; };
  // 1: the picture (story 1080×1920 or post 1080×1350)
  function picture() {
    const W = 1080, story = size === 'story', H = story ? 1920 : 1350, [c, ctx] = canvas(W, H), pd = 96, w = W - 2 * pd;
    frame(ctx, W, H);
    // the block is drawn on a scratch canvas, then centred between the frame and the reference line
    const [s, sx] = canvas(W, H); let y = 0;
    title(sx, W / 2, y + w / 16, w); y += w / 8 + (story ? 60 : 36);
    y += mushaf(sx, W - pd, y, w, story ? 560 : 400) + (story ? 60 : 36);
    divider(sx, W / 2, y, 300); y += story ? 70 : 50;
    // the explanation gets only the lines that fit above the reference line, so the two never overlap
    const top = story ? 150 : 110, bot = H - (story ? 220 : 170), pfs = story ? 46 : 40;
    const room = Math.max(1, Math.floor((bot - top - y - 20) / (pfs * 1.95)));
    // whole sentences only: when the ayah's own lines leave less room, the text ends at an earlier sentence, not in the middle of one
    const max = Math.min(story ? 11 : 5, room); let text = lead(story ? 420 : 230);
    sx.font = `500 ${pfs}px ${V}`;
    for (let n = text.length - 1; n > 60 && wrap(sx, text, w - 20).length > max; n = Math.min(n - 1, text.length - 1)) text = lead(n);
    y += para(sx, text, W - pd - 10, y, w - 20, pfs, 1.95, '#2E271E', max);
    const off = Math.max(top, top + (bot - top - y) / 2);
    ctx.drawImage(s, 0, 0, W, y + 20, 0, off, W, y + 20);
    refLine(ctx, W / 2, H - (story ? 150 : 110), story ? 34 : 30);
    return [c];
  }
  // 2: the carousel: the ayah first, then the explanation in slides, then where to read the rest
  function carousel() {
    const W = 1080, H = 1350, out = [], pd = 100, w = W - 2 * pd;
    let [c, ctx] = canvas(W, H); frame(ctx, W, H);
    let y = 150; title(ctx, W / 2, y, w); y += w / 8 * .7 + 60;
    y += mushaf(ctx, W - pd, y, w, 520) + 50;
    divider(ctx, W / 2, y, 300);
    ctx.font = `600 38px ${V}`; ctx.fillStyle = '#5E4B30'; ctx.textAlign = 'center'; ctx.fillText('شرحها في الصور التالية ←', W / 2, y + 90);
    refLine(ctx, W / 2, H - 110, 30); out.push(c);
    const fs = 40, lhK = 1.95, hfs = 46, top = 170, bottom = H - 150, mctx = canvas(10, 10)[1];
    let slide = null, sy = 0;
    const start = () => { [c, ctx] = canvas(W, H); frame(ctx, W, H); refLine(ctx, W / 2, 110, 28); slide = c; sy = top; out.push(c); };
    const setF = x => { x.font = `500 ${fs}px ${V}`; x.direction = 'rtl'; x.textBaseline = 'alphabetic'; };
    for (const it of rich) {
      if (it.h) {
        mctx.font = `700 ${hfs}px ${V}`;
        const hh = wrap(mctx, it.h, w - 2 * (hfs * 1.6 + 24)).length * hfs * 1.5;
        // a heading never ends a slide: it needs room for itself and two lines under it
        if (!slide || sy + (sy > top ? hfs * .9 : 0) + hh + fs * lhK * 2.4 > bottom) start();
        if (sy > top) sy += hfs * .9;
        ctx.fillStyle = HEAD; sy += heading(ctx, it.h, W / 2, sy, w, hfs) + fs * .7;
        continue;
      }
      setF(mctx);
      let lines = wrapW(mctx, it.w, w);
      while (lines.length) {
        if (!slide || sy + fs * lhK * 2 > bottom) start();
        const fit = Math.max(1, Math.floor((bottom - sy) / (fs * lhK)));
        const part = lines.slice(0, fit); lines = lines.slice(fit);
        setF(ctx);
        part.forEach((ln, i) => justifyW(ctx, ln, W - pd, sy + fs * lhK * i + fs, w, !lines.length && i === part.length - 1, '#2E271E', VERSE));
        sy += part.length * fs * lhK + (lines.length ? 0 : fs * .9);
        if (lines.length) slide = null;
      }
    }
    [c, ctx] = canvas(W, H); frame(ctx, W, H);
    title(ctx, W / 2, 470, w);
    ctx.font = `700 52px ${V}`; ctx.fillStyle = '#3B2F20'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('اقرأ شرح الصفحة كاملًا', W / 2, 700);
    ctx.font = `500 38px ${V}`; ctx.fillStyle = C.soft; ctx.fillText('مع المصحف صفحة صفحة', W / 2, 775);
    refLine(ctx, W / 2, H - 110, 30); out.push(c);
    const keep = out.length > 20 ? out.slice(0, 19).concat(out[out.length - 1]) : out;
    keep.forEach((cv, i) => { if (!i) return; const x = cv.getContext('2d'); x.font = `600 28px ${V}`; x.fillStyle = C.soft; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(AR(i + 1) + ' / ' + AR(keep.length), W / 2, H - 70); });
    return keep;
  }
  function render() {
    const e = el(); if (!e) return;
    try { imgs = mode === 'car' ? carousel() : picture(); } catch (err) { imgs = []; }
    const box = e.querySelector('.mp-prev');
    if (!imgs.length) { box.innerHTML = '<p class="mp-wait">تعذّر رسم الصورة.</p>'; return; }
    const urls = imgs.map(cv => cv.toDataURL('image/jpeg', .88));
    box.innerHTML = imgs.length > 1 ? `<div class="mp-strip">${urls.map((u, i) => `<img src="${u}" alt="صورة ${AR(i + 1)} من ${AR(urls.length)}">`).join('')}</div><span class="mp-cnt">${nn(imgs.length, 'pic')}</span>` : `<img src="${urls[0]}" alt="صورة الآية للمشاركة">`;
    e.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    e.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === size)));
    e.querySelector('.mp-opts').hidden = mode === 'car';
  }
  async function open(o) {
    const e = el(); if (!e) return;
    K = o.k; PGN = o.pg; OWN = o.own || ''; L = o.lines; NEXTK = o.nextK; on = true; opener = document.activeElement;
    // ﷺ in words: the app font has no glyph for it, and the fallback comes out as a smudge on the canvas
    const items = o.items.map(x => x.replace(/\uFDFA/g, 'صلى الله عليه وسلم'));
    paras = items.filter(x => !isH(x)).map(plain).filter(Boolean);
    rich = items.map(toRich).filter(Boolean);
    e.innerHTML = `<div class="mp-sh"><b>شارك الآية</b><button class="mp-cb" type="button" data-x aria-label="إغلاق">${ICO.x}</button></div>
      <div class="mp-seg" role="group" aria-label="نوع المشاركة"><button type="button" data-mode="pic">صورة</button><button type="button" data-mode="car">كاروسيل</button></div>
      <div class="mp-prev" aria-live="polite"><p class="mp-wait">لحظة…</p></div>
      <div class="mp-opts" role="group" aria-label="المقاس"><button type="button" data-size="story">ستوري</button><button type="button" data-size="post">بوست</button></div>
      <div class="mp-acts"><button class="sec" type="button" data-copy aria-label="انسخ الرابط">${ICO.link}</button><button class="sec" type="button" data-dl aria-label="احفظ الصور">${ICO.dl}</button><button class="go" type="button" data-share>${ICO.share}شارك</button></div>`;
    e.hidden = false; void e.offsetWidth; e.classList.add('on'); $('mpPop').inert = true; e.focus({ preventScroll: true });
    await Promise.all(['500', '600', '700'].map(w => document.fonts.load(`${w} 40px ${V}`, 'ا')).concat(bsml().catch(() => null), names().catch(() => null)));
    if (on) render();
  }
  // closed by its own ✕: the step it took goes back too, and that closes it
  const close = () => { if (on) history.back(); };
  function hide() { const e = el(); if (!on || !e) return; on = false; e.classList.remove('on'); $('mpPop').inert = false; setTimeout(() => { if (!on) { e.hidden = true; e.innerHTML = ''; imgs = []; } }, 360); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
  async function files() {
    const blobs = await Promise.all(imgs.map(cv => new Promise(r => cv.toBlob(r, 'image/jpeg', .92))));
    const [s, a] = K.split(':');
    return blobs.map((b, i) => new File([b], `${NAMES[s] || s}-${a}${blobs.length > 1 ? '-' + (i + 1) : ''}.jpg`, { type: 'image/jpeg' }));
  }
  const copy = t => { try { return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };
  function download(fs) { fs.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, i * 250)); }
  async function doShare() {
    if (!imgs.length) return;
    const fs = await files(), text = `${ref()}\n${link()}`;
    if (navigator.canShare && navigator.canShare({ files: fs })) { try { await navigator.share({ files: fs, text }); COUNT.ev('share', 'pics'); } catch (e) {} return; }
    download(fs); COUNT.ev('share', 'pics'); toast(await copy(text) ? 'حُفظت الصور، ونُسخ الرابط.' : 'حُفظت الصور.');
  }
  document.addEventListener('click', e => {
    const s = el(); if (!s || s.hidden || !s.contains(e.target)) return;
    const t = e.target.closest('button'); if (!t) return;
    if ('x' in t.dataset) return close();
    if (t.dataset.mode) { mode = t.dataset.mode; return render(); }
    if (t.dataset.size) { size = t.dataset.size; return render(); }
    if ('copy' in t.dataset) { COUNT.ev('share', 'link'); return copy(link()).then(ok => toast(ok ? 'نُسخ رابط الآية.' : link(), ok ? 2800 : 6000)); }
    if ('dl' in t.dataset) { files().then(download); COUNT.ev('share', 'pics'); return toast(imgs.length > 1 ? 'حُفظت الصور.' : 'حُفظت الصورة.'); }
    if ('share' in t.dataset) return doShare();
  });
  return { open, close, hide, isOpen: () => on };
})();

// ---------- a story or an entry: its link, through the phone's own share sheet when there is one ----------
// a story's link is its own address (/s/<slug>), which shows its title and picture where it is sent
const linkOf = h => { const st = /^s-(.+)$/.exec(h); return st && IX.story[st[1]] ? SITE + 's/' + st[1] : SITE + '#' + encodeURI(h); };
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-share-h]'); if (!b) return;
  const url = linkOf(b.dataset.shareH), title = b.dataset.t;
  if (navigator.share) { try { await navigator.share({ title, text: title, url }); COUNT.ev('share', 'link'); return; } catch (x) { if (x && x.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(title + '\n' + url); COUNT.ev('share', 'link'); toast('نُسخ الرابط.'); } catch (x) { toast(url, 6000); }
});
