"""
Turns a designer's layered .psd into the pictures of a Custom Costume (see GLOSSARY) for the Costume simulator.

    py scripts/make-custom-costume.py "<design>.psd" chizendaisu_mb [front side back sit]

Naming views renders only those (run one process per view to go faster); manifest.json is made from what is on disk.

Writes public/assets/costume/cc/<key>/ (gitignored, uploaded to the Asset host by scripts/upload-costume.mjs):
  manifest.json   the views, their frames' size and where the character's feet are in them, the time of each frame
  <view>.webp     the frames of one view side by side (6 to a row)

The design holds Photoshop's frame animation: each layer's `mlst` block says, frame by frame, whether the layer is shown
(a state without `enab` keeps the one before). Each view is one group of the .psd (the cross, its Cerberus head and aura,
the glow in front and behind, and the Ground where it has one); the little character drawn in every view is only a ruler:
its feet are where the game's character stands, and its height tells how big the design is drawn.

Needs: pip install "psd-tools[composite]" numpy pillow
"""
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image
from psd_tools import PSDImage
from psd_tools.api.layers import PixelLayer
from psd_tools.constants import Tag
from psd_tools.psd.descriptor import Descriptor
from psd_tools.psd.parse_limits import ParseLimits

from costume_haze import HAZE_CUT, cut_haze

if len(sys.argv) < 3:
    sys.exit(__doc__)
PSD_PATH, KEY = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3:]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "assets", "costume", "cc", KEY)
os.makedirs(OUT, exist_ok=True)

# The .psd draws the little character 2 times as big as the game does in every view but the front one, which is 4
# times (its 305 pixels against about 76 in the game). `scale` brings a view down to the game's pixels.
VIEWS = {
    "front": {"group": "idle_front", "scale": 0.25, "boost": 1.10},
    "side": {"group": "idle_side", "scale": 0.5, "boost": 1.00},
    "back": {"group": "idle_back", "scale": 0.5, "boost": 1.08},
    "sit": {"group": "sit", "scale": 0.5, "boost": 1.18},
}
# `boost` makes the design a little bigger than the ruler says, because the game's character is taller than the little
# one drawn in the design (the head of a Novice stands 79 pixels above its feet, the ruler's 70 in the front view; 60
# against 47 sitting). Measured so the space between the cross-bar and the head is the one the design shows.
# The game's origin is between the character's feet; the ruler's lowest pixels are its shadow on the ground.
FEET_ABOVE_BOTTOM = 6  # in the game's pixels
COLUMNS = 6
CANVAS = (0, 0, 1920, 1440)

print("opening", PSD_PATH, flush=True)
psd = PSDImage.open(PSD_PATH, parse_limits=ParseLimits(max_objects=None, max_nesting_depth=None))


def read_timeline():
    """
    The Timeline panel's frames in the order they play, with how long each stays (hundredths of a second). A frame is
    named by an id; the order the layers' states are kept in is the order the frames were made, not the order they play.
    """
    raw = bytes(psd.image_resources[4003].data)
    assert raw[:8] == b"maniIRFR", "no Timeline in this file"
    total = struct.unpack(">I", raw[8:12])[0]
    position = 12
    while position < 12 + total:
        key = raw[position + 4:position + 8]
        length = struct.unpack(">I", raw[position + 8:position + 12])[0]
        if key == b"AnDs":
            body = io.BytesIO(raw[position + 12:position + 12 + length])
            body.read(4)  # version
            frames = Descriptor.read(body)[b"FrIn"]
            return [(f[b"FrID"], f[b"FrDl"]) for f in frames]
        position += 12 + length + (length % 2)
    raise SystemExit("no frame list in the Timeline")


TIMELINE = read_timeline()
FRAME_IDS = [frame_id for frame_id, _ in TIMELINE]
# Time each frame stays on screen, in ms.
FRAME_MS = [delay * 10 for _, delay in TIMELINE]
FRAMES = len(TIMELINE)
print("timeline", FRAME_IDS, FRAME_MS, flush=True)


def mlst(layer):
    try:
        blocks = layer._record.tagged_blocks.get_data(Tag.METADATA_SETTING)
    except Exception:
        return None
    for item in blocks:
        if item.key == b"mlst":
            return item.data
    return None


# Whether each layer is shown in each frame of the Timeline. A layer keeps a list of states in the order the frames were
# made (a state without `enab` keeps the one before it) and says which frame ids each state holds.
shown = {}
for layer in psd.descendants():
    data = mlst(layer)
    if data is None:
        continue
    current, by_id = None, {}
    for state in data[b"LaSt"]:
        if b"enab" in state:
            current = bool(state[b"enab"])
        for frame_id in state.get(b"FrLs", []):
            by_id[frame_id] = current
    if all(frame_id in by_id for frame_id in FRAME_IDS):
        shown[id(layer)] = [by_id[frame_id] for frame_id in FRAME_IDS]


def show_frame(frame):
    for layer in psd.descendants():
        per_frame = shown.get(id(layer))
        if per_frame is not None and per_frame[frame] is not None:
            layer.visible = per_frame[frame]


def find(group, name):
    for layer in group.descendants():
        if layer.name == name:
            return layer
    return None


