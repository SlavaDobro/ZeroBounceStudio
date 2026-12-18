"""Screenshots in art/shots/ -> webp for the cards in src/lib/assets/works/.

    python art/convert.py <slug> [<slug> ...]

<slug>-desktop.png (1440x900) -> <slug>-desktop.webp and <slug>-desktop-720.webp
<slug>-mobile.png (780x1688)  -> <slug>-mobile.webp
Prints the average color of the first screen (a hint for `bg` and `glow` in works.ts).
"""
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
out = root.parent / 'src' / 'lib' / 'assets' / 'works'
out.mkdir(parents=True, exist_ok=True)

def save(im, path, width):
    h = round(im.height * width / im.width)
    im.resize((width, h), Image.LANCZOS).save(path, quality=80, method=6)

for slug in sys.argv[1:]:
    d = Image.open(root / 'shots' / f'{slug}-desktop.png').convert('RGB')
    m = Image.open(root / 'shots' / f'{slug}-mobile.png').convert('RGB')
    save(d, out / f'{slug}-desktop.webp', d.width)
    save(d, out / f'{slug}-desktop-720.webp', 720)
    save(m, out / f'{slug}-mobile.webp', m.width)
    avg = d.resize((1, 1), Image.LANCZOS).getpixel((0, 0))
    top = d.crop((0, 0, d.width, 40)).resize((1, 1), Image.LANCZOS).getpixel((0, 0))
    print(slug, 'avg #%02x%02x%02x' % avg, 'top #%02x%02x%02x' % top)
