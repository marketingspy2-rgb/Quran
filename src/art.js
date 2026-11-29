// Visual identity per surah: a palette and an abstract motif taken from the surah's own imagery
// (the dawn in الفجر, the night in الليل, the river in الكوثر...). Drawn as SVG, no images.
const ART = {
  78:  { m: 'hills',  p: ['#16233F', '#4B6CB7', '#F6C177'] },
  79:  { m: 'rays',   p: ['#221838', '#6B4FA3', '#F29E7A'] },
  80:  { m: 'one',    p: ['#0F3D3E', '#3E8E7E', '#F3E0B5'] },
  81:  { m: 'spiral', p: ['#140E27', '#E2563C', '#F7B32B'] },
  82:  { m: 'split',  p: ['#0B1D33', '#2F6690', '#E8E3D3'] },
  83:  { m: 'bars',   p: ['#36231A', '#B5835A', '#F0D9B5'] },
  84:  { m: 'split',  p: ['#2D0F3A', '#C2477F', '#FFD1A1'] },
  85:  { m: 'orbit',  p: ['#0A1128', '#3F5AA6', '#FFE66D'] },
  86:  { m: 'stars',  p: ['#070B1A', '#1E3A8A', '#FDE68A'] },
  87:  { m: 'rise',   p: ['#0E3B43', '#4FB3BF', '#F4F1DE'] },
  88:  { m: 'waves',  p: ['#1F1235', '#6A2C70', '#F08A5D'] },
  89:  { m: 'dawn',   p: ['#1C2541', '#E07A5F', '#F2CC8F'] },
  90:  { m: 'path',   p: ['#3D2C2E', '#C97B63', '#F3D9B1'] },
  91:  { m: 'sun',    p: ['#6E1A1A', '#F25C05', '#FFD166'] },
  92:  { m: 'moon',   p: ['#0B132B', '#3A506B', '#E0E1DD'] },
  93:  { m: 'sun',    p: ['#C8553D', '#F28F3B', '#FFF1D0'] },
  94:  { m: 'rings',  p: ['#0D5C63', '#44A1A0', '#E9F5DB'] },
  95:  { m: 'one',    p: ['#3B1F2B', '#8E3B62', '#E7B7C8'] },
  96:  { m: 'rays',   p: ['#1A1A2E', '#E94560', '#F5E6CA'] },
  97:  { m: 'stars',  p: ['#10002B', '#5A189A', '#E0AAFF'] },
  98:  { m: 'one',    p: ['#0B3C49', '#2EC4B6', '#CBF3F0'] },
  99:  { m: 'quake',  p: ['#2E1F14', '#A0522D', '#F4A259'] },
  100: { m: 'path',   p: ['#4A2511', '#D98E04', '#F7E1A0'] },
  101: { m: 'rings',  p: ['#1A0B0B', '#B23A48', '#FCB9B2'] },
  102: { m: 'bars',   p: ['#1D2D44', '#748CAB', '#F0EBD8'] },
  103: { m: 'dawn',   p: ['#2B193D', '#E76F51', '#F4A261'] },
  104: { m: 'split',  p: ['#1B1B1E', '#C1121F', '#FDF0D5'] },
  105: { m: 'dots',   p: ['#264653', '#2A9D8F', '#E9C46A'] },
  106: { m: 'path',   p: ['#5C3D2E', '#E0A458', '#FFF1D6'] },
  107: { m: 'one',    p: ['#2F3E46', '#84A98C', '#E8F1E4'] },
  108: { m: 'waves',  p: ['#03045E', '#0096C7', '#CAF0F8'] },
  109: { m: 'halves', p: ['#14213D', '#FCA311', '#E5E5E5'] },
  110: { m: 'rays',   p: ['#3D1E6D', '#F7B801', '#FFF3C4'] },
  111: { m: 'rope',   p: ['#2B1A12', '#D2691E', '#FFB703'] },
  112: { m: 'one',    p: ['#0F172A', '#64748B', '#F8FAFC'] },
  113: { m: 'dawn',   p: ['#0D1B2A', '#F4A261', '#FFE8D6'] },
  114: { m: 'dots',   p: ['#1F2041', '#4B3F72', '#FFC857'] },
};

