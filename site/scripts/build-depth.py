#!/usr/bin/env python3
"""Depth maps for the site's stills (near = white), used by src/js/depth.js.

Command (run from site/, with the full-size masters and the model kept OUTSIDE the repo):

    pip install onnxruntime numpy pillow
    python3 -I scripts/build-depth.py --masters <dir with <slug>.png> --model <depth-anything-v2-small model.onnx>

Model: Depth Anything V2 small, ONNX export from the onnx-community/depth-anything-v2-small repository on
Hugging Face (onnx/model.onnx, about 99 MB). Never commit the masters or the model.

What it does, per master (5102 x 2942 PNG):
  1. Resizes to the model input (default 1554 x 896; sides must be multiples of 14) and runs the model on CPU.
  2. Normalises the relative inverse depth to 0..1 between the 0.5th and 99.5th percentiles.
  3. Scales to --width (1024) at the master's aspect ratio.
  4. Grows the near side by --dilate px (a max filter), then blurs by --blur px. The displacement boundary then sits
     just outside each silhouette, in the background, so an edge never tears: a thin halo of background travels
     with the figure instead of the figure being smeared.
  5. Writes public/img/depth/<slug>.webp (8-bit greyscale, lossy, small).

--debug <dir> also writes the unsoftened map and a side-by-side check image there (keep it outside the repo).
"""

import argparse
import os
import sys
import time

import numpy as np
from PIL import Image, ImageFilter

SLUGS = ['abyss', 'anathema', 'corvus-01', 'corvus-02', 'lost-soul', 'st-michael', 'st-michael-shrine',
         # the bestiary's goat demon and the gallery (name each master <slug>.png, as build-images.mjs lists them)
         'goat-01', 'goat-02', 'goat-03', 'goat-04', 'goat-08', 'anathema-07', 'anathema-16', 'anathema-17', 'lost-soul-06']
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def parse_size(s):
    w, h = (int(v) for v in s.lower().split('x'))
    if w % 14 or h % 14:
        sys.exit(f'--input sides must be multiples of 14, got {w} x {h}')
    return w, h


def infer(session, img, size):
    x = np.asarray(img.convert('RGB').resize(size, Image.BICUBIC), dtype=np.float32) / 255.0
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[None]
    name = session.get_inputs()[0].name
    out = session.run(None, {name: x})[0]
    return np.squeeze(out).astype(np.float32)


def normalise(d):
    lo, hi = np.percentile(d, [0.5, 99.5])
    return np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)


def soften(gray, dilate, blur):
    if dilate > 0:
        gray = gray.filter(ImageFilter.MaxFilter(dilate * 2 + 1))
    if blur > 0:
        gray = gray.filter(ImageFilter.GaussianBlur(blur))
    return gray


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--masters', required=True, help='folder holding <slug>.png full-size masters')
    ap.add_argument('--model', required=True, help='Depth Anything V2 small model.onnx')
    ap.add_argument('--out', default=os.path.join(here, '..', 'public', 'img', 'depth'))
    ap.add_argument('--input', default='1554x896', type=parse_size, help='model input W x H (multiples of 14)')
    ap.add_argument('--width', default=1024, type=int, help='output width in px')
    ap.add_argument('--dilate', default=3, type=int, help='near-side growth in output px')
    ap.add_argument('--blur', default=2.5, type=float, help='gaussian blur radius in output px')
    ap.add_argument('--quality', default=82, type=int, help='WebP quality')
    ap.add_argument('--only', nargs='*', default=None, help='subset of slugs')
    ap.add_argument('--debug', default=None, help='folder for unsoftened maps and check images')
    a = ap.parse_args()

    import onnxruntime as ort
    opts = ort.SessionOptions()
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
    session = ort.InferenceSession(a.model, opts, providers=['CPUExecutionProvider'])

    os.makedirs(a.out, exist_ok=True)
    if a.debug:
        os.makedirs(a.debug, exist_ok=True)

    for slug in a.only or SLUGS:
        src = os.path.join(a.masters, f'{slug}.png')
        if not os.path.exists(src):
            print(f'skip {slug}: {src} not found')
            continue
        img = Image.open(src)
        img.load()
        t = time.time()
        d = normalise(infer(session, img, a.input))
        took = time.time() - t
        h = round(a.width * img.height / img.width)
        raw = Image.fromarray((d * 255 + 0.5).astype(np.uint8), 'L').resize((a.width, h), Image.LANCZOS)
        soft = soften(raw, a.dilate, a.blur)
        dst = os.path.join(a.out, f'{slug}.webp')
        soft.save(dst, 'WEBP', quality=a.quality, method=6)
        print(f'{slug}: {a.width} x {h}, model {took:.1f}s, {os.path.getsize(dst)} bytes')
        if a.debug:
            raw.save(os.path.join(a.debug, f'{slug}-raw.png'))
            small = img.convert('RGB').resize((a.width, h), Image.LANCZOS)
            sheet = Image.new('RGB', (a.width * 2, h))
            sheet.paste(small, (0, 0))
            sheet.paste(soft.convert('RGB'), (a.width, 0))
            sheet.save(os.path.join(a.debug, f'{slug}-check.jpg'), quality=85)


if __name__ == '__main__':
    main()
