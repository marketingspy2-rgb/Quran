// The page's script policy: scripts may come only from the app's own address, or be one of the small scripts written
// in the page itself, each allowed by the SHA-256 of its exact text. The page is put together as it is served (the
// settings and a story's first lines go into it), so the list is made from the page as it is sent.
// No inline event handlers (onclick="...") and no eval: anything else a page might carry in is refused by the browser.

const enc = new TextEncoder();
const b64 = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
const BASE = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'";
// The scripts written in the page (not <script src=...>), as the browser hashes them: the exact text between the tags.
const INLINE = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi;

export async function scriptPolicy(html) {
  const hashes = new Set();
  for (const m of html.matchAll(INLINE)) hashes.add("'sha256-" + b64(await crypto.subtle.digest('SHA-256', enc.encode(m[1]))) + "'");
  return BASE + "; script-src 'self' " + [...hashes].join(' ');
}
export const basePolicy = BASE;
