"""Generate project share images from the published directory, without fetching remote artwork."""
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path("dist")
logo = Image.open("assets/avatar.png").convert("RGB").resize((155, 155), Image.Resampling.LANCZOS)
for row in json.loads((ROOT / "directory.json").read_text(encoding="utf-8")):
    owner, name = row["repo"].split("/")
    if not re.fullmatch(r"[A-Za-z0-9-]+/[A-Za-z0-9_.-]+", row["repo"]) or name in (".", ".."):
        raise ValueError("Invalid project name")
    image = Image.new("RGB", (1200, 600), "#101012")
    draw = ImageDraw.Draw(image)
    draw.rectangle((64, 63, 1136, 537), outline="#41252e", width=2)
    draw.line((64, 537, 1136, 537), fill="#ff5368", width=5)
    image.paste(logo, (78, 81))
    draw.text((243, 154), "BloodFolio", font=ImageFont.load_default(42), fill="#f7f5f4", anchor="lm")
    size = 77
    font = ImageFont.load_default(size)
    while draw.textlength(name, font=font) > 930:
        size -= 2
        font = ImageFont.load_default(size)
    draw.text((125, 314), name, font=font, fill="#f7f5f4", anchor="lm")
    draw.text((125, 414), f"{owner} / {row['category']}", font=ImageFont.load_default(29), fill="#c2c1ca")
    draw.text((125, 478), "Discover projects built with Blood", font=ImageFont.load_default(23), fill="#ff8595")
    image.save(ROOT / "projects" / owner.lower() / name.lower() / "social.png", optimize=True)
