// «شكل مرح» (src/skin-kids.css): the hand-written rules restyle the shared parts (buttons, tabs, home, cards...). The
// sections each have their own small cards; this finds them in the app's styles (a rule with the page's surface colour,
// rounded corners and padding) and gives them the same floating-card look, so a new section gets it without a new rule.
// Only the shadow changes (a white rim, a soft base under the card): no border, so no size or layout moves.
export function kidsCards(css) {
  const out = new Set();
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of flat.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
    const body = m[2];
    if (!/background:var\(--surface\)\s*(;|$)/.test(body)) continue;
    if (!/border-radius:(var\(--r-(md|lg)\)|1[2-9]px|2\dpx)/.test(body) || !/padding/.test(body)) continue;
    for (let s of m[1].split(',')) {
      s = s.trim();
      if (!s || /::|:hover|:active|:focus|data-theme|^:root|^html|^body|^\.sheet\b|^\.tabs\b/.test(s)) continue;
      if (/button|opt\b|-opt|tags|\sa$|\sa\[|btn/.test(s)) continue; // tappable things are buttons, not floating cards
      out.add(s);
    }
  }
  if (!out.size) return '';
  const list = [...out].sort().join(',');
  return `[data-skin="kids"] body :where(${list}){box-shadow:inset 0 0 0 2.5px var(--kd-card-edge),0 4px 0 var(--kd-card-socle),0 10px 20px -6px rgba(20,40,80,.16)}\n`;
}
