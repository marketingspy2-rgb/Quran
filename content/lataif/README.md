# لطائف القرآن

`lataif.json` holds every note of the «لطائف القرآن» section, in mushaf order. Draft: it still needs a shar'i review before publishing.

Each item: `id`, surah `s`, ayah `a` (`"7"` or `"7-9"`), Madinah mushaf page `p` (and `pe`, the last page, when the verse range runs onto the next page), `juz`, `type` (one of the 8 kinds in `scripts/lataif.mjs`), `title`, `quote` (exact verse words, Tanzil simple text with tashkeel), `body` (Saudi conversational Arabic, written for a first-time reader), optional `pair` (the other verse, for `mutashabih`), `src` (1 or 2 tafsir books, each with a verbatim quote `q`), optional `flag` (a note for the shar'i reviewer: kept here, never shipped), `batch`.

How it was made: writers worked page by page from full local copies of 12 tafsir books (spa5k/tafsir_api). A validator checked every verse quote letter by letter and checked that every `src.q` really appears in that book at that verse (ignoring tashkeel and hamza forms), then an independent reviewer re-read each note against its source. The writing tools, brief and review reports live in the project files under `lataif/`; `tools/assemble.mjs` writes this file.

The build (`scripts/lataif.mjs`) refuses malformed items and writes `dist/lataif/index.json` plus one `dist/lataif/s/<surah>.json` per surah. The app fetches them when the section opens.
