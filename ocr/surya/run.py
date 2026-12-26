# What this script does:
# Reads job images 1.jpeg to 20.jpeg with Surya
# and saves the text of each one in a file (1.txt to 20.txt).

import os
import re
from PIL import Image
from surya.recognition import RecognitionPredictor

images_folder = "data/job openings"
output_folder = "ocr/surya/output"
os.makedirs(output_folder, exist_ok=True)

# Load Surya. The first run downloads a big model, so it takes a while.
predictor = RecognitionPredictor()

for number in range(1, 21):
    image_path = images_folder + "/" + str(number) + ".jpeg"
    image = Image.open(image_path)

    # full_page=True means "read the whole page in one go".
    results = predictor([image], full_page=True)

    # Surya gives back blocks of HTML. We collect them one by one.
    pieces = []
    for block in results[0].blocks:
        # Remove the HTML tags like <p> or <b>, keep only the words.
        clean = re.sub("<[^>]+>", "\n", block.html)
        pieces.append(clean.strip())

    text = "\n".join(pieces)

    text_path = output_folder + "/" + str(number) + ".txt"
    with open(text_path, "w", encoding="utf-8") as file:
        file.write(text)

    print("done", number, "- words found:", len(text.split()))

print("All done. Text files are in", output_folder)
