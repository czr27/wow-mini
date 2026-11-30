#!/usr/bin/env python3
"""
Batch-pixelize raster icons in ART/resources/ in-place (keeping .jpg format, no .png files).
Pipeline:
  1. Slight contrast & saturation boost (prevents muddy colors on downsample)
  2. Downsample to coarse pixel grid (default 20x20) with BOX filter
  3. Median-Cut palette quantization (default 24 colors, no dithering)
  4. Nearest-neighbor upscale back to 56x56 (or original size)
  5. Save as high-quality JPEG (quality=95, subsampling=0) + rebuild manifest.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import time
from pathlib import Path
from PIL import Image, ImageEnhance


def pixelize_image(
    img: Image.Image,
    grid_size: int = 20,
    colors: int = 24,
    contrast: float = 1.12,
    saturation: float = 1.15,
) -> Image.Image:
    rgb = img.convert("RGB")
    orig_size = rgb.size

    small = rgb.resize((grid_size, grid_size), Image.Resampling.BOX)
    if contrast != 1.0:
        small = ImageEnhance.Contrast(small).enhance(contrast)
    if saturation != 1.0:
        small = ImageEnhance.Color(small).enhance(saturation)

    if colors > 0:
        quantized = small.quantize(
            colors=colors,
            method=Image.Quantize.MEDIANCUT,
            dither=Image.Dither.NONE,
        ).convert("RGB")
    else:
        quantized = small

    return quantized.resize(orig_size, Image.Resampling.NEAREST)


def rebuild_manifest(resources_dir: Path) -> int:
    files = sorted(
        f.name
        for f in resources_dir.iterdir()
        if f.is_file() and not f.name.startswith(".") and f.name != "manifest.json"
    )
    hashes: dict[str, str] = {}
    for fname in files:
        data = (resources_dir / fname).read_bytes()
        hashes[fname] = hashlib.sha256(data).hexdigest()[:12]

    manifest = {
        "files": files,
        "hashes": hashes,
        "updatedAt": int(time.time() * 1000),
    }
    (resources_dir / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return len(files)


def main() -> None:
    parser = argparse.ArgumentParser(description="Pixelize ART/resources/*.jpg in-place.")
    parser.add_argument("--grid", type=int, default=20, help="Coarse pixel grid size (default: 20)")
    parser.add_argument("--colors", type=int, default=24, help="Median-Cut color count (default: 24)")
    parser.add_argument("--contrast", type=float, default=1.12, help="Contrast factor (default: 1.12)")
    parser.add_argument("--saturation", type=float, default=1.15, help="Saturation factor (default: 1.15)")
    parser.add_argument("--dir", type=str, default="ART/resources", help="Target resources directory")
    args = parser.parse_args()

    resources_dir = Path(args.dir).resolve()
    if not resources_dir.is_dir():
        raise SystemExit(f"Directory not found: {resources_dir}")

    removed_pngs = 0
    for png_file in resources_dir.glob("*.png"):
        png_file.unlink()
        removed_pngs += 1

    converted = 0
    for jpg_path in sorted(resources_dir.glob("*.jpg")):
        with Image.open(jpg_path) as img:
            out = pixelize_image(
                img,
                grid_size=args.grid,
                colors=args.colors,
                contrast=args.contrast,
                saturation=args.saturation,
            )
        out.save(jpg_path, format="JPEG", quality=95, subsampling=0)
        converted += 1

    total_manifest = rebuild_manifest(resources_dir)
    print(
        f"Done: pixelized {converted} .jpg icons (grid={args.grid}x{args.grid}, "
        f"colors={args.colors}), removed {removed_pngs} .png files, "
        f"manifest.json updated ({total_manifest} entries)."
    )


if __name__ == "__main__":
    main()