// Surahs 1-77: a motif drawn from each surah's imagery (the cave, the ants, the light, the web...)
// and a palette generated from its number, so every surah keeps one look everywhere.
const MOTIF = 'rise one rays halves dots path split bars rope waves waves stars rays rise stars dots stars hills one path orbit rings rise rays split waves dots path spiral halves one moon bars hills orbit sun bars one path dawn split rings dots spiral quake waves one rise halves one waves hills stars moon orbit quake bars one split halves bars path split halves rings one orbit path quake rise waves stars moon one dawn sun waves'.split(' ');
function hsl2hex(h, s, l) {
  s /= 100; l /= 100;
  const f = n => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}
for (let n = 1; n <= 77; n++) {
  const h = (n * 137.508 + 200) % 360;
  ART[n] = { m: MOTIF[n - 1], p: [hsl2hex(h, 48, 13), hsl2hex((h + 24) % 360, 52, 44), hsl2hex((h + 48) % 360, 82, 82)] };
}

// Editorial shelves on the home screen (grouping only, no claims about the text).
const SHELVES = [
  { t: 'قصص الأنبياء', d: 'أنبياء وأقوامهم، قصة ورا قصة', n: [12, 19, 20, 21, 11, 28, 71, 38, 18, 14] },
  { t: 'مشاهد من يوم القيامة', d: 'سور تاخذك لذاك اليوم كأنك تشوفه', n: [78, 79, 81, 82, 84, 88, 99, 101, 56, 69] },
  { t: 'عن النبي ﷺ', d: 'مواقف من حياته، وكلام نزل له هو', n: [93, 94, 108, 96, 80, 110, 48, 33] },
  { t: 'البيت والناس', d: 'سور تبني البيت والعلاقات', n: [24, 49, 65, 66, 58, 31] },
  { t: 'قبل لا تنام', d: 'سور قصيرة كان النبي ﷺ يقرأها قبل النوم', n: [112, 113, 114] },
  { t: 'قصص وأحداث', d: 'ناس وأقوام وأحداث صارت فعلًا', n: [105, 106, 85, 89, 91, 111, 18, 34] },
];

function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
let artUid = 0;

// Painted covers (public/covers/<key>.webp) replace the drawn motif wherever one exists.
// The build fills COVERS with the keys it finds: a surah number ("114"), or a named key ("p-adam") passed by the caller.
const COVERS = new Set(/*COVERS*/[]);
// Scene pictures (public/pictures/<key>.webp, 16:9) for kids stories ("k-<slug>") and section entries ("x-<section>-<id>").
const PICS = new Set(/*PICS*/[]);
const picSrc = key => PICS.has(key) ? `pictures/${key}.webp` : null;
function picHTML(key, alt, cls) {
  const src = picSrc(key);
  return src ? `<figure class="pic${cls ? ' ' + cls : ''}"><img src="${src}" alt="${String(alt || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}" width="1280" height="720" loading="lazy" decoding="async"></figure>` : '';
}
const coverKey = (num, key) => key ? (COVERS.has(key) ? key : null) : (COVERS.has(String(num)) ? String(num) : null);
function artSVG(num, key) {
  const k = coverKey(num, key);
  return k ? `<img class="art art-img" src="covers/${k}.webp" alt="" loading="lazy" decoding="async">` : drawArtSVG(num);
}

