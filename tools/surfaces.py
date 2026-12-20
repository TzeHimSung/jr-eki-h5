"""Bake local mipmapped PBR resources; run after npm ci. Poly Haven CC0."""

from pathlib import Path
import sys
import subprocess
import requests
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor

folder = Path("public/shared/surfaces")
folder.mkdir(parents=True, exist_ok=True)
work = Path(".cache/material")
work.mkdir(exist_ok=True, parents=True)
bin_dir = Path("node_modules/@gpu-tex-enc/basis/bin")
encoder = bin_dir / (
    "win32-x64/basisu.exe" if sys.platform == "win32" else "linux-x64/basisu"
)
sources = {
    "stone": "granite_tile",
    "concrete": "grey_plaster",
    "steel": "metal_plate",
    "road": "clean_asphalt",
}


def fetch(pair):
    kind, layer = pair
    asset = sources[kind]
    url = f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{asset}/{asset}_{layer}_2k.jpg"
    jpg = work / f"{kind}-{layer}.jpg"
    if not jpg.exists():
        r = requests.get(
            url, timeout=90, headers={"User-Agent": "jr-eki-h5 Osaka offline textures"}
        )
        r.raise_for_status()
        jpg.write_bytes(r.content)
    src = np.asarray(Image.open(jpg).convert("RGB"), dtype=np.float32)
    if layer == "diff":
        gray = src.mean(axis=2)
        # Neutralize base colour so instance tints survive the shared textures.
        src = np.repeat(
            np.clip(207 + (gray - gray.mean()) * 0.68, 85, 255)[:, :, None], 3, axis=2
        )
    if layer == "arm":
        src[:, :, 0] = 255 - (255 - src[:, :, 0]) * 0.65
        src[:, :, 1] = np.clip(
            209 + (src[:, :, 1] - src[:, :, 1].mean()) * 0.8, 70, 255
        )
        src[:, :, 2] = (
            255 if kind != "steel" else np.clip(235 + src[:, :, 2] * 0.08, 0, 255)
        )
    if kind == "steel":
        # Draw out the grain longitudinally instead of scaling checker plate
        # across an entire cab, rail or column.
        rng = np.random.default_rng(31)
        stripes = rng.normal(0, 1, (2048, 1))
        grain = stripes + 0.36 * rng.normal(0, 1, (2048, 2048))
        if layer == "diff":
            src[:] = (225 + 5.6 * grain)[:, :, None]
        elif layer == "nor_gl":
            src[:, :, 0] = 127
            src[:, :, 1] = 127 + grain * 18
            src[:, :, 2] = 250
        else:
            src[:, :, 0] = 248
            src[:, :, 1] = 195 + grain * 10
            src[:, :, 2] = 248
    png = jpg.with_suffix(".png")
    Image.fromarray(src.astype("uint8")).save(png)
    return png, layer


with ThreadPoolExecutor(4) as pool:
    for png, layer in pool.map(
        fetch, [(k, l) for k in sources for l in ("diff", "nor_gl", "arm")]
    ):
        out = folder / (png.stem + ".ktx2")
        if out.exists() and not png.stem.startswith("steel-"):
            continue
        args = ["-ktx2", "-mipmap", "-q", "202", "-comp_level", "1"]
        if layer != "diff":
            args += ["-linear"]
        if layer == "nor_gl":
            args += ["-uastc", "-uastc_level", "1", "-uastc_rdo_l", "1.5"]
        subprocess.run(
            [str(encoder), "-file", str(png), "-output_file", str(out), *args],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        print(out, out.stat().st_size, flush=True)
