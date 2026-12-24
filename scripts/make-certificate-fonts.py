#!/usr/bin/env python3
"""Makes packages/print/vendor/certificate-fonts.js (needs: pip install fonttools).
Usage: make-certificate-fonts.py PlayfairDisplay-Bold.ttf GreatVibes-Regular.ttf out.js
Keeps Latin (with accents and African letters) and basic Cyrillic; drops the rest. The fonts get neutral names, as their licence asks of changed copies."""
import base64, io, sys, zlib
from fontTools import subset
from fontTools.ttLib import TTFont
KEEP = [(0x20, 0x7e), (0xa0, 0x17f), (0x18f, 0x192), (0x198, 0x199), (0x1a0, 0x1b4), (0x1cd, 0x1dc), (0x1f8, 0x21b), (0x253, 0x25b), (0x300, 0x304), (0x306, 0x30c), (0x323, 0x328), (0x400, 0x45f), (0x490, 0x491), (0x1e00, 0x1ef9), (0x2010, 0x2026), (0x20a6, 0x20ac), (0xfffd, 0xfffd)]
out = {}
for name, path in (('serif', sys.argv[1]), ('script', sys.argv[2])):
    o = subset.Options(); o.hinting = False; o.layout_features = []; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'DSIG', 'STAT', 'meta', 'gasp']; o.name_IDs = [0, 13, 14]
    f = TTFont(path); s = subset.Subsetter(o); s.populate(unicodes=[c for a, b in KEEP for c in range(a, b + 1)]); s.subset(f)
    for i, v in ((1, 'SB Print ' + name), (2, 'Regular'), (4, 'SB Print ' + name), (6, 'SBPrint-' + name)): f['name'].setName(v, i, 3, 1, 0x409)
    b = io.BytesIO(); f.save(b); c = zlib.compressobj(9, zlib.DEFLATED, -15); d = c.compress(b.getvalue()) + c.flush(); out[name] = base64.b64encode(d).decode(); print(name, len(b.getvalue()), len(d), f['maxp'].numGlyphs)
open(sys.argv[3], 'w').write('/* Smaller, renamed copies of Playfair Display Bold (serif) and Great Vibes (script). SIL Open Font License 1.1, see LICENSE-certificate-fonts.txt. Made by scripts/make-certificate-fonts.py. */\nvar SB_FANCY = { serif: "%s", script: "%s" };\n' % (out['serif'], out['script']))
