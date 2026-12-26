# What this script does:
# Prepares one judging round. For each poster (1 to 20) it makes a folder with:
#   poster.jpeg    - the picture
#   A.txt to E.txt - the text from each OCR, with shuffled hidden letters
# It also saves a secret list (mapping.json) of which letter is which OCR.
#
# How to run (from the visa-platform folder):
#   python ocr/judging/prepare.py 2
# The number is the round. Each round uses a different shuffle.

import os
import sys
import json
import random
import shutil

# Which round are we preparing? We read it from the command line.
round_number = int(sys.argv[1])

# The five OCRs. These are the folder names inside "ocr".
engines = ["tesseract", "easyocr", "paddleocr", "doctr", "surya"]

# Optional second word: "grouped" swaps plain PaddleOCR for the grouped version.
#   python ocr/judging/prepare.py 4 grouped
if len(sys.argv) > 2 and sys.argv[2] == "grouped":
    engines = ["tesseract", "easyocr", "paddleocr_grouped", "doctr", "surya"]

# The hidden letters we hand out.
letters = ["A", "B", "C", "D", "E"]

images_folder = "data/job openings"
round_folder = "ocr/judging/round" + str(round_number)

# Round 1 used seed 42. Other rounds use their own seed, so the shuffle differs.
if round_number == 1:
    random.seed(42)
else:
    random.seed(1000 + round_number)

mapping = {}

for number in range(1, 21):

    poster_folder = round_folder + "/input/" + str(number)
    os.makedirs(poster_folder, exist_ok=True)

    shutil.copy(images_folder + "/" + str(number) + ".jpeg", poster_folder + "/poster.jpeg")

    # Shuffle the OCR names, so the letters are different for each poster.
    shuffled = engines[:]
    random.shuffle(shuffled)

    mapping[str(number)] = {}

    for i in range(5):
        letter = letters[i]
        engine = shuffled[i]

        source = "ocr/" + engine + "/output/" + str(number) + ".txt"

        if os.path.exists(source):
            shutil.copy(source, poster_folder + "/" + letter + ".txt")
        else:
            print("MISSING:", source)
            open(poster_folder + "/" + letter + ".txt", "w").close()

        mapping[str(number)][letter] = engine

# Make the folder where the judges will save their scores.
os.makedirs(round_folder + "/results", exist_ok=True)

# Save the secret list. The judges must never see this file.
with open(round_folder + "/mapping.json", "w") as file:
    json.dump(mapping, file, indent=2)

print("Round", round_number, "ready in", round_folder)
