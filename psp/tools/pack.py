#!/usr/bin/env python3
"""Packs the content exported from the HollowVeil game into HOLLOWVEIL.DAT for the native PSP build.

Inputs (made by the export scripts run inside the PC engine):
  /tmp/px/content.json, out/   sprites, chapters, static layers, backgrounds, enemy table, arcade stretches
  /tmp/px/content2.json, out2/ stone textures, fonts, form sigils
  /tmp/px/content3.json, out3/ Classic sprites, levels, backdrops, cover
  /tmp/px/aud/                 songs and sound effects (22050 Hz mono s16)

DAT layout (little endian):
  "HVPD" u32 version u32 count, then count entries of
     char name[40]; u32 type; u32 w; u32 h; u32 offset; u32 size; u32 extra
  type 1 texture: 256 RGBA palette (1024 bytes) then w*h 8-bit indices; w,h are powers of two
  type 2 text blob (UTF-8, \\n lines)
  type 3 IMA ADPCM mono 22050 Hz, extra = sample count
"""
import json, os, struct, subprocess, sys
from PIL import Image

PX = '/tmp/px'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'HOLLOWVEIL.DAT'
entries = []  # (name, type, w, h, bytes, extra)


def pow2(n):
    p = 8
    while p < n:
        p *= 2
    return p


def add_tex(name, im):
    """im: RGBA image no larger than 512x512; stored paletted in a power-of-two canvas."""
    w, h = im.size
    W, H = pow2(w), pow2(h)
    assert W <= 512 and H <= 512, (name, w, h)
    can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    can.paste(im, (0, 0))
    # keep fully transparent pixels as one entry so alpha edges stay clean
    q = can.quantize(colors=255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    pal = q.getpalette('RGBA') or []
    pal = (pal + [0] * 1024)[:1024]
    idx = q.tobytes()
    entries.append((name, 1, W, H, bytes(pal) + idx, w | (h << 16)))


def add_text(name, s):
    entries.append((name, 2, 0, 0, s.encode('utf-8'), 0))


def add_adpcm(name, raw):
    tmp = '/tmp/px/_a.bin'
    n = int(subprocess.check_output(['/tmp/px/adpcm', raw, tmp]).decode().strip())
    entries.append((name, 3, 0, 0, open(tmp, 'rb').read(), n))


def half(im):
    return im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.BOX)


class Atlas:
    """Shelf packer into 512x512 pages."""
    def __init__(self, prefix):
        self.prefix, self.pages, self.cur, self.x, self.y, self.rowh = prefix, [], None, 0, 0, 0

    def new_page(self):
        self.cur = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
        self.pages.append(self.cur)
        self.x = self.y = self.rowh = 0

    def put(self, im):
        w, h = im.size
        if self.cur is None:
            self.new_page()
        if self.x + w + 1 > 512:
            self.x, self.y, self.rowh = 0, self.y + self.rowh + 1, 0
        if self.y + h + 1 > 512:
            self.new_page()
        self.cur.paste(im, (self.x, self.y))
        r = (len(self.pages) - 1, self.x, self.y, w, h)
        self.x += w + 1
        self.rowh = max(self.rowh, h)
        return r

    def flush(self):
        for i, p in enumerate(self.pages):
            add_tex('%s%d' % (self.prefix, i), p)
        return len(self.pages)


def trim(im):
    bb = im.getbbox()
    if not bb:
        return im.crop((0, 0, 1, 1)), (0, 0)
    return im.crop(bb), (bb[0], bb[1])


J = json.load(open(PX + '/content.json'))
J2 = json.load(open(PX + '/content2.json'))
J3 = json.load(open(PX + '/content3.json'))

# ---------------- sprites (Infinite): halved to one pixel per world unit ----------------
KEEP = ['hero', 'sword', 'archer', 'shield', 'hound', 'wisp', 'brute', 'raven', 'warden', 'colossus', 'corvin']
spr = Atlas('spr')
lines = []
for name in KEEP:
    S = J['sprites'][name]
    n = S['n']
    for pose, cnt in S['poses'].items():
        for i in range(cnt):
            p = '%s/out/spr_%s_%s_%d.png' % (PX, name, pose, i)
            if not os.path.exists(p):
                continue
            im = half(Image.open(p).convert('RGBA'))
            t, (ox, oy) = trim(im)
            pg, x, y, w, h = spr.put(t)
            # offsets relative to the foot point (in world units)
            fx, fy = S['foot'][0] / 2.0, S['foot'][1] / 2.0  # drawn at n/2 units with the foot point at the origin
            lines.append('S %s %s %d %d %d %d %d %d %.2f %.2f' % (name, pose, i, pg, x, y, w, h, ox - fx, oy - fy))
