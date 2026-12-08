"""Sprite sheet of every enchanted book retexture in the pack, one per enchantment.

Reads the CIT files that CIT Resewn actually uses (the `optifine/cit` root) from
Enchantment Enhancements and from CBResources, keeps the level-I (or level-less)
texture of each installed enchantment, and writes chunkbound_info/enchanted_book_sheet.png.
The pack's own books are drawn exactly like the others, to judge whether they fit in.

Run from the instance folder:  python -I chunkbound_info/book_sheet.py
"""
import glob
import io
import os
import re
import sys
import zipfile

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EE = os.path.join(ROOT, "resourcepacks", "Enchantment Enhancements v3.0.zip")
CBR = os.path.join(ROOT, "config", "paxi", "resourcepacks", "CBResources")
OUT = os.path.join(ROOT, "chunkbound_info", "enchanted_book_sheet.png")
VANILLA = ("protection fire_protection feather_falling blast_protection projectile_protection respiration "
           "aqua_affinity thorns depth_strider frost_walker binding_curse soul_speed swift_sneak sharpness smite "
           "bane_of_arthropods knockback fire_aspect looting sweeping_edge efficiency silk_touch unbreaking fortune "
           "power punch flame infinity luck_of_the_sea lure loyalty impaling riptide channeling multishot "
           "quick_charge piercing mending vanishing_curse density breach wind_burst").split()


def installed():
    """Enchantment ids defined by the vanilla list plus every mod jar (nested jars included)."""
    ids = {"minecraft:" + v for v in VANILLA}

    def scan(z):
        for n in z.namelist():
            m = re.match(r"data/([^/]+)/enchantment/(.+)\.json$", n)
            if m:
                ids.add(m.group(1) + ":" + m.group(2))
            elif n.startswith("META-INF") and n.endswith(".jar"):
                try:
                    scan(zipfile.ZipFile(io.BytesIO(z.read(n))))
                except zipfile.BadZipFile:
                    pass

    for j in glob.glob(os.path.join(ROOT, "mods", "*.jar")):
        scan(zipfile.ZipFile(j))
    return ids


def entries(files, own):
    """(id, level rank, texture bytes, own) for each CIT properties file."""
    for name, read in files:
        text = read(name).decode("utf-8", "replace")
        if not re.search(r"^\s*items\s*=.*enchanted_book", text, re.M):
            continue
        ids = re.search(r"^\s*enchantment(?:s|IDs)\s*=\s*(.+)$", text, re.M)
        tex = re.search(r"^\s*texture\s*=\s*(.+)$", text, re.M)
        if not ids or not tex:
            continue
        lv = re.search(r"^\s*enchantmentLevels\s*=\s*(\S+)", text, re.M)
        rank = 0 if not lv else (1 if lv.group(1).split("-")[0] == "1" else 2)
        path = tex.group(1).strip()
        if not path.endswith(".png"):
            path += ".png"
        if not path.startswith("assets/"):
            path = name.rsplit("/", 1)[0] + "/" + path
        try:
            data = read(path)
        except (KeyError, FileNotFoundError):
            continue
        for i in ids.group(1).split():
            if i.isdigit():
                continue
            yield (i if ":" in i else "minecraft:" + i), rank, data, own


def main():
    have = installed()
    z = zipfile.ZipFile(EE)
    ee = [n for n in z.namelist() if n.endswith(".properties") and "/optifine/cit/" in n]
    own = [os.path.relpath(p, CBR).replace(os.sep, "/")
           for p in glob.glob(os.path.join(CBR, "assets", "*", "optifine", "cit", "**", "*.properties"), recursive=True)]

    def read_own(p):
        with open(os.path.join(CBR, p), "rb") as f:
            return f.read()

    best = {}
    for e in list(entries([(n, z.read) for n in ee], False)) + list(entries([(n, read_own) for n in own], True)):
        i, rank, data, mine = e
        if i not in have:
            continue
        key = (not mine, rank)  # CBResources wins, then the level-I texture
        if i not in best or key < best[i][0]:
            best[i] = (key, data, mine)

    order = sorted(best, key=lambda i: (i.split(":")[0] != "minecraft", i.split(":")[0], i.split(":")[1]))
    SC, CW, CH, PER = 4, 96, 16 * 4 + 22, 12
    rows = (len(order) + PER - 1) // PER
    sheet = Image.new("RGBA", (PER * CW, rows * CH + 4), (40, 40, 46, 255))
    d = ImageDraw.Draw(sheet)
    for k, i in enumerate(order):
        _, data, mine = best[i]
        im = Image.open(io.BytesIO(data)).convert("RGBA").crop((0, 0, 16, 16)).resize((16 * SC, 16 * SC), Image.NEAREST)
        x, y = (k % PER) * CW, (k // PER) * CH + 2
        px = x + (CW - 16 * SC) // 2
        sheet.paste(im, (px, y + 1), im)
        label = i.split(":")[1].replace("_", " ")
        while d.textlength(label) > CW - 4:
            label = label[:-1]
        d.text((x + (CW - d.textlength(label)) / 2, y + 16 * SC + 4), label, fill=(215, 215, 220, 255))
    sheet.save(OUT)
    print(f"{len(order)} books ({sum(best[i][2] for i in order)} from CBResources) -> {OUT}")


if __name__ == "__main__":
    sys.exit(main())
