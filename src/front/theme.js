/* before the first paint: the reader's theme and text size (taken over from the app before this one the first time), and a cream loading screen when the app opens on the mushaf */
(function () {
  var d = document.documentElement, th = null, sz = null, tp = null, h = location.hash;
  try {
    var L = localStorage, o = {};
    if (L.getItem('p2-theme') == null && L.getItem('p2-size') == null && (o = JSON.parse(L.getItem('qisas-v2') || 'null'))) {
      if (o.theme === 'dark' || o.theme === 'light') L.setItem('p2-theme', o.theme);
      L.setItem('p2-size', ['s', 'm', 'l', 'xl', 'xl'][o.size == null ? 1 : o.size] || 'm');
    }
    th = L.getItem('p2-theme'); sz = L.getItem('p2-size'); tp = L.getItem('p2-tpl');
  } catch (e) {}
  if (th === 'dark' || (th !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches)) d.setAttribute('data-theme', 'dark');
  if (sz === 's' || sz === 'l' || sz === 'xl') d.setAttribute('data-size', sz);
  d.setAttribute('data-tpl', tp === 'sawalef' ? tp : 'rizma');
  if (h.length < 2 || /^#(m\d|mushaf|home)/.test(h)) d.className += ' boot-m';
})();
