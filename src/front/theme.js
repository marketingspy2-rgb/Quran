/* before the first paint: the reader's text size (taken over from the app before this one the first time) */
(function () {
  var sz = null;
  try {
    var L = localStorage, o;
    if (L.getItem('p2-size') == null && (o = JSON.parse(L.getItem('qisas-v2') || 'null'))) L.setItem('p2-size', ['s', 'm', 'l', 'xl', 'xl'][o.size == null ? 1 : o.size] || 'm');
    sz = L.getItem('p2-size');
  } catch (e) {}
  if (sz === 's' || sz === 'l' || sz === 'xl') document.documentElement.setAttribute('data-size', sz);
})();
