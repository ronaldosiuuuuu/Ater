"""px.py - a small pixel canvas for drawing characters in code (letters = palette keys).

Paint big shapes back to front (poly, ell, rect, line), shade by repainting with `only=` (touch only some letters)
or `keep=` (never touch some letters), place hand-made pixel templates with `patch` (eyes, mouth, brows), run
`outline` last, then look at the PNG. Nothing is random. Needs numpy and Pillow. Written for the anime pixel bust
recipe (../references/anime-bust.md); the approved 128x128 bust was drawn with exactly these calls.

    import sys; sys.path.insert(0, '.claude/skills/pixel-art/scripts')
    from px import Canvas, band_pixels, mirror_eye
    PAL = dict(K='#2b1a2c', M='#3d4166', D='#2a2a46', S='#edbb92', s='#d39270')   # every letter you paint
    EYE = [...]           # the 16x9 eye template rows from ../references/anime-bust.md section 2 (its letters into PAL)
    c = Canvas(128, 128, PAL)
    c.ell(65, 43, 31, 31, 'M')                                         # hair mass behind the head
    c.poly([(40,40),(39,52),(44,71),(59,81),(66,82),(80,75),(89,57),(89,38),(66,32)], 'S')   # face
    c.ell(65, 43, 31, 31, 'D', only='M'); c.ell(60, 38, 28, 27, 'M', only='D')   # hair shadow crescent
    c.patch(44, 45, EYE); c.patch(72, 45, mirror_eye(EYE))             # near eye; far eye mirrored, iris kept
    c.outline('K')                                                     # closed outline, last
    c.save('out/bust_v1')            # out/bust_v1.png (raw 1x, keep it) + out/bust_v1_view.png (1x + 4x to look at)
"""
import math

import numpy as np
from PIL import Image, ImageDraw


def hx(c):
    """'#rrggbb' -> (r, g, b)"""
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


class Canvas:
    """w x h grid of one-letter palette keys; '.' is transparent."""

    def __init__(self, w, h, pal):
        self.w, self.h, self.pal = w, h, dict(pal)
        self.a = np.full((h, w), '.', dtype='<U1')

    def ok(self, x, y): return 0 <= x < self.w and 0 <= y < self.h

    def px(self, x, y, k):
        if self.ok(x, y): self.a[y, x] = k

    def get(self, x, y): return self.a[y, x] if self.ok(x, y) else '.'

    def _may(self, cur, only, keep):
        return (only is None or cur in only) and (keep is None or cur not in keep)

    def rect(self, x0, y0, x1, y1, k, only=None, keep=None):
        """Filled box, corners inclusive."""
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if self._may(self.get(x, y), only, keep): self.px(x, y, k)

    def poly(self, pts, k, only=None, keep=None):
        """Filled polygon (pixel centres inside, even-odd scanline). pts = [(x, y), ...] in pixel units."""
        ys = [p[1] for p in pts]
        for y in range(max(0, int(min(ys))), min(self.h, int(max(ys)) + 2)):
            cy = y + 0.5; xs = []
            for i in range(len(pts)):
                (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
                if (y0 <= cy < y1) or (y1 <= cy < y0):
                    xs.append(x0 + (cy - y0) * (x1 - x0) / (y1 - y0))
            xs.sort()
            for i in range(0, len(xs) - 1, 2):
                for x in range(int(np.ceil(xs[i] - 0.5)), int(np.floor(xs[i + 1] - 0.5)) + 1):
                    if self._may(self.get(x, y), only, keep): self.px(x, y, k)

    def ell(self, cx, cy, rx, ry, k, only=None, keep=None):
        """Filled ellipse centred at (cx, cy) with radii rx, ry (floats are fine)."""
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 and self._may(self.get(x, y), only, keep):
                    self.px(x, y, k)

    def line(self, x0, y0, x1, y1, k, only=None):
        """1-px Bresenham line, both ends inclusive."""
        dx, dy = abs(x1 - x0), -abs(y1 - y0); sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1; e = dx + dy
        while True:
            if only is None or self.get(x0, y0) in only: self.px(x0, y0, k)
            if x0 == x1 and y0 == y1: break
            e2 = 2 * e
            if e2 >= dy: e += dy; x0 += sx
            if e2 <= dx: e += dx; y0 += sy

    def patch(self, x, y, rows, flip=False):
        """Hand-made template with its top-left at (x, y): '.' keeps what is there, '_' clears, any other letter paints."""
        for j, r in enumerate(rows):
            if flip: r = r[::-1]
            for i, ch in enumerate(r):
                if ch == '.': continue
                self.px(x + i, y + j, '.' if ch == '_' else ch)

    def outline(self, k, diag=False, of=None):
        """Paint k on every transparent pixel that touches the shape (4 neighbours; diag=True adds corners).
        of = letters that count as the shape (default: all). Run it last: it closes the silhouette."""
        a = self.a; h, w = a.shape; out = []
        solid = (a != '.') if of is None else np.isin(a, list(of))
        for y in range(h):
            for x in range(w):
                if a[y, x] != '.': continue
                nb = [(x-1, y), (x+1, y), (x, y-1), (x, y+1)] + ([(x-1, y-1), (x+1, y-1), (x-1, y+1), (x+1, y+1)] if diag else [])
                if any(0 <= u < w and 0 <= v < h and solid[v, u] for u, v in nb): out.append((x, y))
        for x, y in out: a[y, x] = k

    def border(self, inside, outside, k):
        """Inner edge: pixels of the `inside` letters that touch an `outside` letter become k."""
        a = self.a; h, w = a.shape; hit = []
        for y in range(h):
            for x in range(w):
                if a[y, x] not in inside: continue
                if any(0 <= u < w and 0 <= v < h and a[v, u] in outside for u, v in [(x-1, y), (x+1, y), (x, y-1), (x, y+1)]):
                    hit.append((x, y))
        for x, y in hit: a[y, x] = k

    def img(self, scale=1, bg=None, grid=False):
        """PIL image, nearest-neighbour scaled; grid=True draws a faint pixel grid at scale >= 6."""
        h, w = self.a.shape
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0) if bg is None else hx(bg) + (255,))
        p = im.load()
        for y in range(h):
            for x in range(w):
                k = self.a[y, x]
                if k != '.': p[x, y] = hx(self.pal[k]) + (255,)
        im = im.resize((w * scale, h * scale), Image.NEAREST)
        if grid and scale >= 6:
            d = ImageDraw.Draw(im)
            for x in range(0, w * scale, scale): d.line([(x, 0), (x, h * scale)], fill=(0, 0, 0, 40))
            for y in range(0, h * scale, scale): d.line([(0, y), (w * scale, y)], fill=(0, 0, 0, 40))
        return im

    def save(self, stem, scales=(1, 4), bg='#3a3346'):
        """stem.png = raw 1x picture (the version file to keep and compare); stem_view.png = sheet at `scales`."""
        self.img(1).save(f'{stem}.png')
        sheet([self.img(s) for s in scales], bg=bg).save(f'{stem}_view.png')

    def rows(self): return [''.join(r) for r in self.a]

    def colors(self): return sorted({str(k) for k in self.a.flatten()} - {'.'})


