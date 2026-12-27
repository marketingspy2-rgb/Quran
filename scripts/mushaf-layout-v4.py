# Builds the clean mushaf page assets (public/mushaf) from the King Fahd Complex 1441 edition, the one in the Complex's own
# digital mushaf (dm.qurancomplex.gov.sa) and in its QCF4 fonts: one font per page (f/NNN.woff2) and the line layout per juz
# (l/jNN.json). Run once by hand; the output is committed. Replaces scripts/mushaf-layout.py (QCF2, 1421 edition).
# Inputs (not in the repo):
#  - the official QCF4 fonts QCF4_Hafs_NN_W.ttf from github.com/nuqayah/qpc-fonts (mushaf-v4-hafs/). The Complex allows
#    free use, websites and apps included (dm.qurancomplex.gov.sa/rights). The fonts are only subset here (each page's own
#    glyphs, no hinting).
#  - the 1441 line layout (which glyph sits on which line, surah headers, basmala lines) from the npm package quran-qcf4,
#    pages/NNN.json (JSON data MIT). Its own font files are not used.
# The pages hold the same ayat as before (checked for all 604), so the explanations need no change.
# Usage: python3 scripts/mushaf-layout-v4.py [nofonts] [pages=1,2,3]   (paths at the top)
import json, sys, statistics
from fontTools.ttLib import TTFont
from fontTools import subset
L = '/tmp/src/npm/package/pages/%03d.json'; F = '/tmp/src/qf/mushaf-v4-hafs/%s_W.ttf'
D = '/home/user/Quran/public/mushaf'
BISMS = {0xF8D6, 0xF8D7, 0xF8DD}   # the basmala line: one glyph in QCF4_Hafs_01 (three forms; all kept in page 1's font)
args = dict(a.split('=', 1) if '=' in a else (a, '1') for a in sys.argv[1:])
FONTPAGES = {int(x) for x in args['pages'].split(',')} if 'pages' in args else set(range(1, 605))
FONTS = {}
def font(name):
    if name not in FONTS: FONTS[name] = TTFont(F % name)
    return FONTS[name]
out = {}
for pg in range(1, 605):
    d = json.load(open(L % pg))
    fname = d['font']; f = font(fname); cm = f.getBestCmap(); hm = f['hmtx']
    wid = lambda s: sum(hm[cm[ord(c)]][0] for c in s if c != ' ')
    lines = []; sur = set()
    for ln in d['lines']:
        ws = ln['words']; t = ws[0]['type']
        if t == 'surah_header': lines.append({'h': int(ws[0]['sura'])}); continue
        if t == 'bismillah': assert ws[0]['code'] in BISMS, pg; lines.append({'b': ws[0]['code']}); continue
        runs = []
        for w in ws:
            assert w['font'] == fname and w['code'] in cm, (pg, w)
            g = chr(w['code']); k = w['verse_key']; sur.add(int(k.split(':')[0]))
            if runs and runs[-1][0] == k: runs[-1][1] += ' ' + g
            else: runs.append([k, g])
        lines.append({'r': runs, '_w': wid(''.join(r[1] for r in runs))})
    wl = [x['_w'] for x in lines if 'r' in x]
    full = statistics.median(wl)
    for x in lines:
        if 'r' in x:
            if pg <= 2 or x['_w'] < full * .93: x['c'] = 1
            del x['_w']
    out[pg] = {'p': pg, 'l': lines, 's': sorted(sur)}
    if 'nofonts' in args or pg not in FONTPAGES: continue
    used = {ord(c) for x in lines for r in x.get('r', []) for c in r[1] if c != ' '}
    g = TTFont(F % fname)
    if pg == 1:
        assert fname == 'QCF4_Hafs_01'; used |= BISMS
    o = subset.Options(); o.flavor = 'woff2'; o.hinting = False; o.desubroutinize = True; o.layout_features = ['*']; o.notdef_outline = False; o.name_IDs = ['*']; o.name_languages = ['*']
    sb = subset.Subsetter(o); sb.populate(unicodes=used); sb.subset(g)
    g.flavor = 'woff2'; g.save(f'{D}/f/{pg:03d}.woff2')
juz = lambda pg: 1 if pg <= 21 else min(30, (pg - 22) // 20 + 2)
G = {}
for pg, v in out.items(): G.setdefault(juz(pg), {})[pg] = v
for j, gg in G.items(): json.dump(gg, open(f'{D}/l/j{j:02d}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('written', len(out))
