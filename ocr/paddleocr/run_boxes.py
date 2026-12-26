# What this script does:
# Reads job images 1.jpeg to 20.jpeg with PaddleOCR and saves, for each image,
# every piece of text together with WHERE it sits on the picture.
# Output: ocr/paddleocr/output_boxes/1.json ... 20.json

import os
import json
from paddleocr import PaddleOCR

images_folder = "data/job openings"
output_folder = "ocr/paddleocr/output_boxes"
os.makedirs(output_folder, exist_ok=True)

ocr = PaddleOCR(
    use_doc_orientation_classify=False,
    use_doc_unwarping=False,
    use_textline_orientation=False,
)

for number in range(1, 21):
    image_path = images_folder + "/" + str(number) + ".jpeg"
    results = ocr.predict(image_path)

    pieces = []
    for page in results:
        texts = page["rec_texts"]
        boxes = page["rec_boxes"]
        scores = page["rec_scores"]

        # Each text has a box: [left, top, right, bottom] in pixels.
        # The score says how sure PaddleOCR is (0 to 1).
        for i in range(len(texts)):
            box = [int(value) for value in boxes[i]]
            pieces.append({
                "text": texts[i],
                "left": box[0],
                "top": box[1],
                "right": box[2],
                "bottom": box[3],
                "score": round(float(scores[i]), 3),
            })

    with open(output_folder + "/" + str(number) + ".json", "w", encoding="utf-8") as file:
        json.dump(pieces, file, indent=2, ensure_ascii=False)

    print("done", number, "- pieces of text:", len(pieces))

print("All done. Files are in", output_folder)