def sheet(items, bg='#5b6270', pad=8):
    """Put PIL images side by side on a solid background (preview sheets: 1x next to 4x)."""
    W = sum(i.width for i in items) + pad * (len(items) + 1); H = max(i.height for i in items) + pad * 2
    out = Image.new('RGBA', (W, H), hx(bg) + (255,)); x = pad
    for i in items:
        out.alpha_composite(i, (x, pad)); x += i.width + pad
    return out


def band_pixels(pts, w, step=0.25):
    """Pixels of a band of width w along the polyline pts, as (x, y, u, v): u = distance along the line,
    v = signed offset across it (-w/2 .. w/2, negative = left of the direction of travel). Shade by u and v:
    e.g. a braid gets a dark groove where (u + v * 0.9) % period < 1, a light edge on one side, a dark edge on the other."""
    samp = []; u = 0.0
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / step))
        tx, ty = (x1 - x0) / L, (y1 - y0) / L
        for i in range(n):
            t = i / n; samp.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, u + L * t, tx, ty))
        u += L
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    out = []
    for y in range(int(min(ys) - w), int(max(ys) + w) + 1):
        for x in range(int(min(xs) - w), int(max(xs) + w) + 1):
            px_, py_ = x + .5, y + .5; best = None
            for (sx, sy, su, tx, ty) in samp:
                d2 = (px_ - sx) ** 2 + (py_ - sy) ** 2
                if best is None or d2 < best[0]: best = (d2, su, (px_ - sx) * ty - (py_ - sy) * tx)
            if best[0] <= (w / 2) ** 2 + 0.01:
                out.append((x, y, best[1], -best[2]))
    return out


IRIS = set('12345PHh')


def mirror_eye(rows, iris=IRIS):
    """The far eye from the near-eye template: lids, lashes and sclera are mirrored, but the iris content (ramp,
    pupil, highlights) keeps its order, so both pupils look the same way and both highlights stay on the light side.
    Mirroring the iris too makes the face cross-eyed."""
    out = []
    for r in rows:
        m = list(r[::-1]); pos = [i for i, ch in enumerate(m) if ch in iris]
        if pos:
            a, b = min(pos), max(pos); m[a:b + 1] = m[a:b + 1][::-1]
        out.append(''.join(m))
    return out
