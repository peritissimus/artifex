# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.69.1", "brotli==1.2.0"]
# ///
"""Rebuild the checked-in Allo webfonts with `uv run scripts/subset-fonts.py`."""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
ALLO = ROOT / "node_modules/allo-font"
OUT = ROOT / "src/assets/fonts"
# Latin-1, transliteration, punctuation, currency, arrows and UI symbols.
CHARS = {
    *range(0x20, 0x100),
    *range(0x2000, 0x2070),
    *range(0x2190, 0x2200),
    *map(ord, "ĀāĪīŪūŚśṚṛḌḍḤḥṄṅṆṇṂṃṢṣṬṭḶḷŒœŠšŸŽžƒʼˆ˚˜ˢ€₹™−"),
}


def build(source, output, variable=False):
    font = TTFont(ALLO / "fonts/webfonts" / source, recalcTimestamp=False)
    options = subset.Options()
    options.layout_features += ["tnum", "zero"]
    options.name_IDs += [13, 14]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=CHARS)
    subsetter.subset(font)
    if variable:
        # Keep optical sizing, along with every weight used on the site.
        instantiateVariableFont(font, {"wght": (400, 700)}, inplace=True)

    font["name"].setName((ALLO / "OFL.txt").read_text(), 13, 3, 1, 0x409)
    OUT.mkdir(parents=True, exist_ok=True)
    font.save(OUT / output)


if __name__ == "__main__":
    build("AlloVariableFriendly.woff2", "allo-text.woff2", variable=True)
    build("Allo-Oblique.woff2", "allo-italic.woff2")
