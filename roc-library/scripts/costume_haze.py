"""
Cuts the faint haze out of a Custom Costume's pictures (see GLOSSARY).

The design's glows leave a large, nearly see-through violet cloud around the costume (97% of the visible pixels of a
frame, each under 5% opaque). On the Costume simulator's blue stage it vanishes, but on a white page it shows as a lilac
smudge and on a dark one as a ring. Every pixel that is less opaque than `HAZE_CUT` (out of 255) goes, and the ones
just above it fade in, so no edge is left.

make-custom-costume.py calls `cut_haze` on every frame it draws. For sheets already made (the .psd is not always at
hand), run this file on them once:

    py scripts/costume_haze.py chizendaisu_mb

It rewrites public/assets/costume/cc/<key>/<view>.webp in place and notes `hazeCut` in manifest.json, so a second run
does nothing. Keep a copy of the sheets first if the originals matter: the cut cannot be undone.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HAZE_CUT = 12


def cut_haze(image):
    """The picture (RGBA) with every pixel under HAZE_CUT (of 255) made clear, fading in up to twice that."""
    data = np.asarray(image.convert("RGBA")).astype(np.float32)
    alpha = data[..., 3]
    data[..., 3] = alpha * np.clip((alpha - HAZE_CUT) / HAZE_CUT, 0, 1)
    return Image.fromarray((data + 0.5).astype(np.uint8), "RGBA")


def save_sheet(sheet, path):
    sheet.save(path, "WEBP", quality=88, alpha_quality=100, method=6)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets", "costume", "cc", sys.argv[1])
    manifest_path = os.path.join(folder, "manifest.json")
    with open(manifest_path, encoding="utf-8") as handle:
        manifest = json.load(handle)
    if manifest.get("hazeCut"):
        sys.exit(f"already cut (hazeCut {manifest['hazeCut']}): nothing to do")
    for name, view in manifest["views"].items():
        path = os.path.join(folder, view["file"])
        cut = cut_haze(Image.open(path))
        save_sheet(cut, path)
        print(name, "done", flush=True)
    manifest["hazeCut"] = HAZE_CUT
    with open(manifest_path, "w", encoding="utf-8") as handle:
        json.dump(manifest, handle, indent=1)
    print("hazeCut", HAZE_CUT, "noted in the manifest")
