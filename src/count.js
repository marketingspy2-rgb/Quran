// The anonymous count: how many opened the app, started a story, finished one, and came back. The server side, and
// the list of what is counted, is worker/count.js. Nothing here can tell one visitor from another: no cookie, no id.
// This device keeps three small facts for itself (the day of its first visit, the day of its last one, and whether
// its first return within a week was already counted) and only ever tells the server «one more of this kind».
// Not counted at all: a browser that asks not to be tracked, automated browsers, the editor at work, and any device
// opened once at #nocount (the team's own phones; #count turns it back on).
const COUNT = (() => {
'use strict';
const KEY = 'qisas-count', OFF = 'qisas-nocount';
const lang = document.documentElement.lang || 'ar';
// The day in Riyadh: the same day the server files the count under.
const day = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function off() {
  const n = navigator;
  if ((document.documentElement.dataset || {}).film) return true; // a scene in a frame: the app around it is what is open
  try { if (localStorage.getItem(OFF) === '1') return true; } catch (e) { return true; }
  return !!n.webdriver || n.globalPrivacyControl === true || n.doNotTrack === '1' || window.doNotTrack === '1' || !location.protocol.startsWith('http');
}
function post(list, then) {
  try {
    fetch('/api/count', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ l: lang, e: list }) })
      .then(r => { if (r.status === 204 && then) then(); }).catch(() => {});
  } catch (e) {}
}
// One thing that happened (a story started or finished, a share, an install). Things that happen in the same moment
// (a short story started and finished in one scroll) go in one request.
let queue = [], timer = 0;
function flush() {
  timer = 0;
  if (!queue.length) return;
  post(queue.splice(0, 8));
  if (queue.length) timer = setTimeout(flush, 500);
}
function ev(name, key) {
  if (off()) return;
  queue.push([name, String(key)]);
  // Sent right away, while the page is open: a request that only starts as the page closes does not always get out
  // (measured with the offline worker in place), so nothing waits for that moment.
  if (!timer) timer = setTimeout(flush, 60);
}
// Leaving the page with something still waiting: try it now anyway.
addEventListener('pagehide', () => { clearTimeout(timer); flush(); });
// Once per page load. how: 'app' | 'story' | 'kids' | 'sec', the kind of address the visitor came in on.
// known: this device had the app's saved progress before the count existed; lastDay: the last day it read, if known.
function open(how, known, lastDay) {
  if (off()) return;
  let s = null;
  // no storage, no count: every load would look like a new visitor
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return; }
  const t = day();
  if (s && s.l === t) return;
  const list = [];
  if (!s && !known) { s = { f: t }; list.push(['day', 'new:' + how]); }
  else {
    // (a reader from before the count: its first day is not known, so it is never counted as a first-week return)
    if (!s) s = { f: /^\d{4}-\d\d-\d\d$/.test(lastDay || '') ? lastDay : '2026-01-01', l: /^\d{4}-\d\d-\d\d$/.test(lastDay || '') ? lastDay : '', r: 1 };
    list.push(['day', 'back:' + how]);
    const g = s.l ? gap(s.l, t) : 999;
    list.push(['back', g <= 1 ? '1' : g <= 7 ? '7' : g <= 30 ? '30' : 'more']);
    if (!s.r && gap(s.f, t) <= 7) { s.r = 1; list.push(['ret7', '1']); }
  }
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) list.push(['pwa', '1']);
  s.l = t;
  // The day is marked on this device only once the server has it, so a visit with no connection is tried again.
  post(list, () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} });
}
// #nocount / #count: take this device out of the count, or put it back.
function mute(on) { try { if (on) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF); } catch (e) {} }
return { ev, open, mute };
})();
