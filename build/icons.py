from PIL import Image, ImageDraw
import sys
out = sys.argv[1]
for size in (180, 192, 512):
    S = size * 4
    im = Image.new('RGB', (S, S), (247, 238, 240))
    d = ImageDraw.Draw(im)
    # hai vòng tròn lồng nhau tượng trưng hai bé
    r = S * 0.22
    for cx, col in ((S * 0.38, (233, 138, 160)), (S * 0.62, (120, 170, 220))):
        cy = S * 0.5
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
        d.ellipse([cx - r * 0.55, cy - r * 0.95, cx + r * 0.55, cy - r * 0.15], fill=(255, 236, 225))
    im = im.resize((size, size), Image.LANCZOS)
    im.save(f'{out}/icon-{size}.png')
