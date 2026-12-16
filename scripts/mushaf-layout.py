# Builds the clean mushaf page assets (public/mushaf): one font per page (f/NNN.woff2) and the line layout per juz (l/jNN.json).
# Run once by hand; the output is committed. Inputs (not in the repo):
#  - the official King Fahd Complex QCF2 page fonts QCF2NNN.ttf and mushaf-v2.txt (the glyphs of each ayah), from
#    github.com/nuqayah/qpc-fonts (a copy of qurancomplex.gov.sa/TTF). The Complex allows free use, websites and apps
#    included (dm.qurancomplex.gov.sa/copyright-2). The fonts are only subset here (the page's own glyphs, no hinting).
#  - the per-page JSON of the npm package quran-qcf4 (MIT): only its block structure (surah headers, basmala lines, how
#    many lines) and a first guess of the line breaks; its fonts are NOT used (no licence for redistribution).
# Each page's line breaks are then fitted to the QCF2 glyph widths (every full line of a mushaf page has the same width).
# Usage: python3 scripts/mushaf-layout.py   (paths at the top: Q = quran-qcf4 pages, F = QCF2 fonts, mushaf-v2.txt)
import json, collections, sys
from fontTools.ttLib import TTFont
Q='/tmp/npmq/x/package/pages/%03d.json'; F='/home/user/dl/qpc/mushaf-v2/QCF2%03d.ttf'
u=json.load(open('/home/user/Quran/data/quran_uthmani.json'))
KEYS=[f'{s}:{a}' for s in sorted(u,key=int) for a in range(1,len(u[s])+1)]
LAST={int(s):len(u[s]) for s in u}
rows=[l.rstrip('\n') for l in open('/home/user/dl/qpc/mushaf-v2.txt',encoding='utf-8') if l.strip()]
assert len(rows)==6236
code2key=collections.defaultdict(dict)   # page -> code -> key (page labels of the txt; unreliable where an ayah crosses pages)
prevP,prevC=1,0
for k,r in zip(KEYS,rows):
    P,g=r.split(',',1); P=int(P)
    cs=[ord(c) for c in g if c!=' ']
    segs=[[cs[0]]]
    for a,b in zip(cs,cs[1:]):
        if b<a-1: segs.append([b])
        else: segs[-1].append(b)
    if len(segs)==1: pages=[P]
    elif prevP==P-1 and segs[0][0]>prevC: pages=[P-1]+[P]*(len(segs)-1)
    else: pages=[P]+[P+1]*(len(segs)-1)
    for pg,sg in zip(pages,segs):
        for c in sg: code2key[pg][c]=k
    prevP,prevC=pages[-1],segs[-1][-1]
W0=38911
def cost(w,short,W):
    r=w/W-1
    return (max(r,0)**2) if short else r*r