# Classic sprites: 80px art drawn at 28..40 units; stored at half (40px)
for name, cnt in J3['art'].items():
    for i in range(min(cnt, 4)):
        im = half(Image.open('%s/out3/cspr_%s_%d.png' % (PX, name, i)).convert('RGBA'))
        t, (ox, oy) = trim(im)
        pg, x, y, w, h = spr.put(t)
        lines.append('S c_%s f %d %d %d %d %d %d %.2f %.2f' % (name, i, pg, x, y, w, h, ox, oy))
# form sigils (48px, drawn at 24)
for fid in J2['forms']:
    im = half(Image.open('%s/out2/sigil_%s.png' % (PX, fid)).convert('RGBA'))
    pg, x, y, w, h = spr.put(im)
    lines.append('S sigil %s 0 %d %d %d %d %d 0 0' % (fid, pg, x, y, w, h))
npages = spr.flush()
add_text('sprites', '\n'.join(lines) + '\n')
print('sprite pages', npages, 'frames', len(lines))

# ---------------- stones: 16x16 per theme variant ----------------
st = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
themes = list(J['themes'].keys())
for ti, th in enumerate(themes):
    for v in range(9):
        p = '%s/out2/stone_%s_%d.png' % (PX, th, v)
        if os.path.exists(p):
            st.paste(half(Image.open(p).convert('RGBA')), (v * 16, ti * 16))
for l in range(4):
    for v in range(4):
        p = '%s/out3/cstone_%d_%d.png' % (PX, l, v)
        if os.path.exists(p):
            im = Image.open(p).convert('RGBA').resize((16, 16), Image.BOX)
            st.paste(im, (144 + v * 16, l * 16))
add_tex('stones', st)

# ---------------- backgrounds: 480x270 per layer ----------------
for th in themes:
    for j in range(3):
        p = '%s/out/bg_%s_%d.png' % (PX, th, j)
        if os.path.exists(p):
            add_tex('bg_%s_%d' % (th, j), Image.open(p).convert('RGBA').resize((480, 256), Image.BOX))
for l in range(4):
    for j in range(3):
        p = '%s/out3/cbg_%d_%d.png' % (PX, l, j)
        if os.path.exists(p):
            add_tex('cbg_%d_%d' % (l, j), Image.open(p).convert('RGBA').resize((480, 256), Image.BOX))
if os.path.exists(PX + '/out3/ccover.png'):
    add_tex('ccover', Image.open(PX + '/out3/ccover.png').convert('RGBA').resize((480, 256), Image.BOX))

# ---------------- fonts ----------------
fl = []
for fid, F in J2['fonts'].items():
    add_tex('font_' + fid, Image.open('%s/out2/font_%s.png' % (PX, fid)).convert('RGBA'))
    chars = F['chars']
    fl.append('F %s %d %d %d %d' % (fid, F['cell'], F['cols'], F['base'], F['size']))
    for i, ch in enumerate(chars):
        fl.append('G %d %.2f' % (ord(ch), F['adv'][i]))
add_text('fonts', '\n'.join(fl) + '\n')

# ---------------- level data ----------------
PSP_TEXT = [
    ('LEFT STICK   OR   ←  →        MOVE', 'D-PAD  ←  →        MOVE'),
    ('R2        DASH  —  EVEN IN THE AIR', 'FLICK THE CIRCLE PAD ← →     DASH  —  EVEN IN THE AIR'),
    ('R1   ARCANE BOLT     ·     HOLD L1   MEND A WOUND', 'CIRCLE PAD UP   ARCANE BOLT     ·     HOLD CIRCLE PAD DOWN   MEND'),
    ("BORROW A BRUTE'S STRENGTH:  E, THEN Q", "BORROW A BRUTE'S STRENGTH:  △, THEN ○"),
    ('HOLD L2', 'HOLD L'), ('L2', 'L'), ('OPTIONS', 'START'), ('TOUCHPAD', 'SELECT'),
]
def esc(s):
    s = str(s).replace('\n', ' ').replace('|', '/')
    for a, b in PSP_TEXT:
        s = s.replace(a, b)
    return s


L = []
for th, T in J['themes'].items():
    L.append('THEME %s %s %s %s %s %s %s %s %s %.2f %s %s %d' % (
        th, T['stone'], T['top'], T['moss'], T['sky'][0], T['sky'][1], T['sky'][2], T['accent'], T.get('dust', '#9a92b8'),
        T['amb'], T['amc'], T.get('liquid', 'water'), 1 if T.get('storm') else 0))
