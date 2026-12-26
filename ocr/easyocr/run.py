# What this script does:
# Reads every job image in the "data/job openings" folder with EasyOCR
# and saves the text as one .txt file per image (1.jpeg -> 1.txt).

from pathlib import Path

import easyocr

# The folder this script lives in (ocr/easyocr).
HERE = Path(__file__).resolve().parent

# The folder with the job pictures (two levels up, then data/job openings).
IMAGES = HERE.parents[1] / "data" / "job openings"

# The folder where we save the text files.
OUT = HERE / "output"
OUT.mkdir(exist_ok=True)

# Load EasyOCR once. ["en"] means English.
# gpu=False means "use the normal processor" (your Mac has no suitable GPU for it).
# The first run downloads the reading models, so it needs internet and takes longer.
reader = easyocr.Reader(["en"], gpu=False)

# All .jpeg files, sorted by number (1, 2, 3 ... 10, 11).
files = sorted(IMAGES.glob("*.jpeg"), key=lambda p: int(p.stem))

for f in files:
    # detail=0 means "give me only the text, not the box positions".
    # We get a list of text pieces, one for each line it found.
    lines = reader.readtext(str(f), detail=0)
    text = "\n".join(lines)

    # Save the text as 3.txt for 3.jpeg, and so on.
    (OUT / f"{f.stem}.txt").write_text(text, encoding="utf-8")

    # Show progress: image name and word count.
    print(f"done {f.name}: {len(text.split())} words")

print(f"\n{len(files)} images read. Text saved in {OUT}")
