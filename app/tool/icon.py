#!/usr/bin/env python3
"""
Сэргэгийн PWA дүрс үүсгэнэ: public/icon-192.png, icon-512.png,
icon-maskable-512.png, apple-touch-icon.png.

Дүрс: «С» үсгийг дүрслэсэн нээлттэй цагираг, дунд нь нүдний цөөрөм (iris) —
«сэрэмжтэй нүд». Брэнд, дүр хуулаагүй, зөвхөн PIL-ээр зурсан хийсвэр дүрс.

    python3 tool/icon.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

BG = (13, 13, 13)          # #0d0d0d — апп-ын харанхуй суурь
BLUE = (57, 135, 229)      # #3987e5 — --bar
LIGHT = (240, 240, 235)
AMBER = (250, 178, 25)     # #fab219 — --warning
SS = 4                     # supersampling — ирмэг гөлгөр болно

OUT = Path(__file__).resolve().parent.parent / 'public'


def zurah(size: int, uuruu: float, mask_ugui: bool = False) -> Image.Image:
    """`uuruu` — агуулгын эзлэх хэсэг (maskable-д 0.62, ердийнд 0.78)."""
    s = size * SS
    img = Image.new('RGB', (s, s), BG)
    d = ImageDraw.Draw(img)

    if not mask_ugui:
        # Дугуйрсан дөрвөлжин суурь (maskable-д бүтэн дүүргэнэ)
        img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=BG)

    c = s / 2
    r = s * uuruu / 2              # цагирагийн гадна радиус
    w = r * 0.30                   # зузаан

    # «С» — баруун талаар нээлттэй 270° нум (+ дугуй үзүүр)
    box = [c - r, c - r, c + r, c + r]
    d.arc(box, start=45, end=315, fill=BLUE, width=int(w))
    import math
    for deg in (45, 315):
        a = math.radians(deg)
        mr = r - w / 2
        x, y = c + mr * math.cos(a), c + mr * math.sin(a)
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=BLUE)

    # Нүдний цөөрөм — цагирагийн дунд
    ir = r * 0.36
    d.ellipse([c - ir, c - ir, c + ir, c + ir], fill=LIGHT)
    pr = ir * 0.48
    d.ellipse([c - pr, c - pr, c + pr, c + pr], fill=BG)

    # Бяцхан сэрэмжлүүлэг цэг — «С»-ийн нээлттэй талд
    ar = r * 0.12
    ax = c + r * 0.78
    d.ellipse([ax - ar, c - ar, ax + ar, c + ar], fill=AMBER)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    zurah(192, 0.66).save(OUT / 'icon-192.png')
    zurah(512, 0.66).save(OUT / 'icon-512.png')
    # maskable: хөтөч дурын хэлбэрээр таслаж болно → агуулга төвийн 80%-д багтана
    zurah(512, 0.50, mask_ugui=True).convert('RGB').save(OUT / 'icon-maskable-512.png')
    # iOS өөрөө дугуйруулдаг тул дөрвөлжин, тунгалаггүй
    zurah(180, 0.60, mask_ugui=True).convert('RGB').save(OUT / 'apple-touch-icon.png')
    print('icon: public/ дотор 4 файл үүслээ')


if __name__ == '__main__':
    main()
