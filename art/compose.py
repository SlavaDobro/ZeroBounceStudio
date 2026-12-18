"""Mockup + site screenshot -> panel for the reel.

    python art/compose.py <slug> [<slug> ...]

Takes art/mockups/<slug>-1.png (a device whose screen is flat chroma green, made by ChatGPT) and
art/shots/<slug>-desktop.png (the site's first screen, 1440x900), finds the green screen, puts the
screenshot into it and crops the panel to 4:3. The screenshot is placed by the same rule the
projector uses (cover, top-aligned, centered across), so the transition starts on the exact picture.

Writes src/lib/assets/works/<slug>-reel.webp (1440w) and <slug>-reel-800.webp, and the screen's
position on the panel (fractions) to src/lib/assets/works/reel.json.
"""
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
out = root.parent / 'src' / 'lib' / 'assets' / 'works'
data_file = out / 'reel.json'
data = json.loads(data_file.read_text('utf-8')) if data_file.exists() else {}


def green_box(im):
    """Bounding box of the chroma-green screen: rows and columns that are mostly green."""
    px = im.load()
    w, h = im.size
    cols = [0] * w
    rows = [0] * h
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if g > 140 and g > r * 1.5 and g > b * 1.5:
                cols[x] += 1
                rows[y] += 1
    cmax, rmax = max(cols), max(rows)
    if cmax == 0:
        raise SystemExit('no green screen found')
    xs = [x for x, c in enumerate(cols) if c > cmax * 0.5]
    ys = [y for y, c in enumerate(rows) if c > rmax * 0.5]
    return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1


def cover_top(shot, w, h):
    s = max(w / shot.width, h / shot.height)
    sw, sh = round(shot.width * s), round(shot.height * s)
    big = shot.resize((sw, sh), Image.LANCZOS)
    left = (sw - w) // 2
    return big.crop((left, 0, left + w, h))


for slug in sys.argv[1:]:
    mock = Image.open(root / 'mockups' / f'{slug}-1.png').convert('RGB')
    shot = Image.open(root / 'shots' / f'{slug}-desktop.png').convert('RGB')
    # Work on a smaller copy to find the screen quickly, then scale the box back.
    k = 4
    small = mock.resize((mock.width // k, mock.height // k), Image.BILINEAR)
    x0, y0, x1, y1 = green_box(small)
    # One small step outwards hides the anti-aliased green edge.
    x0, y0, x1, y1 = x0 * k - 2, y0 * k - 2, x1 * k + 2, y1 * k + 2
    mock.paste(cover_top(shot, x1 - x0, y1 - y0), (x0, y0))

    # Crop to 4:3 around the screen's center, keeping the screen inside.
    W, H = mock.size
    if W / H > 4 / 3:
        cw, ch = round(H * 4 / 3), H
    else:
        cw, ch = W, round(W * 3 / 4)
    cx = min(max((x0 + x1) // 2 - cw // 2, 0), W - cw)
    cy = min(max((y0 + y1) // 2 - ch // 2, 0), H - ch)
    panel = mock.crop((cx, cy, cx + cw, cy + ch))

    for width, suffix in ((1440, ''), (800, '-800')):
        h = round(width * 3 / 4)
        panel.resize((width, h), Image.LANCZOS).save(
            out / f'{slug}-reel{suffix}.webp', quality=82, method=6
        )
    data[slug] = {
        'x': round((x0 - cx) / cw, 4),
        'y': round((y0 - cy) / ch, 4),
        'w': round((x1 - x0) / cw, 4),
        'h': round((y1 - y0) / ch, 4),
    }
    print(slug, data[slug])

data_file.write_text(json.dumps(data, indent='\t') + '\n', 'utf-8')
