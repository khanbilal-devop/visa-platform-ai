# What this script does:
# Reads job images 1.jpeg to 20.jpeg with docTR
# and saves the text of each one in a file (1.txt to 20.txt).

import os
from doctr.io import DocumentFile
from doctr.models import ocr_predictor

# Where the pictures are, and where we save the text.
# Run this script from the visa-platform folder.
images_folder = "data/job openings"
output_folder = "ocr/doctr/output"

# Make the output folder if it is not there yet.
os.makedirs(output_folder, exist_ok=True)

# Load docTR's reading models.
# The first run downloads them, so it takes longer.
model = ocr_predictor(pretrained=True)

# Run once for each image, from 1 to 20.
for number in range(1, 21):

    # Build the image path, for example: data/job openings/3.jpeg
    image_path = images_folder + "/" + str(number) + ".jpeg"

    # Open the image in the form docTR expects.
    document = DocumentFile.from_images(image_path)

    # Ask docTR to read it.
    result = model(document)

    # render() turns the result into plain text, one line per row.
    text = result.render()

    # Save it, for example: ocr/doctr/output/3.txt
    text_path = output_folder + "/" + str(number) + ".txt"
    with open(text_path, "w", encoding="utf-8") as file:
        file.write(text)

    # Show progress on the screen.
    print("done", number, "- words found:", len(text.split()))

print("All done. Text files are in", output_folder)
