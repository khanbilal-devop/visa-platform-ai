# What this script does:
# Reads job images 1.jpeg to 20.jpeg with PaddleOCR
# and saves the text of each one in a file (1.txt to 20.txt).

import os
from paddleocr import PaddleOCR

# Where the pictures are, and where we save the text.
# Run this script from the visa-platform folder.
images_folder = "data/job openings"
output_folder = "ocr/paddleocr/output"

# Make the output folder if it is not there yet.
os.makedirs(output_folder, exist_ok=True)

# Start PaddleOCR. The three False settings turn off extra steps
# (fixing page tilt and curved text) that we don't need right now.
# The first run downloads the reading models, so it takes longer.
ocr = PaddleOCR(
    use_doc_orientation_classify=False,
    use_doc_unwarping=False,
    use_textline_orientation=False,
)

# Run once for each image, from 1 to 20.
for number in range(1, 21):

    # Build the image path, for example: data/job openings/3.jpeg
    image_path = images_folder + "/" + str(number) + ".jpeg"

    # Ask PaddleOCR to read the image.
    results = ocr.predict(image_path)

    # Collect every line of text it found into one list.
    lines = []
    for page in results:
        for line in page["rec_texts"]:
            lines.append(line)

    # Join the lines into one block of text, one line per row.
    text = "\n".join(lines)

    # Save it, for example: ocr/paddleocr/output/3.txt
    text_path = output_folder + "/" + str(number) + ".txt"
    with open(text_path, "w", encoding="utf-8") as file:
        file.write(text)

    # Show progress on the screen.
    print("done", number, "- words found:", len(text.split()))

print("All done. Text files are in", output_folder)
