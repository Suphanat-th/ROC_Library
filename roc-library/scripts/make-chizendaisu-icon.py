"""
Draws the inventory icon of the Custom Costume Chizendaisu.Mb (see GLOSSARY): a 24 x 24 pixel picture like the game's
own item icons, made bigger without blurring (4 times) so it stays sharp on screens with many pixels. It follows the
costume's own art: the black cross with the violet edge and the threaded pole, the horned Cerberus head with its pink
eyes and fangs, the fire wings of its last frames, red lightning and a red aura.

    py scripts/make-chizendaisu-icon.py

Writes public/assets/costume/cc/chizendaisu_mb/cover.png (not icon.png: the Asset host's cache had remembered a
"not found" for that name). scripts/make-custom-costume.py does not touch this file.
"""
import os

from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets", "costume", "cc", "chizendaisu_mb", "cover.png")
SIZE = 24
UPSCALE = 4

PALETTE = {
    "K": (10, 5, 16, 255),       # black of the cross and the head
    "V": (150, 112, 226, 255),   # violet edge
    "v": (58, 38, 104, 255),     # violet shade
    "R": (255, 44, 62, 255),     # red lightning
    "P": (255, 168, 184, 255),   # its hot core
    "W": (255, 255, 255, 255),
    "O": (255, 140, 30, 255),    # fire
    "Y": (255, 222, 90, 255),    # fire core
    "r": (210, 48, 30, 255),     # fire edge
    "E": (255, 94, 208, 255),    # eyes
}

image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))


def put(x, y, key):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        image.putpixel((x, y), PALETTE[key])


def both(x, y, key):
    """The same pixel on the other side too (the picture is symmetrical about its middle)."""
    put(x, y, key)
    put(SIZE - 1 - x, y, key)


# A red aura behind it, soft, so the black shows against the dark tile without a heavy ball.
for y in range(SIZE):
    for x in range(SIZE):
        distance = ((x - 11.5) ** 2 + (y - 11.5) ** 2) ** 0.5
        if distance < 11.8:
            image.putpixel((x, y), (170, 18, 40, 105 if distance < 6 else 66 if distance < 9 else 34))

# The pole, threaded: the left column is lit on every other pixel.
for y in range(9, 23):
    put(10, y, "K")
    put(13, y, "K")
    put(11, y, "V" if y % 2 == 0 else "v")
    put(12, y, "v")

# The cross-bar: a violet edge on top, black under it, a violet shade below.
for x in range(3, 21):
    put(x, 10, "V")
    put(x, 11, "K")
    put(x, 12, "v")
put(2, 11, "K")
put(21, 11, "K")

# The head (the left half is drawn, the right half is its mirror): two tall ears, a black face with a violet rim,
# slanting pink eyes, a snout that narrows and a fang.
for x, y, key in [
    (7, 0, "V"),
    (6, 1, "V"), (7, 1, "K"), (8, 1, "V"),
    (6, 2, "V"), (7, 2, "K"), (8, 2, "K"), (9, 2, "V"),
    (6, 3, "V"), (7, 3, "K"), (8, 3, "K"), (9, 3, "K"), (10, 3, "V"), (11, 3, "V"),
    (7, 4, "V"), (8, 4, "K"), (9, 4, "K"), (10, 4, "K"), (11, 4, "K"),
    (8, 5, "V"), (9, 5, "E"), (10, 5, "W"), (11, 5, "K"),
    (9, 6, "K"), (10, 6, "K"), (11, 6, "K"),
    (10, 7, "K"), (11, 7, "K"),
    (10, 8, "W"), (11, 8, "K"),
]:
    both(x, y, key)

# Fire wings either side of the head.
for x, y, key in [(4, 1, "r"), (3, 2, "O"), (4, 2, "r"), (2, 3, "Y"), (3, 3, "O"), (2, 4, "O"), (3, 4, "Y"), (3, 5, "O"), (4, 6, "O"), (5, 7, "r"), (4, 5, "r")]:
    both(x, y, key)

# Red lightning: down the pole, and out of the bar's two ends and the arms.
for x, y, key in [(12, 13, "R"), (11, 14, "P"), (11, 15, "R"), (12, 16, "R"), (12, 17, "P"), (11, 18, "R"), (12, 19, "R"), (11, 20, "R"), (12, 21, "P")]:
    put(x, y, key)
for x, y, key in [(2, 12, "R"), (3, 13, "P"), (3, 14, "R"), (2, 15, "R"), (3, 16, "P"), (3, 17, "R"), (7, 13, "R"), (6, 14, "P"), (6, 15, "R"), (5, 16, "R"), (5, 17, "P"), (4, 9, "R"), (3, 8, "P")]:
    both(x, y, key)

big = image.resize((SIZE * UPSCALE, SIZE * UPSCALE), Image.NEAREST)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
big.save(OUT)
print("saved", os.path.normpath(OUT))
