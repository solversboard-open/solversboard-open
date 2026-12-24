#!/usr/bin/env python3
"""Makes apps/practice-sheets/vendor/letter-shapes.js: outlines of school letters as plain numbers, with the joins of joined writing worked out beforehand.
Needs: pip install fonttools skia-pathops uharfbuzz.  Usage: make-letter-shapes.py Andika.ttf PlaywriteNGModern.ttf PlaywriteUSTrad.ttf out.js"""
import base64, itertools, json, random, string, sys, zlib
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.pens.basePen import BasePen, decomposeQuadraticSegment
ASCII = ''.join(map(chr, range(0x21, 0x7f)))
MORE = 'ıȷŋŊɛƐɔƆɓƁɗƊƙƘɖƉƴƳɣƔʋƲɩƖəƏłŁøØđĐæÆœŒßþÞðÐħĦŧŦ¿¡«»‘’“”„–—…€£₦₵¢×÷−±°' + ''.join(map(chr, range(0x410, 0x450))) + 'іІєЄґҐўЎ'
MARKS = [0x300, 0x301, 0x302, 0x303, 0x304, 0x306, 0x307, 0x308, 0x309, 0x30a, 0x30b, 0x30c, 0x31b, 0x323, 0x324, 0x326, 0x327, 0x328, 0x330, 0x331]
class Pen(BasePen):
    def __init__(self, gs, k): super().__init__(gs); self.o = []; self.k = k; self.at = (0, 0)
    def p(self, *pts): return ' '.join(f'{round(x * self.k)} {round(y * self.k)}' for x, y in pts)
    def _moveTo(self, a): self.o.append('M' + self.p(a))
    def _lineTo(self, a): self.o.append('L' + self.p(a))
    def _qCurveToOne(self, a, b): self.o.append('Q' + self.p(a, b))
    def _curveToOne(self, a, b, c): self.o.append('C' + self.p(a, b, c))
    def _closePath(self): self.o.append('Z')
def shapes(path):
    f = TTFont(path); gs = f.getGlyphSet(); k = 1000 / f['head'].unitsPerEm
    def one(name): p = Pen(gs, k); gs[name].draw(p); return [round(gs[name].width * k), ''.join(p.o)]
    return f, one
def plain(path, chars):
    f, one = shapes(path); cm = f.getBestCmap(); names = {c: cm[ord(c)] for c in chars if ord(c) in cm}; removeOverlaps(f, set(names.values()), ignoreErrors=True); return {c: one(n) for c, n in names.items()}, one, f
def joined(path, chars):
    out, _, f = plain(path, chars); order = f.getGlyphOrder(); f2, _ = shapes(path); font = hb.Font(hb.Face(hb.Blob.from_file_path(path))); L = string.ascii_letters; k = 1000 / f2['head'].unitsPerEm
    def shape(s):
        b = hb.Buffer(); b.add_str(s); b.guess_segment_properties(); hb.shape(font, b); r = [[] for _ in s]
        for i, p in zip(b.glyph_infos, b.glyph_positions): r[i.cluster].append((order[i.codepoint], round(p.x_advance * k), round(p.x_offset * k), round(p.y_offset * k)))
        return [tuple(x) for x in r]
    table = {}; every = [''] + list(L)
    for p in every:
        for c in L:
            for n in every: s = p + c + n; table[p, c, n] = shape(s)[len(p)]
    random.seed(1); bad = all_ = 0; seen = []
    for _ in range(4000):
        w = ''.join(random.choice(string.ascii_lowercase) for _ in range(random.randint(2, 9)));  w = w.capitalize() if random.random() < .3 else w; r = shape(w)
        for i, c in enumerate(w): all_ += 1; same = r[i] == table[w[i - 1] if i else '', c, w[i + 1] if i + 1 < len(w) else '']; bad += not same; seen += [] if same else [(w, i, r[i], table[w[i - 1] if i else '', c, w[i + 1] if i + 1 < len(w) else ''])]
    print(path.split('/')[-1], 'letters whose shape needs more than its neighbours:', bad, 'of', all_, seen[:3])
    ways = sorted(set(table.values())); used = sorted({g[0] for w in ways for g in w}); removeOverlaps(f, [g for g in used], ignoreErrors=True); gs = f.getGlyphSet(); _, one = shapes(path)
    def draw(name): p = Pen(gs, k); gs[name].draw(p); return ''.join(p.o)
    ix = {w: i for i, w in enumerate(ways)}; gi = {g: i for i, g in enumerate(used)}
    print(len(used), 'shapes', len(ways), 'ways')
    return {'plain': out, 'parts': [draw(g) for g in used], 'ways': [[[gi[g[0]], *g[1:]] for g in w] for w in ways], 'table': [ix[table[p, c, n]] for p in every for c in L for n in every]}
data = {'print': {'plain': plain(sys.argv[1], ASCII + MORE)[0], 'marks': plain(sys.argv[1], [chr(c) for c in MARKS])[0]}, 'joined': joined(sys.argv[2], ASCII), 'loops': joined(sys.argv[3], ASCII)}
raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(); c = zlib.compressobj(9, zlib.DEFLATED, -15); d = c.compress(raw) + c.flush(); print(len(raw), len(d))
open(sys.argv[4], 'w').write('/* Letter outlines made from Andika (Copyright SIL International) and Playwrite NG Modern and Playwrite US Trad (Copyright The Playwrite Project Authors). SIL Open Font License 1.1, see LICENSE-letter-shapes.txt. Made by scripts/make-letter-shapes.py. */\nvar SB_LETTERS = "%s";\n' % base64.b64encode(d).decode())
