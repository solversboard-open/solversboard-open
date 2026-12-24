#!/usr/bin/env python3
"""Makes packages/print/vendor/noto-sans.js from the Noto Sans TTF files (needs: pip install fonttools).
Usage: make-print-font.py NotoSans-Regular.ttf NotoSans-Bold.ttf out.js
Keeps Latin (with African and Vietnamese letters), Greek, Cyrillic, punctuation and currency signs; drops the rest."""
import base64, io, sys, zlib
from fontTools import subset
from fontTools.ttLib import TTFont
KEEP = [(0x20, 0x7e), (0xa0, 0x24f), (0x250, 0x2af), (0x2b0, 0x2dd), (0x300, 0x331), (0x37a, 0x3ff), (0x400, 0x45f), (0x490, 0x4ff), (0x1e00, 0x1eff), (0x2010, 0x2027), (0x202f, 0x203a), (0x2044, 0x2044), (0x20a0, 0x20c0), (0x2116, 0x2116), (0x2122, 0x2122), (0x2212, 0x2212), (0xfffd, 0xfffd)]
out = {}
for name, path in (('regular', sys.argv[1]), ('bold', sys.argv[2])):
    o = subset.Options(); o.hinting = False; o.layout_features = []; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'DSIG', 'STAT', 'meta', 'gasp']; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    f = TTFont(path); s = subset.Subsetter(o); s.populate(unicodes=[c for a, b in KEEP for c in range(a, b + 1)]); s.subset(f)
    b = io.BytesIO(); f.save(b); c = zlib.compressobj(9, zlib.DEFLATED, -15); d = c.compress(b.getvalue()) + c.flush(); out[name] = base64.b64encode(d).decode(); print(name, len(b.getvalue()), len(d), f['maxp'].numGlyphs)
open(sys.argv[3], 'w').write('/* Noto Sans, a smaller selection of letters. Copyright The Noto Project Authors. SIL Open Font License 1.1, see LICENSE-noto-sans.txt. Made by scripts/make-print-font.py. */\nvar SB_FONT = { regular: "%s", bold: "%s" };\n' % (out['regular'], out['bold']))