for k, E in J['ek'].items():
    L.append('EK %s %s %d %d %d %.2f %.2f %d %.2f %.2f %d %d %s %.2f %s %s' % (
        k, E['spr'], E['hp'], E['hw'], E['hh'], E['spd'], E['chase'], E['range'], E['mspd'], E.get('jump', -4.7),
        1 if E.get('fly') else 0, 1 if E.get('armor') else 0, E.get('base', k), E.get('scale', 1), E.get('tint', '-'), esc(E['name']).replace(' ', '_')))
L.append('ORDER ' + ' '.join(str(i) for i in J['order']))
for c in J['chapters']:
    L.append('CH %d %s %s %d %d %d %d' % (c['idx'], c['theme'], c['music'], c['w'], c['h'], (1 if c['bonus'] else 0), (1 if c['act'] else 0)))
    L.append('NUM ' + esc(c['num']))
    L.append('TITLE ' + esc(c['title']))
    L.append('SUB ' + esc(c['sub'] or ''))
    for r in c['rows']:
        L.append('ROW ' + r)
    for a in c['arenas']:
        L.append('ARENA %d %d %d %d %s %d %d %d %d %d' % (a['x0'], a['x1'], a['top'], a['bot'], a.get('boss', '-'),
                 (a.get('bossAt') or [0, 0])[0], (a.get('bossAt') or [0, 0])[1], (a.get('shard') or [-1, -1])[0], (a.get('shard') or [-1, -1])[1], 1 if a.get('final') else 0))
        for g in a['gates']:
            L.append('AGATE %d %d %d' % tuple(g))
        if a.get('label'):
            L.append('ALABEL ' + esc(a['label']))
        if a.get('card'):
            L.append('ACARD %s|%s' % (esc(a['card'][0]), esc(a['card'][1])))
        for w in a.get('waves', []):
            L.append('WAVE ' + ' '.join('%s:%d:%d' % (k, x, y) for k, x, y in w))
        for who, s in a.get('intro', []):
            L.append('AIN %s|%s' % (who, esc(s)))
        for who, s in a.get('outro', []):
            L.append('AOUT %s|%s' % (who, esc(s)))
        for who, s in a.get('p2talk', []) or []:
            L.append('AP2 %s|%s' % (who, esc(s)))
    for h in c['hints']:
        L.append('HINT %d %d %s' % (h[0], h[1], esc(h[2])))
    for s in c['lore']:
        L.append('LORE ' + esc(s))
    for who, s in c['intro']:
        L.append('INTRO %s|%s' % (who, esc(s)))
    for who, s in c['after']:
        L.append('AFTER %s|%s' % (who, esc(s)))
    L.append('END')
for a in J['arcade']:
    L.append('ARC %s %d %d' % (a['theme'], a['w'], a['h']))
    for r in a['rows']:
        L.append('ROW ' + r)
    L.append('END')
for fid, F in J2['forms'].items():
    L.append('FORM %s %s|%s|%s|%s' % (fid, esc(F['name']), esc(F['sub']), F['col'], esc(F['desc'])))
add_text('levels', '\n'.join(L) + '\n')

C = []
for i, v in enumerate(J3['levels']):
    C.append('CL %d %s %s %s %s' % (v['w'], *v['col']))
    C.append('NAME ' + esc(v['name']))
    for r in v['rows']:
        C.append('ROW ' + r)
    for who, s in v['story']:
        C.append('STORY %s|%s' % (who, esc(s)))
    for who, s in v['after']:
        C.append('AFTER %s|%s' % (who, esc(s)))
    C.append('END')
for who, s in J3['ending']:
    C.append('ENDING %s|%s' % (who, esc(s)))
add_text('classic', '\n'.join(C) + '\n')

# ---------------- audio ----------------
A = PX + '/aud'
for f in sorted(os.listdir(A)):
    if f.endswith('.raw') and (f.startswith('song_') or f.startswith('sfx_')):
        add_adpcm(f[:-4], os.path.join(A, f))

# ---------------- write ----------------
hdr = 12 + len(entries) * 64
off = hdr
blob = bytearray()
tab = bytearray()
for name, typ, w, h, data, extra in entries:
    pad = (-off) % 16
    blob += b'\0' * pad
    off += pad
    tab += struct.pack('<40sIIIIII', name.encode()[:39], typ, w, h, off, len(data), extra)
    blob += data
    off += len(data)
with open(OUT, 'wb') as f:
    f.write(b'HVPD' + struct.pack('<II', 1, len(entries)) + tab + blob)
print('wrote', OUT, len(entries), 'entries', off // 1024, 'KB')
