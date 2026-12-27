"""Bake the optional close-up texture level. Requires ImageMagick 7, torch,
numpy, spandrel and the CC BY 4.0 2xNomosUni_span_multijpg weights (README).
Run from the repository root. Pass --force to regenerate existing plates.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import spandrel
import torch
import torch.nn.functional as F

WEIGHTS = Path("work/sr/2xNomosUni_span_multijpg.safetensors")
assert hashlib.sha256(WEIGHTS.read_bytes()).hexdigest() == "bee2a9c082f2b8f6e7f5db504b36593c24a1a959511f587114c399ca58b9c92c"
DEVICE = "mps" if torch.backends.mps.is_available() else ("cuda" if torch.cuda.is_available() else "cpu")
DTYPE = torch.float32 if DEVICE == "cpu" else torch.float16
model = spandrel.ModelLoader().load_from_file(str(WEIGHTS)).eval().to(device=DEVICE, dtype=DTYPE)
tile, border = 640, 32


@torch.inference_mode()
def enhance(source, width, height, out):
    raw = subprocess.check_output(["magick", source, "-depth", "8", "rgb:-"])
    img = torch.frombuffer(bytearray(raw), dtype=torch.uint8).reshape(height, width, 3)
    result = torch.empty((height*2, width*2, 3), dtype=torch.uint8)
    for y in range(0, height, tile):
        for x in range(0, width, tile):
            # Discard the overlap so the edges of tiles never form a grid.
            top, left = max(0, y-border), max(0, x-border)
            patch = img[top:y+tile+border, left:x+tile+border]
            p = patch.permute(2, 0, 1)[None].contiguous().to(DEVICE, DTYPE) / 255
            # Average mirrored estimates. Bound local changes against cubic
            # interpolation to limit invented detail on damaged plaster.
            prediction = sum(model(p.flip(axes)).flip(axes).float()
                             for axes in ([], [2], [3], [2, 3])) * .25
            base = F.interpolate(p.float(), scale_factor=2, mode="bicubic", align_corners=False)
            mixed = base + .82 * (prediction - base).clamp(-.16, .16)
            i, j = 2*(y-top), 2*(x-left)
            pixels = mixed[0, :, i:i+tile*2, j:j+tile*2].permute(1, 2, 0)
            result[2*y:2*(y+tile), 2*x:2*(x+tile)] = (pixels.clamp(0, 1)*255).round().byte().cpu()
    subprocess.run(["magick", "-size", f"{width*2}x{height*2}", "-depth", "8", "rgb:-",
                    "-quality", "87", "-define", "webp:method=5", out],
                   input=result.numpy().tobytes(), check=True)


manifest = {}
for room in ("kv9", "kv17", "kv62"):
    for source in sorted(Path("public", room).glob("*.webp")):
        if source.stem in ("thumb", "rock", "cedar", "planks", "floor", "wood", "end", "front", "limestone"):
            continue
        key = f"{room}/{source.stem}"
        out = Path("public/detail", key+".webp")
        out.parent.mkdir(parents=True, exist_ok=True)
        w, h = map(int, subprocess.check_output(["magick", "identify", "-ping", "-format", "%w %h", source]).split())
        if not out.exists() or "--force" in sys.argv:
            enhance(source, w, h, out)
        manifest[key] = [w*2, h*2]
        print(key, w*2, h*2, out.stat().st_size, flush=True)
Path("src/detail.json").write_text(json.dumps(manifest, separators=(",", ":"))+"\n")
