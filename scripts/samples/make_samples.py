"""Generates the labelled SAMPLE photos in public/samples (synthetic painted steel with rust).

    model/.venv/bin/python scripts/samples/make_samples.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parents[2] / "public" / "samples"
FIX = Path(__file__).resolve().parents[2] / "lib" / "vision" / "fixtures"
W, H = 1280, 960


def value_noise(h, w, scale, rng):
    gh, gw = h // scale + 2, w // scale + 2
    grid = rng.random((gh, gw))
    img = Image.fromarray((grid * 255).astype(np.uint8)).resize((w + scale, h + scale), Image.BICUBIC)
    return np.asarray(img, dtype=np.float32)[:h, :w] / 255


def fractal(h, w, rng, octaves=((160, 0.5), (60, 0.3), (20, 0.15), (6, 0.05))):
    return sum(value_noise(h, w, s, rng) * a for s, a in octaves)


def make(name, seed, rust_level, paint=(122, 136, 148)):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Painted steel: base colour, low-frequency mottling, faint brushed streaks, lighting falloff.
    base = np.array(paint, np.float32)[None, None, :]
    mottle = (fractal(H, W, rng) - 0.5) * 26
    streak = (value_noise(H, W, 4, rng) - 0.5)[:, :1].repeat(W, axis=1) * 6
    light = 1.06 - 0.22 * (((xx - W * 0.35) / W) ** 2 + ((yy - H * 0.3) / H) ** 2)
    img = (base + mottle[..., None] + streak[..., None]) * light[..., None]

    # Rust: a fractal field thresholded around a few centres; rust_level sets coverage.
    field = fractal(H, W, rng)
    grain = value_noise(H, W, 3, rng)
    centres = [(0.46, 0.42, 0.22), (0.68, 0.6, 0.14), (0.28, 0.66, 0.1)]
    focus = np.zeros((H, W), np.float32)
    for cx, cy, r in centres:
        d = np.sqrt(((xx / W) - cx) ** 2 + ((yy / H) - cy) ** 2 * 1.3)
        focus = np.maximum(focus, np.clip(1 - d / (r * rust_level), 0, 1))
    raw = field * 0.9 + focus * 1.1 + (grain - 0.5) * 0.12
    rust = np.clip((raw - 1.02) * 9, 0, 1)  # crisp, irregular edge
    core = np.clip((raw - 1.2) * 4, 0, 1)
    # Lifted paint: a thin pale halo just outside the rust.
    halo = np.clip((raw - 0.95) * 9, 0, 1) * (1 - rust)
    # Run-off: rust carried straight down, streaky across x, smoothed.
    run = np.zeros_like(rust)
    for i in range(2, 220, 2):
        run[i:] = np.maximum(run[i:], rust[:-i] * (1 - i / 220) ** 1.6)
    cols = value_noise(1, W, 5, rng)[0]
    run *= np.clip((cols - 0.35) * 2.2, 0, 1)[None, :]
    run = np.asarray(Image.fromarray((run * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)), np.float32) / 255
    edge_tone = np.array([168, 88, 42], np.float32)
    mid_tone = np.array([122, 58, 28], np.float32)
    core_tone = np.array([62, 34, 22], np.float32)
    tone = edge_tone * (1 - core[..., None]) + core_tone * core[..., None]
    tone = tone * (0.75 + 0.5 * grain[..., None]) * 0.5 + mid_tone * 0.5 * (1 - core[..., None]) + core_tone * 0.5 * core[..., None]
    stain = np.array([138, 96, 70], np.float32)
    a = rust[..., None]
    s_ = (np.clip(run, 0, 1) * 0.45)[..., None] * (1 - a)
    h_ = (halo * 0.18)[..., None]
    img = img * (1 + h_) * (1 - a - s_) + tone * a + stain * s_
    # Dark pits inside heavy rust.
    pits = (value_noise(H, W, 2, rng) > 0.9) & (core > 0.4)
    img[pits] *= 0.55
    img = np.clip(img + rng.normal(0, 3.5, img.shape), 0, 255).astype(np.uint8)
    photo = Image.fromarray(img).filter(ImageFilter.GaussianBlur(0.6))

    # A steel rule along the bottom edge as the scale reference.
    d = ImageDraw.Draw(photo)
    y0 = H - 92
    d.rectangle([60, y0, W - 60, y0 + 54], fill=(214, 218, 222), outline=(70, 76, 84), width=2)
    mm = (W - 120) / 300
    for i in range(0, 301):
        x = 60 + i * mm
        L = 26 if i % 10 == 0 else (16 if i % 5 == 0 else 9)
        d.line([x, y0, x, y0 + L], fill=(28, 32, 40), width=2 if i % 10 == 0 else 1)
    try:
        f = ImageFont.truetype(str(Path(__file__).resolve().parents[2] / "public/fonts/JetBrainsMono-Bold.ttf"), 15)
    except OSError:
        f = ImageFont.load_default()
    for i in range(0, 301, 50):
        d.text((60 + i * mm + 4, y0 + 30), f"{i // 10}", fill=(28, 32, 40), font=f)
    photo.save(OUT / name, quality=88)
    # Test fixture: the photo at 200 x 150 as raw RGBA, and the true rust percentage.
    small = Image.open(OUT / name).convert("RGBA").resize((400, 300), Image.BILINEAR)
    FIX.mkdir(parents=True, exist_ok=True)
    (FIX / name.replace(".jpg", ".rgba")).write_bytes(small.tobytes())
    truth = float((rust > 0.5).mean() * 100)
    print(name, f"true rust {truth:.2f}%")
    return truth


truths = {
    "sample-light": make("sample-light.jpg", 7, 0.42),
    "sample-moderate": make("sample-moderate.jpg", 11, 1.0),
    "sample-severe": make("sample-severe.jpg", 23, 1.9),
}
(FIX / "truth.json").write_text(__import__("json").dumps({k: round(v, 3) for k, v in truths.items()}, indent=2) + "\n")
