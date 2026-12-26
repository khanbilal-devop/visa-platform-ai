# What this script does:
# Reads every job image in the "data/job openings" folder with Tesseract
# and saves the text it finds as one .txt file per image (1.jpeg -> 1.txt).

from pathlib import Path  # Pathlib lets us work with folders and files easily

import pytesseract  # Python helper that calls the Tesseract program
from PIL import Image  # Pillow: opens the image so Tesseract can read it

# HERE = the folder this script lives in (ocr/tesseract).
# __file__ is this script's own path. resolve() makes it a full path.
HERE = Path(__file__).resolve().parent

# IMAGES = the folder with the job pictures.
# HERE.parents[1] goes up two folders: ocr/tesseract -> ocr -> visa-platform.
# Then we step into data/job openings.
IMAGES = HERE.parents[1] / "data" / "job openings"

# OUT = the folder where we save the text files (ocr/tesseract/output).
OUT = HERE / "output"
# Make the output folder if it is not there. exist_ok=True means
# "don't complain if it already exists".
OUT.mkdir(exist_ok=True)

# Find all .jpeg files in the images folder.
# We sort them by their number so we get 1, 2, 3 ... 10, 11 (not 1, 10, 11, 2).
# p.stem is the file name without ".jpeg", so int(p.stem) turns "10" into 10.
files = sorted(IMAGES.glob("*.jpeg"), key=lambda p: int(p.stem))

# Go through the images one by one.
for f in files:
    # Open the image and let Tesseract read the text in it.
    text = pytesseract.image_to_string(Image.open(f))

    # Save that text in a file with the same number, e.g. 3.jpeg -> 3.txt.
    (OUT / f"{f.stem}.txt").write_text(text, encoding="utf-8")

    # Show progress on the screen: the image name and how many words were found.
    print(f"done {f.name}: {len(text.split())} words")

# At the end, show a short summary.
print(f"\n{len(files)} images read. Text saved in {OUT}")