// Returns an <svg> string, 300x400 design space, sliced to fill any box.
function drawArtSVG(num) {
  const a = ART[num] || { m: 'one', p: ['#222', '#555', '#ddd'] };
  const [c1, c2, c3] = a.p;
  const r = rng(num * 7919);
  const id = 'a' + (++artUid);
  const R = (lo, hi) => lo + r() * (hi - lo);
  let g = '';
  const defs = `<linearGradient id="${id}b" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="${id}g"><stop offset="0" stop-color="${c3}" stop-opacity=".85"/><stop offset="1" stop-color="${c3}" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}h"><stop offset="0" stop-color="${c2}" stop-opacity=".9"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}s" cx=".42" cy=".38"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="${c3}"/><stop offset="1" stop-color="${c3}" stop-opacity=".9"/></radialGradient>`;
  // soft mesh blobs
  g += `<circle cx="${R(0, 300)}" cy="${R(0, 160)}" r="${R(140, 200)}" fill="url(#${id}h)" opacity=".7"/>`;
  g += `<circle cx="${R(0, 300)}" cy="${R(220, 400)}" r="${R(120, 180)}" fill="url(#${id}g)" opacity=".35"/>`;
  const stars = (n, y1 = 0, y2 = 400) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${R(0, 300).toFixed(1)}" cy="${R(y1, y2).toFixed(1)}" r="${R(.5, 1.9).toFixed(2)}" fill="${c3}" opacity="${R(.35, 1).toFixed(2)}"/>`; return s; };
  switch (a.m) {
    case 'sun':
      g += `<circle cx="150" cy="230" r="150" fill="url(#${id}g)" opacity=".55"/><circle cx="150" cy="230" r="78" fill="url(#${id}s)"/>`;
      for (let i = 0; i < 3; i++) g += `<circle cx="150" cy="230" r="${105 + i * 30}" fill="none" stroke="${c3}" stroke-opacity="${.3 - i * .08}" stroke-width="1.5"/>`;
      break;
    case 'moon':
      g += stars(55) + `<circle cx="185" cy="140" r="110" fill="url(#${id}g)" opacity=".35"/><mask id="${id}m"><rect width="300" height="400" fill="#fff"/><circle cx="214" cy="118" r="58" fill="#000"/></mask><circle cx="185" cy="140" r="62" fill="${c3}" mask="url(#${id}m)"/>`;
      break;
    case 'stars':
      g += stars(90) + `<circle cx="205" cy="125" r="120" fill="url(#${id}g)" opacity=".5"/><path d="M205 70 L214 116 L260 125 L214 134 L205 180 L196 134 L150 125 L196 116Z" fill="${c3}"/>`;
      break;
    case 'dawn':
      g += stars(30, 0, 150) + `<circle cx="150" cy="270" r="190" fill="url(#${id}g)" opacity=".75"/><circle cx="150" cy="270" r="72" fill="url(#${id}s)"/><rect y="270" width="300" height="130" fill="${c1}" opacity=".88"/>`;
      for (let i = 0; i < 6; i++) g += `<rect x="${R(-40, 120)}" y="${285 + i * 18}" width="${R(120, 260)}" height="2" rx="1" fill="${c3}" opacity="${.5 - i * .07}"/>`;
      break;
    case 'waves':
      for (let k = 0; k < 5; k++) {
        const y = 190 + k * 42, amp = R(10, 24), ph = R(0, 6);
        let d = `M0 ${y}`; for (let x = 0; x <= 300; x += 10) d += ` L${x} ${(y + Math.sin(x / 38 + ph) * amp).toFixed(1)}`;
        g += `<path d="${d} L300 400 L0 400Z" fill="${k % 2 ? c3 : c1}" opacity="${(.18 + k * .12).toFixed(2)}"/>`;
      }
      g += `<circle cx="${R(60, 240)}" cy="110" r="34" fill="url(#${id}s)" opacity=".9"/>`;
      break;
    case 'rings': case 'quake':
      for (let i = 0; i < 9; i++) {
        const rr = 22 + i * 26;
        if (a.m === 'quake') { let d = ''; for (let t = 0; t <= 64; t++) { const an = t / 64 * Math.PI * 2, j = rr + Math.sin(t * 5 + i) * (2 + i * 1.6); d += (t ? 'L' : 'M') + (150 + Math.cos(an) * j).toFixed(1) + ' ' + (210 + Math.sin(an) * j).toFixed(1); } g += `<path d="${d}Z" fill="none" stroke="${c3}" stroke-opacity="${(.9 - i * .09).toFixed(2)}" stroke-width="1.6"/>`; }
        else g += `<circle cx="150" cy="210" r="${rr}" fill="none" stroke="${c3}" stroke-opacity="${(.95 - i * .1).toFixed(2)}" stroke-width="${(2.4 - i * .18).toFixed(2)}"/>`;
      }
      g += `<circle cx="150" cy="210" r="12" fill="${c3}"/>`;
      break;
    case 'orbit':
      g += stars(50);
      for (let i = 0; i < 4; i++) g += `<ellipse cx="150" cy="200" rx="${60 + i * 34}" ry="${24 + i * 14}" transform="rotate(${-24 + i * 6} 150 200)" fill="none" stroke="${c3}" stroke-opacity="${.75 - i * .14}" stroke-width="1.4"/>`;
      for (let i = 0; i < 4; i++) { const an = R(0, 6.28), rx = 60 + i * 34, ry = 24 + i * 14; g += `<circle cx="${(150 + Math.cos(an) * rx).toFixed(1)}" cy="${(200 + Math.sin(an) * ry).toFixed(1)}" r="${R(3, 7).toFixed(1)}" fill="${c3}"/>`; }
      g += `<circle cx="150" cy="200" r="22" fill="url(#${id}s)"/>`;
      break;
    case 'split':
      g += `<path d="M0 0 H300 V150 L170 230 L195 260 L0 330Z" fill="${c1}" opacity=".55"/><path d="M0 345 L210 268 L184 238 L300 168 V400 H0Z" fill="${c3}" opacity=".16"/><path d="M0 338 L203 262 L177 234 L300 160" fill="none" stroke="${c3}" stroke-width="3"/><path d="M0 338 L203 262 L177 234 L300 160" fill="none" stroke="${c3}" stroke-width="14" stroke-opacity=".18"/>`;
      g += stars(24, 0, 200);
      break;
    case 'halves':
      g += `<rect width="150" height="400" fill="${c1}" opacity=".7"/><circle cx="150" cy="200" r="80" fill="url(#${id}s)"/><rect width="150" height="400" fill="${c1}" opacity=".55"/><line x1="150" y1="40" x2="150" y2="360" stroke="${c3}" stroke-width="2"/>`;
      break;
    case 'spiral': {
      let d = ''; for (let t = 0; t <= 520; t++) { const an = t / 26, rr = 3 + t * .36; d += (t ? 'L' : 'M') + (150 + Math.cos(an) * rr).toFixed(1) + ' ' + (200 + Math.sin(an) * rr).toFixed(1); }
      g += `<path d="${d}" fill="none" stroke="${c3}" stroke-width="2" stroke-opacity=".9"/><circle cx="150" cy="200" r="60" fill="url(#${id}g)"/>` + stars(30);
      break;
    }
    case 'dots':
      for (let y = 30; y < 400; y += 22) for (let x = 18; x < 300; x += 22) { const d = Math.hypot(x - 150, y - 230); g += `<circle cx="${x + R(-3, 3)}" cy="${y + R(-3, 3)}" r="${(R(1.6, 4) * (1.25 - d / 300)).toFixed(2)}" fill="${c3}" opacity="${Math.max(.08, 1 - d / 240).toFixed(2)}"/>`; }
      break;
    case 'one':
      g += `<circle cx="150" cy="190" r="140" fill="url(#${id}g)" opacity=".55"/><circle cx="150" cy="190" r="86" fill="url(#${id}s)"/><ellipse cx="150" cy="330" rx="90" ry="10" fill="${c1}" opacity=".35"/>`;
      break;
    case 'rays':
      for (let i = 0; i < 26; i++) { const an = Math.PI + (i + .5) / 26 * Math.PI; g += `<line x1="150" y1="420" x2="${(150 + Math.cos(an) * 520).toFixed(1)}" y2="${(420 + Math.sin(an) * 520).toFixed(1)}" stroke="${c3}" stroke-opacity="${R(.08, .5).toFixed(2)}" stroke-width="${R(1, 5).toFixed(1)}"/>`; }
      g += `<circle cx="150" cy="420" r="120" fill="url(#${id}g)"/><circle cx="150" cy="420" r="46" fill="${c3}"/>`;
      break;
    case 'rise':
      for (let i = 0; i < 8; i++) g += `<path d="M${30 + i * 8} ${360 - i * 4} Q150 ${300 - i * 34} ${270 - i * 8} ${360 - i * 4}" fill="none" stroke="${c3}" stroke-opacity="${(.2 + i * .1).toFixed(2)}" stroke-width="1.5"/>`;
      g += `<circle cx="150" cy="96" r="70" fill="url(#${id}g)"/><circle cx="150" cy="96" r="18" fill="${c3}"/>` + stars(20, 0, 200);
      break;
    case 'hills':
      g += stars(40, 0, 190) + `<circle cx="210" cy="150" r="90" fill="url(#${id}g)" opacity=".7"/><circle cx="210" cy="150" r="26" fill="${c3}"/>`;
      g += `<path d="M0 290 L60 220 L110 270 L170 190 L240 260 L300 210 V400 H0Z" fill="${c2}" opacity=".55"/><path d="M0 330 L80 260 L140 310 L210 250 L300 300 V400 H0Z" fill="${c1}" opacity=".85"/><path d="M0 370 L90 320 L170 360 L250 325 L300 345 V400 H0Z" fill="${c1}"/>`;
      break;
    case 'path': {
      let d = 'M40 410'; let x = 40; for (let y = 380; y > 40; y -= 60) { x = x < 150 ? R(170, 260) : R(40, 130); d += ` Q${x > 150 ? 300 : 0} ${y + 30} ${x} ${y}`; }
      g += `<path d="${d}" fill="none" stroke="${c3}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c3}" stroke-opacity=".18" stroke-width="16"/>`;
      g += `<circle cx="${x}" cy="40" r="60" fill="url(#${id}g)"/><circle cx="${x}" cy="40" r="10" fill="${c3}"/>`;
      break;
    }
    case 'bars':
      for (let i = 0; i < 9; i++) { const h = 40 + i * i * 3.4 + R(0, 20); g += `<rect x="${18 + i * 30}" y="${370 - h}" width="18" height="${h}" rx="9" fill="${c3}" opacity="${(.25 + i * .08).toFixed(2)}"/>`; }
      g += `<circle cx="80" cy="110" r="90" fill="url(#${id}g)" opacity=".5"/>`;
      break;
    case 'rope':
      for (let k = 0; k < 6; k++) { let d = ''; for (let y = -10; y <= 410; y += 8) d += (y > -10 ? 'L' : 'M') + (150 + Math.sin(y / 30 + k * 1.05) * (36 + k * 6)).toFixed(1) + ' ' + y; g += `<path d="${d}" fill="none" stroke="${c3}" stroke-opacity="${(.25 + k * .12).toFixed(2)}" stroke-width="${(1.5 + k * .5).toFixed(1)}"/>`; }
      g += `<circle cx="150" cy="340" r="110" fill="url(#${id}g)" opacity=".7"/>`;
      break;
  }
  return `<svg class="art" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs><rect width="300" height="400" fill="url(#${id}b)"/>${g}</svg>`;
}

// A text colour from the surah's palette that stays readable on the page background.
function lum(hex) { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function inkFor(num, bg) {
  const p = (ART[num] || { p: [] }).p;
  const ok = [p[1], p[2], p[0]].filter(Boolean).filter(c => contrast(c, bg) >= 4.2);
  return ok[0] || null;
}
