"""Draws the 14 loyalty badges of the YouTube channel memberships into badges/ and a preview sheet.

Run:  py youtube-membership/make_badges.py      (needs pillow)
"""
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
OUT = HERE / "badges"
FONT = HERE.parent / "roc-library" / "public" / "font" / "Mali-Regular.ttf"

S = 1024  # drawn this big, saved at SIZE
SIZE = 256
INK = (20, 16, 24, 255)

# (light, dark) of each metal
GREY = ((150, 156, 166), (92, 98, 110))
BRONZE = ((232, 156, 92), (150, 82, 40))
SILVER = ((250, 253, 255), (160, 184, 212))
GOLD = ((255, 232, 104), (232, 160, 16))

NAVY = ((58, 78, 128), (24, 32, 62))
ORANGE = ((255, 178, 36), (240, 78, 16))
EAR = ((58, 56, 70), (20, 18, 26))


def gradient(top, bottom):
    ramp = Image.new("RGBA", (1, S))
    for y in range(S):
        t = y / (S - 1)
        ramp.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    return ramp.resize((S, S))


def blank_mask():
    return Image.new("L", (S, S), 0)


def grow(mask, px):
    """The mask made fatter by px, with round corners."""
    return mask.filter(ImageFilter.GaussianBlur(px / 2)).point(lambda v: 255 if v > 6 else 0)


def paste(canvas, mask, colours, outline=30):
    if outline:
        canvas.paste(Image.new("RGBA", (S, S), INK), (0, 0), grow(mask, outline))
    box = mask.getbbox()
    top, bottom = box[1], box[3]
    fill = Image.new("RGBA", (S, S))
    fill.paste(gradient(*colours).resize((S, bottom - top)), (0, top))
    canvas.paste(fill, (0, 0), mask)


# ---- backgrounds ----------------------------------------------------------

def disc(colours, ring):
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    outer = blank_mask()
    ImageDraw.Draw(outer).ellipse((24, 24, S - 24, S - 24), fill=255)
    paste(canvas, outer, ring, outline=0)
    inner = blank_mask()
    ImageDraw.Draw(inner).ellipse((84, 84, S - 84, S - 84), fill=255)
    paste(canvas, inner, colours, outline=0)
    return canvas


def shield_points(inset):
    side = 140 + inset
    pts = [(side, 70 + inset), (S - side, 70 + inset), (S - side, 540)]
    for i in range(1, 20):  # lower right curve down to the tip
        t = i / 20
        x = (S - side) + (512 - (S - side)) * t ** 1.5
        y = 540 + (975 - inset * 1.4 - 540) * (1 - (1 - t) ** 1.5)
        pts.append((x, y))
    pts.append((512, 975 - inset * 1.4))
    pts += [(S - x, y) for x, y in reversed(pts[2:-1])]
    return pts


def bezier(p0, p1, p2, p3, steps=30):
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        yield tuple(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d
                    for a, b, c, d in zip(p0, p1, p2, p3))


def ear_mask(mirror):
    pts = [*bezier((280, 52), (130, 30), (22, 150), (20, 390)),
           *bezier((20, 390), (18, 560), (70, 640), (130, 600)),
           *bezier((130, 600), (200, 540), (150, 270), (280, 52))]
    if mirror:
        pts = [(S - x, y) for x, y in pts]
    m = blank_mask()
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m


def dog_shield(colours, ring):
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    for inset, fill in ((0, ring), (52, colours)):
        m = blank_mask()
        ImageDraw.Draw(m).polygon(shield_points(inset), fill=255)
        paste(canvas, m, fill, outline=0)
    for mirror in (False, True):
        ear = ear_mask(mirror)
        paste(canvas, ear, ring, outline=34)           # gold rim, so black ears show on a dark page
        core = ear.filter(ImageFilter.GaussianBlur(16)).point(lambda v: 255 if v > 232 else 0)
        paste(canvas, core, EAR, outline=0)             # the channel dog's black ears
    nose = blank_mask()
    d = ImageDraw.Draw(nose)
    d.ellipse((406, 822, 618, 962), fill=255)
    paste(canvas, nose, EAR, outline=30)
    ImageDraw.Draw(canvas).ellipse((448, 842, 522, 878), fill=(196, 200, 216, 255))
    return canvas


