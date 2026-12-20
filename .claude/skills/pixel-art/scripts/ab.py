"""ab.py - before/after sheet for the drawing Process: raw 1x PNGs side by side at 1x and at --scale (default 4),
optionally a crop (the face) at --zoom (default 8). Nearest-neighbour only, so pixels stay pixels.

    python3 -I ab.py old.png new.png [more.png ...] -o ab.png [--scale 4] [--crop x,y,w,h] [--zoom 8] [--bg '#3a3346']

Give it raw 1x pictures (px.Canvas.save writes stem.png for this), not preview sheets. Labels are the file names.
"""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw


def big(im, k): return im.resize((im.width * k, im.height * k), Image.NEAREST)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('images', nargs='+')
    ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--scale', type=int, default=4)
    ap.add_argument('--crop', help='x,y,w,h in 1x pixels, shown at --zoom')
    ap.add_argument('--zoom', type=int, default=8)
    ap.add_argument('--bg', default='#3a3346')
    a = ap.parse_args(argv)
    if len(a.images) < 2: ap.error('give at least two pictures')
    ims = [Image.open(p).convert('RGBA') for p in a.images]
    rows = [ims, [big(i, a.scale) for i in ims]]
    if a.crop:
        x, y, w, h = (int(v) for v in a.crop.split(','))
        rows.append([big(i.crop((x, y, x + w, y + h)), a.zoom) for i in ims])
    pad, lab = 8, 12
    colw = [max(r[i].width for r in rows) for i in range(len(ims))]
    W = sum(colw) + pad * (len(ims) + 1)
    H = lab + sum(max(im.height for im in r) for r in rows) + pad * (len(rows) + 1)
    out = Image.new('RGBA', (W, H), a.bg)
    d = ImageDraw.Draw(out)
    x = pad
    for i, p in enumerate(a.images):
        d.text((x, 2), Path(p).stem, fill=(235, 235, 235, 255)); x += colw[i] + pad
    y = lab + pad
    for r in rows:
        x = pad
        for i, im in enumerate(r):
            out.alpha_composite(im, (x, y)); x += colw[i] + pad
        y += max(im.height for im in r) + pad
    out.save(a.out)
    print(f'{a.out}: {len(ims)} pictures, 1x / {a.scale}x' + (f' / crop {a.zoom}x' if a.crop else ''))


if __name__ == '__main__':
    main()