out={}; warn=[]; HOW=collections.Counter()
for pg in range(1,605):
    d=json.load(open(Q%pg)); f=TTFont(F%pg); cm=f.getBestCmap(); hm=f['hmtx']
    v4=[]  # per line: ('h',sura)|('b',)|('t',[keys...])
    for ln in d['lines']:
        ws=ln['words']; t=ws[0]['type']
        if t=='surah_header': v4.append(('h',ws[0]['sura']))
        elif t=='bismillah': v4.append(('b',))
        else: v4.append(('t',[w['verse_key'] for w in ws if w['type'] in('word','end','quarter')]))
    seq4=[k for x in v4 if x[0]=='t' for k in x[1]]; nv4=len(seq4); a4=collections.Counter(seq4)
    allc=[c for c in sorted(cm) if c>=0xFC41]
    def units_from(keyof, upto):
        U=[]
        for c in allc:
            if c>upto: break
            w=hm[cm[c]][0]
            if w==0 and U: U[-1][0]+=chr(c); continue
            U.append([chr(c),keyof(c,U),w])
        return U
    ck=code2key[pg]; mx=max(ck)
    A=units_from(lambda c,U: ck.get(c) or (U[-1][1] if U else ck[min(ck)]), mx)
    if len(A)==nv4-1 and mx+1 in cm and 1700<=hm[cm[mx+1]][0]<=2500: A.append([chr(mx+1),A[-1][1],hm[cm[mx+1]][0]])
    aA=collections.Counter(x[1] for x in A)
    order=list(dict.fromkeys(seq4))
    # an ayah 1 the txt folded into the ayah before it: give it back its glyphs (the last ones of that run)
    for i,k in enumerate(order):
        if aA[k]==0 and i and aA[order[i-1]]>=a4[order[i-1]]+a4[k]-1:
            idx=[j for j,x in enumerate(A) if x[1]==order[i-1]][-a4[k]:]
            for j in idx: A[j][1]=k
            aA=collections.Counter(x[1] for x in A)
    # trailing ayat that cross to the next page and the txt filed there: the glyphs after the last known code
    miss=[k for k in order if aA[k]==0]
    if miss and miss==order[-len(miss):]:
        nzr=[c for c in allc if c>ord(A[-1][0][-1])]
        for k in miss:
            for _ in range(a4[k]):
                while nzr and hm[cm[nzr[0]]][0]==0: A[-1][0]+=chr(nzr.pop(0))
                if not nzr: break
                c=nzr.pop(0); A.append([chr(c),k,hm[cm[c]][0]])
        aA=collections.Counter(x[1] for x in A)
    # B: V4's sequence of ayah keys laid on the V2 glyphs one for one
    nz=[c for c in allc if hm[cm[c]][0]>0]
    B=None
    if len(nz)>=nv4:
        upto=nz[nv4-1]
        it=iter(seq4); B=units_from(lambda c,U: next(it), upto)
    diffA={k:(a4[k],aA[k]) for k in set(a4)|set(aA) if a4[k]!=aA[k]}
    if not diffA: units=A; how='txt'
    elif len(A)==nv4 or (len(diffA)>2 and B): units=B; how='v4'
    elif len(diffA)<=2 and all(abs(x-y)<=2 and x and y for x,y in diffA.values()): units=A; how='txt~'
    else: units=B or A; how='??'; warn.append((pg,'unsure',diffA))
    HOW[how]+=1
    # blocks of text lines, split at surah starts
    lines=[]; ui=0
    i=0
    while i<len(v4):
        if v4[i][0]!='t': lines.append({'h':v4[i][1]} if v4[i][0]=='h' else {'b':1}); i+=1; continue
        j=i
        while j<len(v4) and v4[j][0]=='t': j+=1
        n=j-i
        # units of this block: until the first unit of a new surah's ayah 1 that the V4 block does not contain
        blockkeys=set(k for x in v4[i:j] for k in x[1])
        b=ui
        while b<len(units) and units[b][1] in blockkeys: b+=1
        U=units[ui:b]
        guess=[]; acc=0
        for x in v4[i:j-1]: acc+=len(x[1]); guess.append(acc)
        endsurah = j<len(v4) or (U and U[-1][1].split(':')[1]==str(LAST[int(U[-1][1].split(':')[0])]))
        if pg<=2:
            br=guess
        else:
            pre=[0]
            for x in U: pre.append(pre[-1]+x[2])
            N=len(U); WIN=6
            gw=[pre[e]-pre[s] for s,e in zip([0]+guess,guess+[N])][:-1 if endsurah else None]
            Wp=sorted(gw)[len(gw)//2] if gw else W0
            # dp over breaks
            best={0:(0,[])}
            for li in range(n):
                nb={}
                last=li==n-1
                cands=[N] if last else range(max(1,guess[li]-WIN),min(N,guess[li]+WIN)+1)
                for s,(cs,path) in best.items():
                    for e in cands:
                        if e<=s: continue
                        cst=cs+cost(pre[e]-pre[s], last and endsurah, Wp)
                        if e not in nb or cst<nb[e][0]: nb[e]=(cst,path+[e])
                best=nb
            br=best[N][1][:-1] if N in best else guess
            if N not in best: warn.append((pg,'dp-fail'))
        PW=Wp if pg>2 else W0
        cuts=[0]+br+[len(U)]
        for a,c in zip(cuts,cuts[1:]):
            seg=U[a:c]; w=sum(x[2] for x in seg)
            runs=[]
            for g,k,_ in seg:
                if runs and runs[-1][0]==k: runs[-1][1]+=' '+g
                else: runs.append([k,g])
            L={'r':runs}
            if pg<=2 or w<PW*.93: L['c']=1
            L['_w']=round(w/PW,3)
            lines.append(L)
        ui=b; i=j
    if ui!=len(units): warn.append((pg,'leftover',len(units)-ui))
    out[pg]={'p':pg,'l':lines,'s':sorted({int(x[1].split(':')[0]) for x in units})}
json.dump(out,open('/home/user/mbuild/layout.json','w'),ensure_ascii=False)
print(HOW); ws=collections.Counter(w[1] for w in warn); print(ws); json.dump(warn,open("warn.json","w"),ensure_ascii=False)
odd=[(p,i,L['_w']) for p,v in out.items() for i,L in enumerate(v['l']) if 'r' in L and not L.get('c') and not .97<=L['_w']<=1.03]
print('odd full lines',len(odd),odd[:30])
print('centred',sum(1 for v in out.values() for L in v['l'] if L.get('c')))
# ---- write the app assets ----
import os
from fontTools import subset
D='/home/user/Quran/public/mushaf'
os.makedirs(D+'/f',exist_ok=True); os.makedirs(D+'/l',exist_ok=True)
JUZ=json.load(open('/home/user/Quran/data/mushaf-pages-madinah.json'))
for pg,v in out.items():
    for L in v['l']: L.pop('_w',None)
    used={ord(c) for L in v['l'] for r in L.get('r',[]) for c in r[1] if c!=' '}
    if pg==1: used|={0xFC41,0xFC42,0xFC43,0xFC44}
    if len(sys.argv)>1 and sys.argv[1]=='nofonts': continue
    f=TTFont(F%pg)
    o=subset.Options(); o.flavor='woff2'; o.hinting=False; o.desubroutinize=True; o.layout_features=['*']; o.notdef_outline=False; o.name_IDs=['*']; o.name_languages=['*']
    sb=subset.Subsetter(o); sb.populate(unicodes=used); sb.subset(f)
    f.flavor='woff2'; f.save(f'{D}/f/{pg:03d}.woff2')
juz=lambda pg: 1 if pg<=21 else min(30,(pg-22)//20+2)
G={}
for pg,v in out.items(): G.setdefault(juz(pg),{})[pg]=v
for j,gg in G.items(): json.dump(gg,open(f'{D}/l/j{j:02d}.json','w'),ensure_ascii=False,separators=(',',':'))
print('written')