# ---- emblems ---------------------------------------------------------------

def bone_mask():
    m = blank_mask()
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((280, 432, 744, 592), 60, fill=255)
    for x in (285, 739):
        for y in (420, 604):
            d.ellipse((x - 112, y - 112, x + 112, y + 112), fill=255)
    return m.rotate(35, resample=Image.BICUBIC, center=(512, 512))


def paw_mask():
    m = blank_mask()
    d = ImageDraw.Draw(m)
    for cx, cy, rx, ry, angle in ((262, 465, 82, 108, 28), (412, 300, 86, 118, 9),
                                  (612, 300, 86, 118, -9), (762, 465, 82, 108, -28)):
        toe = blank_mask()
        ImageDraw.Draw(toe).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
        m = ImageChops.lighter(m, toe.rotate(angle, resample=Image.BICUBIC, center=(cx, cy)))
    d = ImageDraw.Draw(m)
    pad = blank_mask()
    p = ImageDraw.Draw(pad)
    p.ellipse((300, 560, 520, 790), fill=255)
    p.ellipse((504, 560, 724, 790), fill=255)
    p.ellipse((364, 462, 660, 750), fill=255)
    return ImageChops.lighter(m, pad)


def bone_stack_masks(count):
    """count bones lying flat, one above another."""
    width, height, step = {1: (520, 290, 0), 2: (480, 228, 258), 3: (440, 180, 204), 4: (400, 138, 158)}[count]
    one = blank_mask()
    d = ImageDraw.Draw(one)
    r = height * 0.31
    left, right = 512 - width / 2, 512 + width / 2
    d.rounded_rectangle((left + r, 512 - height * 0.23, right - r, 512 + height * 0.23), height * 0.1, fill=255)
    for x in (left + r, right - r):
        for y in (512 - height / 2 + r, 512 + height / 2 - r):
            d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    first = 465 - step * (count - 1) / 2
    return [ImageChops.offset(one, 0, round(first + i * step - 512)) for i in range(count)]


def star_mask(cx, cy, r):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.47
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    m = blank_mask()
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m


STARS = {
    1: [(512, 480, 320)],
    2: [(352, 455, 200), (672, 455, 200)],
    3: [(512, 300, 188), (346, 585, 188), (678, 585, 188)],
}


def paw_at(cx, cy, size):
    m = blank_mask()
    m.paste(paw_mask().crop((150, 170, 874, 830)).resize((size, round(size * 660 / 724)), Image.LANCZOS),
            (round(cx - size / 2), round(cy - size * 330 / 724)))
    return m


def bitten_cap():
    """The top rank: the lieutenant's cap in gold, with a bite taken out of it."""
    canvas = disc(ORANGE, GOLD)

    cap = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    crown = blank_mask()
    d = ImageDraw.Draw(crown)
    d.ellipse((130, 180, 894, 480), fill=255)
    d.polygon([(140, 345), (884, 345), (770, 640), (254, 640)], fill=255)
    paste(cap, crown, NAVY, outline=40)

    band = blank_mask()
    ImageDraw.Draw(band).polygon([(232, 545), (792, 545), (760, 660), (264, 660)], fill=255)
    paste(cap, band, GOLD, outline=34)

    visor = blank_mask()
    d = ImageDraw.Draw(visor)
    d.pieslice((222, 520, 802, 850), 0, 180, fill=255)
    paste(cap, visor, ((52, 52, 66), (8, 8, 14)), outline=34)

    emblem = paw_mask().resize((300, 300), Image.LANCZOS)
    placed = blank_mask()
    placed.paste(emblem, (362, 235))
    paste(cap, placed, GOLD, outline=22)

    # the bite: a row of round tooth marks along a curve on the right side
    bite = blank_mask()
    d = ImageDraw.Draw(bite)
    d.ellipse((790, 185, 1070, 465), fill=255)
    for deg in range(100, 271, 34):
        x = 930 + 142 * math.cos(math.radians(deg))
        y = 325 + 142 * math.sin(math.radians(deg))
        d.ellipse((x - 52, y - 52, x + 52, y + 52), fill=255)
    alpha = cap.getchannel("A")
    edge = ImageChops.multiply(grow(bite, 34), alpha)
    cap.paste(Image.new("RGBA", (S, S), INK), (0, 0), edge)
    cap.putalpha(ImageChops.subtract(cap.getchannel("A"), bite))

    canvas.alpha_composite(cap)
    return canvas


