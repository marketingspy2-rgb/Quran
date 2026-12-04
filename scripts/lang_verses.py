"""Clean the published verse-meaning translations into the app's format.
Usage: python3 scripts/lang_verses.py <lang> content-<lang>/verses.json   (out: array, index = surah number, each an array of ayah texts; index 0 = null)
Sources (fawazahmed0/quran-api mirror of tanzil.net / quranenc.com), see LANGS below. Only mechanical cleaning:
footnote markers and verse numbers the source glued into the text, typewriter quotes, Arabic presentation forms.
The words themselves are never changed."""
import json, re, sys, unicodedata, os
# the downloaded editions: raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/<name>.json
SRC = os.environ.get('VERSES_SRC', '/mnt/project-files/translations/source')
LANGS = {
  'id': 'ind-kingfahdcomplex', 'ur': 'urd-muhammadjunagar', 'tr': 'tur-diyanetisleri',
  'fr': 'fra-muhammadhameedu', 'bn': 'ben-abubakrzakaria', 'ms': 'msa-abdullahmuhamma',
}
def pres(t):  # Arabic presentation forms (ﻻ, ﷲ...) -> normal letters
  return ''.join(unicodedata.normalize('NFKC', c) if 0xFB50 <= ord(c) <= 0xFDFF or 0xFE70 <= ord(c) <= 0xFEFF else c for c in t)
def clean(lang, t):
  t = t.replace(' ', ' ')
  if lang == 'id':
    t = t.replace('`', '’')
    t = re.sub(r"(?<=[^\s\d(])\d+(?=[\s,.;:!?)\]’'\"”]|$)", '', t)  # footnote numbers glued to a word: Al-Qur’ān)11
    t = re.sub(r"(?<=[A-Za-zā-žḀ-ỿ’)\"”]) \d+(?=[\s,.;:!?)\]’'\"”]|$)", '', t)  # or after a space: Bani Isrā’īl 41,
    t = re.sub(r"(?<![\d-])(?<!tanggal)(?<!tahun) ?\d{2,4}[ab]?(?=([(a-z\s,.;:!?)\]’'\"”]|$))", lambda m: ' ' if re.match(r'[(a-z]', m.group(1) or '') else '', t)  # 138b. / 343salat / 566(
  if lang == 'bn':
    t = re.sub(r'\s*\[[\s\u200c]*[০-৯0-9]+।?\]?', lambda m: '।' if '।' in m.group(0) else '', t)  # footnote markers [১] (also [১।], [ ৩], [২ unclosed)
    t = re.sub(r'^\s*[০-৯0-9]+\.\s*', '', t)        # a verse number at the start: "২. "
  if lang == 'fr':
    t = re.sub(r'\s*\[\d+\]', '', t)  # footnote markers [1007]
  if lang == 'ms':
    t = re.sub(r"`\s*([^`']*?)\s*'", r'‘\1’', t).replace('`', '‘')  # typewriter quotes `Jadilah engkau '
  if lang == 'ur':
    t = pres(t)
  return re.sub(r'\s+', ' ', t).strip()
def build(lang):
  q = json.load(open(os.path.join(SRC, LANGS[lang] + '.json')))['quran']
  out = [None] + [[] for _ in range(114)]
  for x in q: out[x['chapter']].append(clean(lang, x['text']))
  assert sum(len(s) for s in out[1:]) == 6236
  return out
if __name__ == '__main__':
  lang, dest = sys.argv[1], sys.argv[2]
  v = build(lang)
  json.dump(v, open(dest, 'w'), ensure_ascii=False)
  print(lang, LANGS[lang], 'ok', sum(len(s) for s in v[1:]), 'ayahs')
