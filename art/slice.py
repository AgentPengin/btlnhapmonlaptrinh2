import os
import numpy as np
from PIL import Image

ART = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ART, "cards")
os.makedirs(OUT, exist_ok=True)

def bands(proj, min_gap=25, min_len=60):
    idx = np.where(proj > 0)[0]
    if len(idx) == 0:
        return []
    res, s, prev = [], idx[0], idx[0]
    for i in idx[1:]:
        if i - prev > min_gap:
            res.append((s, prev + 1)); s = i
        prev = i
    res.append((s, prev + 1))
    return [(a, b) for a, b in res if b - a >= min_len]

def slice_sheet(path, rows_names):
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(int)
    bg = np.median(np.concatenate([a[:30, :30].reshape(-1, 3), a[:30, -30:].reshape(-1, 3),
                                   a[-30:, :30].reshape(-1, 3), a[-30:, -30:].reshape(-1, 3)]), axis=0)
    mask = np.abs(a - bg).sum(axis=2) > 40
    row_proj = (mask.sum(axis=1) > im.width * 0.03).astype(int)
    rb = bands(row_proj)
    print(os.path.basename(path), im.size, "row bands", rb)
    assert len(rb) == len(rows_names), (rb, rows_names)
    for (y0, y1), names in zip(rb, rows_names):
        sub = mask[y0:y1]
        cols = np.where(sub.sum(axis=0) > (y1 - y0) * 0.05)[0]
        left, right = cols[0], cols[-1] + 1
        pitch = (right - left) / len(names)
        print(" row", y0, y1, "x", left, right, "pitch", round(pitch, 1), names)
        for i, name in enumerate(names):
            x0 = round(left + i * pitch); x1 = round(left + (i + 1) * pitch)
            inset = 5
            crop = im.crop((x0 + inset, y0 + 2, x1 - inset, y1 - 2))
            w = 300
            crop = crop.resize((w, round(crop.height * w / crop.width)), Image.LANCZOS)
            crop.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=82)
            print("  ", name, crop.size, os.path.getsize(os.path.join(OUT, name + ".webp")))

slice_sheet(os.path.join(ART, "media-generation-game-asset-sheet-of-tarot-styl-0-4c0907d9-bfaa-451c-bb2e-1b81ba595648.webp"),
            [["sun", "mars", "moon", "equals", "comet", "tower", "coin", "bat"],
             ["galaxy", "cracked", "cubes"]])
slice_sheet(os.path.join(ART, "media-generation-game-asset-sheet-of-tarot-styl-0-ef06f95d-d2f8-4b6b-9d8d-a846a7466571.webp"),
            [["venus", "jupiter", "hourglass", "eclipse"],
             ["scales", "cardback"]])

key = Image.open(os.path.join(ART, "media-generation-video-game-key-art-16-9-wide-f-0-0a0401fe-f90e-4f3d-8cc8-abcd44a46488.webp")).convert("RGB")
key.resize((1280, round(key.height * 1280 / key.width)), Image.LANCZOS).save(
    os.path.join(OUT, "bg.webp"), "WEBP", quality=72)
key.resize((1600, round(key.height * 1600 / key.width)), Image.LANCZOS).save(
    os.path.join(ART, "cover.webp"), "WEBP", quality=85)
print("bg", os.path.getsize(os.path.join(OUT, "bg.webp")))

names = ["sun","mars","moon","equals","comet","tower","coin","bat","venus","jupiter",
         "hourglass","eclipse","galaxy","cracked","cubes","scales","cardback"]
cols, cw, ch = 6, 200, 330
sheet = Image.new("RGB", (cols * cw, 3 * ch), (20, 16, 40))
for i, n in enumerate(names):
    c = Image.open(os.path.join(OUT, n + ".webp"))
    c.thumbnail((cw - 8, ch - 8))
    sheet.paste(c, ((i % cols) * cw + 4, (i // cols) * ch + 4))
sheet.save("/tmp/contact.png")
print("contact sheet done")
