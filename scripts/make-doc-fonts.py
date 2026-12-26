#!/usr/bin/env python3
"""Makes packages/print/vendor/serif-fonts.js and sans-fonts.js: Tinos and Arimo, which have the same widths as Times New Roman and Arial
(needs: pip install fonttools). Usage: make-doc-fonts.py regular.ttf bold.ttf italic.ttf bolditalic.ttf GLOBAL "Name" out.js
Keeps Latin (with African and Vietnamese letters), Greek, Cyrillic, punctuation, currency and common maths signs; drops the rest."""
import base64, io, sys, zlib
from fontTools import subset
from fontTools.ttLib import TTFont
KEEP = [(0x20, 0x7e), (0xa0, 0x24f), (0x250, 0x2af), (0x2b0, 0x2dd), (0x300, 0x331), (0x37a, 0x3ff), (0x400, 0x45f), (0x490, 0x4ff), (0x1e00, 0x1eff), (0x2010, 0x2027), (0x202f, 0x203a), (0x2044, 0x2044), (0x2070, 0x209c), (0x20a0, 0x20c0), (0x2116, 0x2116), (0x2122, 0x2122), (0x2150, 0x215e), (0x2190, 0x2195), (0x2200, 0x22ff), (0x25a0, 0x25cf), (0xfffd, 0xfffd)]
out = {}
for name, path in zip(('regular', 'bold', 'italic', 'bolditalic'), sys.argv[1:5]):
    o = subset.Options(); o.hinting = False; o.layout_features = []; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'DSIG', 'STAT', 'meta', 'gasp']; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    f = TTFont(path); s = subset.Subsetter(o); s.populate(unicodes=[c for a, b in KEEP for c in range(a, b + 1)]); s.subset(f)
    b = io.BytesIO(); f.save(b); c = zlib.compressobj(9, zlib.DEFLATED, -15); d = c.compress(b.getvalue()) + c.flush(); out[name] = base64.b64encode(d).decode(); print(name, len(b.getvalue()), len(d), f['maxp'].numGlyphs)
open(sys.argv[7], 'w').write('/* %s, a smaller selection of letters. Copyright The %s Project Authors. SIL Open Font License 1.1, see LICENSE-%s.txt. Made by scripts/make-doc-fonts.py. */\nvar %s = { %s };\n' % (sys.argv[6], sys.argv[6], sys.argv[6].lower(), sys.argv[5], ', '.join('%s: "%s"' % kv for kv in out.items())))
