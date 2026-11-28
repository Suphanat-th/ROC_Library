"""
Draws the inventory icon of the Custom Costume Chizendaisu.Mb (see GLOSSARY): a 24 x 24 pixel picture like the game's
own item icons, made bigger without blurring (4 times) so it stays sharp on screens with many pixels.

    py scripts/make-chizendaisu-icon.py

Writes public/assets/costume/cc/chizendaisu_mb/icon.png. The costume's pictures are made by
scripts/make-custom-costume.py, which does not touch this file.
"""
import os

from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets", "costume", "cc", "chizendaisu_mb", "icon.png")
SIZE = 24
UPSCALE = 4

PALETTE = {
    "K": (16, 8, 26, 255),      # outline
    "d": (52, 36, 84, 255),     # cross, dark side
    "l": (112, 82, 178, 255),   # cross, lit side
    "L": (190, 160, 250, 255),  # bright edge
    "y": (255, 228, 106, 255),  # flame core
    "o": (255, 150, 36, 255),   # flame
    "r": (214, 54, 31, 255),    # flame edge
    "p": (255, 95, 134, 255),   # pink lightning
    "w": (255, 255, 255, 255),  # white
    "b": (111, 140, 255, 255),  # blue spark
    "e": (255, 122, 217, 255),  # eyes
    "x": (9, 5, 14, 255),       # ink on the ground
    "R": (192, 36, 61, 255),    # edge of the ink
}

image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))


def put(x, y, key):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        image.putpixel((x, y), PALETTE[key])


def mirrored(x, y, key):
    put(x, y, key)
    put(SIZE - 1 - x, y, key)


# A soft violet disc behind it, so the dark cross shows on the dark tile; lighter at the rim.
for y in range(SIZE):
    for x in range(SIZE):
        distance = ((x - 11.5) ** 2 + (y - 11.5) ** 2) ** 0.5
        if distance < 11.5:
            image.putpixel((x, y), (96, 62, 170, 120 if distance < 9 else 70))

# The ink on the ground and its red edge.
for y, (x0, x1) in {21: (5, 18), 22: (3, 20), 23: (6, 17)}.items():
    for x in range(x0, x1 + 1):
        put(x, y, "R" if x in (x0, x1) or (y == 23 and x % 2 == 0) else "x")

# The pole, with its lit side to the left.
for y in range(7, 22):
    put(10, y, "K")
    put(11, y, "l")
    put(12, y, "d")
    put(13, y, "K")

# The cross-bar.
for x in range(3, 21):
    put(x, 9, "K")
    put(x, 10, "L" if x in (4, 19) else "l")
    put(x, 11, "d")
    put(x, 12, "K")
put(3, 10, "K")
put(3, 11, "K")
put(20, 10, "K")
put(20, 11, "K")
put(11, 10, "L")
put(11, 11, "l")

# The Cerberus head on top: black, with a violet edge, two horns and pink eyes.
for y, (x0, x1) in {3: (9, 14), 4: (8, 15), 5: (8, 15), 6: (9, 14)}.items():
    for x in range(x0, x1 + 1):
        put(x, y, "K")
for x in range(9, 15):
    put(x, 3, "L" if x in (10, 13) else "l")
put(8, 4, "l")
put(15, 4, "l")
put(8, 2, "K")
put(15, 2, "K")
put(7, 1, "K")
put(16, 1, "K")
put(8, 1, "l")
put(15, 1, "l")
put(10, 4, "e")
put(13, 4, "e")
put(10, 5, "p")
put(13, 5, "p")
put(10, 6, "w")
put(13, 6, "w")

# Flames on either side, like the fire wings of the design.
for x, y, key in [(5, 1, "r"), (5, 2, "o"), (4, 3, "o"), (5, 3, "y"), (4, 4, "r"), (5, 4, "o"), (6, 4, "r"), (6, 3, "r")]:
    mirrored(x, y, key)

# Lightning along the pole and over the arms.
for x, y, key in [(12, 13, "p"), (11, 14, "p"), (12, 15, "w"), (12, 16, "p"), (13, 17, "p"), (12, 18, "w"), (11, 19, "p")]:
    put(x, y, key)
for x, y, key in [(6, 8, "b"), (7, 8, "w"), (5, 7, "b"), (17, 8, "b"), (16, 8, "w"), (18, 7, "b")]:
    put(x, y, key)

big = image.resize((SIZE * UPSCALE, SIZE * UPSCALE), Image.NEAREST)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
big.save(OUT)
print("saved", os.path.normpath(OUT))