def flatten_handle(group):
    """The handle is about a hundred rectangles that never change; draw them once and stand a picture in for them."""
    sword = [c for c in group if c.name == "Sword"][0]
    vector = find(sword, "vector-sword")
    handle = find(vector, "ด้ามดาบ")
    if handle is None:
        return None
    picture = handle.composite(force=True)
    left, top = handle.bbox[0], handle.bbox[1]
    stand_in = PixelLayer.frompil(picture, psd, "handle", top=top, left=left)
    vector.append(stand_in)
    return handle


def light_from_screen(image):
    """
    The glows are pictures on black laid with Photoshop's "screen", which only lights what is under them. Drawn alone
    the black is solid, so it is turned into light that is see-through where it is dark: each pixel's see-through is its
    brightest colour, and its colour is what is left once that is taken out.
    """
    data = np.asarray(image).astype(np.float32) / 255
    lit = data[..., :3] * data[..., 3:4]
    alpha = lit.max(axis=-1, keepdims=True)
    colour = np.where(alpha > 1e-6, lit / np.maximum(alpha, 1e-6), 0)
    return Image.fromarray((np.concatenate([colour, alpha], axis=-1) * 255 + 0.5).astype(np.uint8), "RGBA")


def premultiplied_resize(image, size):
    return image.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


first_frames = {}

for view, spec in VIEWS.items():
    if ONLY and view not in ONLY:
        continue
    group = [layer for layer in psd if layer.name == spec["group"]][0]
    ruler = [c for c in group if c.name == "Characture"][0]
    for other in psd:
        other.visible = other is group
    ruler.visible = False

    handle = flatten_handle(group)
    pictures = []
    for frame in range(FRAMES):
        show_frame(frame)
        ruler.visible = False
        if handle is not None:
            handle.visible = False
        # The design stacks, bottom to top: the glow behind, the cross, the glow in front, the Ground (only where a view
        # has one) and a Group Effect, which follows its own frames. Each is drawn alone so the glows can be turned from
        # "screen on black" into light with its own see-through.
        picture = Image.new("RGBA", (CANVAS[2], CANVAS[3]), (0, 0, 0, 0))
        wanted = {c.name: True if c.name in ("Shadow Back", "Sword", "Shadow Front", "Ground") else c.visible for c in group}
        for name in ("Shadow Back", "Sword", "Shadow Front", "Ground", "Group Effect"):
            part = next((c for c in group if c.name == name), None)
            if part is None or not wanted[name]:
                continue
            for child in group:
                child.visible = child is part
            layer_picture = group.composite(viewport=CANVAS, force=True).convert("RGBA")
            if name in ("Shadow Back", "Shadow Front"):
                layer_picture = light_from_screen(layer_picture)
            picture = Image.alpha_composite(picture, layer_picture)
        pictures.append(picture)
        print(f"{view} frame {frame + 1}/{FRAMES}", flush=True)

    # Where the feet are, in the design's pixels: under the middle of the ruler.
    rx0, ry0, rx1, ry1 = ruler.bbox
    feet_x = (rx0 + rx1) / 2
    feet_y = ry1 - FEET_ABOVE_BOTTOM / spec["scale"]
    scale = spec["scale"] * spec["boost"]

    boxes = [p.getbbox() for p in pictures if p.getbbox()]
    x0 = min(b[0] for b in boxes)
    y0 = min(b[1] for b in boxes)
    x1 = max(b[2] for b in boxes)
    y1 = max(b[3] for b in boxes)
    # Cut on whole game pixels around the feet, so every frame keeps its place.
    left = int(np.floor((feet_x - x0) * scale))
    right = int(np.ceil((x1 - feet_x) * scale))
    up = int(np.floor((feet_y - y0) * scale))
    down = int(np.ceil((y1 - feet_y) * scale))
    width, height = left + right, up + down

    cells = []
    for picture in pictures:
        # The design's pixel that lies on the feet becomes the cell's (left, up).
        origin_x = feet_x - left / scale
        origin_y = feet_y - up / scale
        crop = picture.crop((int(round(origin_x)), int(round(origin_y)), int(round(origin_x + width / scale)), int(round(origin_y + height / scale))))
        # The faint violet cloud the glows leave around the costume goes (see costume_haze.py).
        cells.append(cut_haze(premultiplied_resize(crop, (width, height))))

    rows = -(-FRAMES // COLUMNS)
    sheet = Image.new("RGBA", (COLUMNS * width, rows * height), (0, 0, 0, 0))
    for i, cell in enumerate(cells):
        sheet.paste(cell, ((i % COLUMNS) * width, (i // COLUMNS) * height))
    sheet.save(os.path.join(OUT, f"{view}.webp"), "WEBP", quality=88, alpha_quality=100, method=6)
    first_frames[view] = cells
    with open(os.path.join(OUT, f"view_{view}.json"), "w", encoding="utf-8") as fragment:
        json.dump({"file": f"{view}.webp", "width": width, "height": height, "feetX": left, "feetY": up}, fragment)
    print(view, "cell", width, "x", height, "feet at", left, up, flush=True)

# The manifest holds every view found on disk, so views made by separate runs end up in one file.
manifest = {"key": KEY, "frameMs": FRAME_MS, "columns": COLUMNS, "hazeCut": HAZE_CUT, "views": {}}
for view in VIEWS:
    fragment_path = os.path.join(OUT, f"view_{view}.json")
    if os.path.exists(fragment_path):
        with open(fragment_path, encoding="utf-8") as fragment:
            manifest["views"][view] = json.load(fragment)
with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as handle_file:
    json.dump(manifest, handle_file, indent=1)
print("done", OUT, "views in the manifest:", list(manifest["views"]))
