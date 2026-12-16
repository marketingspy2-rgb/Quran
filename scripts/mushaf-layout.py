# Builds the clean mushaf page assets (public/mushaf): one font per page (f/NNN.woff2) and the line layout per juz (l/jNN.json).
# Run once by hand; the output is committed. Inputs (not in the repo):
#  - the official King Fahd Complex QCF2 page fonts QCF2NNN.ttf, from github.com/nuqayah/qpc-fonts (mushaf-v2/, a copy of
#    qurancomplex.gov.sa/TTF). The Complex allows free use, websites and apps included (dm.qurancomplex.gov.sa/copyright-2).
#    The fonts are only subset here (the page's own glyphs, no hinting).
#  - the printed line layout of the same edition (which words sit on which line, surah headers, basmala lines), from
#    github.com/zonetecde/mushaf-layout, folder mushaf/QPC2 (ISC; taken from Quran.com's v2_page / line_v2 data).
#    Its fonts are not used.
# Usage: python3 scripts/mushaf-layout.py [nofonts] [pages=1,2,3]   (paths at the top)
import json, sys, os, re, statistics
from fontTools.ttLib import TTFont
from fontTools import subset
L='/home/user/dl/zl/r/mushaf/QPC2/page-%03d.json'; F='/home/user/dl/qpc/mushaf-v2/QCF2%03d.ttf'
D='/home/user/Quran/public/mushaf'
args=dict(a.split('=',1) if '=' in a else (a,'1') for a in sys.argv[1:])
FONTPAGES={int(x) for x in args['pages'].split(',')} if 'pages' in args else set(range(1,605))
out={}
for pg in range(1,605):
    d=json.load(open(L%pg)); f=TTFont(F%pg); cm=f.getBestCmap(); hm=f['hmtx']
    wid=lambda s: sum(hm[cm[ord(c)]][0] for c in s if c!=' ')
    lines=[]; sur=set()
    # the last word of each ayah on this page carries the ayah number glyph (at a page end only if the ayah ends there)
    key=lambda w: ':'.join(w['location'].split(':')[:2])
    seq=[w for ln in d['lines'] for w in ln.get('words',[])]
    nxt=json.load(open(L%(pg+1)))['lines'] if pg<604 else []
    nxtkey=next((key(w) for ln in nxt for w in ln.get('words',[])),None)
    fin={id(w) for i,w in enumerate(seq) if (key(seq[i+1]) if i+1<len(seq) else nxtkey)!=key(w)}
    for ln in d['lines']:
        t=ln['type']
        if t=='surah-header': lines.append({'h':int(ln['surah'])}); continue
        if t=='basmala': lines.append({'b':1}); continue
        runs=[]
        for w in ln['words']:
            g=' '.join(w['qpcV2'].split())
            if id(w) in fin and len(g)>1 and g[-2]!=' ': g=g[:-1]+' '+g[-1]   # the ayah number stands on its own, as printed
            assert all(ord(c) in cm for c in g if c!=' '), (pg,w)
            k=':'.join(w['location'].split(':')[:2]); sur.add(int(k.split(':')[0]))
            if runs and runs[-1][0]==k: runs[-1][1]+=' '+g
            else: runs.append([k,g])
        lines.append({'r':runs,'_w':wid(' '.join(r[1] for r in runs))})
    ws=[x['_w'] for x in lines if 'r' in x]
    full=statistics.median(ws)
    for x in lines:
        if 'r' in x:
            if pg<=2 or x['_w']<full*.93: x['c']=1
            del x['_w']
    out[pg]={'p':pg,'l':lines,'s':sorted(sur)}
    if 'nofonts' in args or pg not in FONTPAGES: continue
    used={ord(c) for x in lines for r in x.get('r',[]) for c in r[1] if c!=' '}
    if pg==1: used|={0xFC41,0xFC42,0xFC43,0xFC44}
    o=subset.Options(); o.flavor='woff2'; o.hinting=False; o.desubroutinize=True; o.layout_features=['*']; o.notdef_outline=False; o.name_IDs=['*']; o.name_languages=['*']
    sb=subset.Subsetter(o); sb.populate(unicodes=used); sb.subset(f)
    f.flavor='woff2'; f.save(f'{D}/f/{pg:03d}.woff2')
juz=lambda pg: 1 if pg<=21 else min(30,(pg-22)//20+2)
G={}
for pg,v in out.items(): G.setdefault(juz(pg),{})[pg]=v
for j,gg in G.items(): json.dump(gg,open(f'{D}/l/j{j:02d}.json','w'),ensure_ascii=False,separators=(',',':'))
print('written', len(out))
