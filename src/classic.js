/* classic.html, the app as it was before the mushaf came first. It still opens for ركن الصغار, وضع المعلم and correcting
   a text (#edit), and with ?all (the tests). Every other address belongs to the app itself. ?film=1: one moving scene, in
   a frame inside the app: only its stage shows, and a link in it opens in the app around the frame. */
(function () {
  var q = location.search, film = /[?&]film=1\b/.test(q), top = window.parent === window, start = location.hash;
  if (/[?&]all\b/.test(q)) return;
  function check() {
    var h = location.hash;
    if (film && !top) { if (h !== start) { try { window.parent.location.hash = h; } catch (e) {} history.replaceState(null, '', start); } return; }
    if (film || !/^#(kids|teacher|fasl|edit)\b/.test(h)) location.replace('/' + h);
  }
  check(); addEventListener('hashchange', function (e) { if (film && !top) e.stopImmediatePropagation(); check(); }, true);
  if (!film || top) return;
  var d = document.documentElement, th = /[?&]theme=(dark|light)\b/.exec(q), ids = '#mtStage,#ijStage,#inStage,#qfStage,#fdStage,#wnFStage', stage = null;
  d.setAttribute('data-film', '1');
  function tell() { if (stage) window.parent.postMessage({ film: Math.ceil(stage.getBoundingClientRect().height) }, location.origin); }
  function find() {
    var s = document.querySelector(ids); if (!s || s === stage) return;
    stage = s; s.setAttribute('data-stage', '1');
    for (var e = s.parentElement; e && e !== document.body; e = e.parentElement) e.setAttribute('data-stage-in', '1');
    if (window.ResizeObserver) new ResizeObserver(tell).observe(s);
    tell();
  }
  addEventListener('DOMContentLoaded', function () {
    new MutationObserver(function () { if (th && d.getAttribute('data-theme') !== th[1]) d.setAttribute('data-theme', th[1]); find(); }).observe(d, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-theme'] });
    find();
  });
})();
