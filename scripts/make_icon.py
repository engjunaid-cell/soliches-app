"""CI helper: store logo ko app icon, adaptive icon aur splash mein badalta hai."""
import json
import sys

from PIL import Image

src = Image.open(sys.argv[1]).convert("RGBA")
r, g, b, a = src.getpixel((4, 4))
bg = (r, g, b) if a > 127 else (255, 255, 255)
print("icon background:", bg)


def flat(size, inner):
    canvas = Image.new("RGBA", (size, size), bg + (255,))
    logo = src.copy()
    logo.thumbnail((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(logo, ((size - logo.width) // 2, (size - logo.height) // 2))
    return canvas.convert("RGB")


flat(1024, 1024).save("assets/icon.png")
flat(1024, 620).save("assets/android-icon-foreground.png")
Image.new("RGB", (1024, 1024), bg).save("assets/android-icon-background.png")
flat(600, 600).save("assets/splash-icon.png")

cfg = json.load(open("app.json"))
cfg["expo"]["android"]["adaptiveIcon"].pop("monochromeImage", None)
cfg["expo"]["splash"]["backgroundColor"] = "#%02x%02x%02x" % bg
json.dump(cfg, open("app.json", "w"), indent=2)