def badge(kind, metal=None, count=0):
    if kind == "cap":
        return bitten_cap()
    if kind == "bone":
        canvas = disc(NAVY, metal)
        paste(canvas, bone_mask(), metal, outline=36)
    elif kind == "paw":
        canvas = disc(NAVY, metal)
        paste(canvas, paw_mask(), metal, outline=36)
    elif kind == "bones":
        canvas = dog_shield(NAVY, GOLD)
        for m in bone_stack_masks(count):
            paste(canvas, m, GOLD, outline=24)
    else:
        canvas = dog_shield(ORANGE, GOLD)
        for cx, cy, r in STARS[count]:
            paste(canvas, star_mask(cx, cy, r), SILVER, outline=30)
            paste(canvas, paw_at(cx, cy + r * 0.07, round(r * 0.8)), NAVY, outline=0)
    return canvas


BADGES = [
    ("01-new", "ใหม่", ("bone", GREY)),
    ("02-1month", "1 เดือน", ("bone", BRONZE)),
    ("03-2months", "2 เดือน", ("bone", SILVER)),
    ("04-6months", "6 เดือน", ("paw", BRONZE)),
    ("05-1year", "1 ปี", ("paw", SILVER)),
    ("06-2years", "2 ปี", ("paw", GOLD)),
    ("07-3years", "3 ปี", ("bones", None, 1)),
    ("08-4years", "4 ปี", ("bones", None, 2)),
    ("09-5years", "5 ปี", ("bones", None, 3)),
    ("10-6years", "6 ปี", ("bones", None, 4)),
    ("11-7years", "7 ปี", ("star", None, 1)),
    ("12-8years", "8 ปี", ("star", None, 2)),
    ("13-9years", "9 ปี", ("star", None, 3)),
    ("14-10years", "10 ปี", ("cap",)),
]


def main():
    OUT.mkdir(exist_ok=True)
    done = []
    for name, label, spec in BADGES:
        image = badge(*spec).resize((SIZE, SIZE), Image.LANCZOS)
        image.save(OUT / f"{name}.png", optimize=True)
        done.append((label, image))

    # preview: each badge large, then at the sizes YouTube shows it, on a dark and a light page
    font = ImageFont.truetype(str(FONT), 22)
    cols, cw, ch = 7, 170, 250
    rows = math.ceil(len(done) / cols)
    sheet = Image.new("RGBA", (cols * cw, rows * ch), (24, 24, 24, 255))
    d = ImageDraw.Draw(sheet)
    for i, (label, image) in enumerate(done):
        x, y = (i % cols) * cw, (i // cols) * ch
        sheet.alpha_composite(image.resize((128, 128), Image.LANCZOS), (x + 21, y + 14))
        d.text((x + cw / 2, y + 168), label, font=font, fill="white", anchor="mm")
        d.rectangle((x + 85, y + 192, x + cw - 6, y + 240), fill=(255, 255, 255, 255))
        for j, size in enumerate((32, 16)):
            small = image.resize((size, size), Image.LANCZOS)
            dx = (22, 62)[j] - size // 2 + 4
            sheet.alpha_composite(small, (x + dx, y + 216 - size // 2))
            sheet.alpha_composite(small, (x + 85 + dx - 4, y + 216 - size // 2))
    sheet.save(HERE / "badges-preview.png")
    print("saved", len(done), "badges to", OUT)


if __name__ == "__main__":
    main()
