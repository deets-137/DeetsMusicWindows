"""Compare visible paintInfo regions in colors-playback and colors-covers.

Pass two comma-separated lists of shot directories, before then after.
The last completed capture wins. Requires Pillow. No files are changed.
"""
import json
import sys
from collections import Counter
from pathlib import Path

from PIL import Image, ImageChops


def captures(paths):
    return {
        f.name.removesuffix(".meta.json"): f.parent
        for path in paths.split(",")
        for kind in ("playback", "covers")
        for f in Path(path).glob(f"colors-{kind}.*.meta.json")
    }


def regions(directory, name):
    log = (directory / (name + ".console.txt")).read_text(encoding="utf-8")
    groups = []
    for line in log.splitlines():
        if "paintInfo" in line and " → " in line and "probe " in line:
            values = json.loads(line.split(" → ", 1)[1])
            groups.append(values if isinstance(values[0], list) else [values])
    labels = ("chevron", "line", "curves", "quick", "apple")
    if name.startswith("colors-covers."):
        labels = ("rows", "missing", "transparent")
        groups = [groups[0] + groups[1], *groups[2:]]
    for label, rows in zip(labels, groups, strict=True):
        with Image.open(directory / f"{name}.{label}.png") as image:
            scale = image.width / 1100
            for selector, x, y, w, h, *paint in rows:
                if w <= 0 or h <= 0:
                    continue
                box = tuple(round(v * scale) for v in (x, y, x + w, y + h))
                yield (label, selector), (paint, image.crop(box).convert("RGB"))


def main(before, after):
    if len(before) != 84 or before.keys() != after.keys():
        raise ValueError("Expected both shots on all 42 looks on each side")
    counts = Counter()
    for name, path in sorted(before.items()):
        old = dict(regions(path, name))
        new = dict(regions(after[name], name))
        if not old or old.keys() != new.keys():
            raise ValueError(f"Visible controls differ in {name}")
        for key, (ink, image) in old.items():
            other, current = new[key]
            counts["compared"] += 1
            if ink != other or image.size != current.size:
                counts["paint or size"] += 1
                print(name, *key, image.size, current.size, ink, other)
                continue
            delta = ImageChops.difference(image, current)
            if delta.getbbox() is None:
                counts["identical"] += 1
            else:
                counts["review"] += 1
                print(name, *key, "max", max(hi for _, hi in delta.getextrema()))
    print(dict(counts))
    return int(bool(counts["paint or size"]))


if __name__ == "__main__":
    sys.exit(main(*(captures(arg) for arg in sys.argv[1:])))
