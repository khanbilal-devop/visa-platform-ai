# What this script does:
# Takes the text pieces + positions that PaddleOCR found (output_boxes/N.json)
# and puts them back together in a sensible reading order:
#   1. Pieces on the same row are joined into one LINE.
#   2. Lines that sit close together are joined into one BLOCK.
#   3. Blocks are put in order, top to bottom. A blank line separates blocks.
# The result is saved as plain text in ocr/paddleocr_grouped/output/N.txt
#
# How to run (from the visa-platform folder, any venv):
#   python ocr/paddleocr/group_boxes.py

import os
import json

boxes_folder = "ocr/paddleocr/output_boxes"
output_folder = "ocr/paddleocr_grouped/output"
os.makedirs(output_folder, exist_ok=True)

# How strict to be. All gaps are measured in "text heights", so the same
# numbers work for small and big pictures.
SAME_ROW_MIN_OVERLAP = 0.5    # boxes must overlap at least this much in height to be on one row
SAME_ROW_MAX_GAP = 1.5        # max sideways gap between two boxes on one row
SAME_BLOCK_MAX_GAP = 0.8      # max vertical gap between two lines of one block


def height(piece):
    """How tall a piece of text is."""
    return piece["bottom"] - piece["top"]


def find_root(parents, i):
    """Helper for grouping: follow the links until we find the group's leader."""
    while parents[i] != i:
        parents[i] = parents[parents[i]]
        i = parents[i]
    return i


def join_groups(parents, a, b):
    """Helper for grouping: put a and b in the same group."""
    root_a = find_root(parents, a)
    root_b = find_root(parents, b)
    if root_a != root_b:
        parents[root_b] = root_a


def collect_groups(parents):
    """Turn the leader links into a list of groups (each a list of indexes)."""
    groups = {}
    for i in range(len(parents)):
        root = find_root(parents, i)
        if root not in groups:
            groups[root] = []
        groups[root].append(i)
    return list(groups.values())


def same_row(a, b):
    """Are two pieces of text on the same row, and close enough sideways?"""
    smaller = min(height(a), height(b))
    if smaller <= 0:
        return False
    up_down_overlap = min(a["bottom"], b["bottom"]) - max(a["top"], b["top"])
    sideways_gap = max(a["left"], b["left"]) - min(a["right"], b["right"])
    return up_down_overlap > SAME_ROW_MIN_OVERLAP * smaller and sideways_gap < SAME_ROW_MAX_GAP * smaller


def make_lines(pieces):
    """Step 1: join pieces on the same row into lines."""
    parents = list(range(len(pieces)))
    for i in range(len(pieces)):
        for j in range(i + 1, len(pieces)):
            if same_row(pieces[i], pieces[j]):
                join_groups(parents, i, j)

    lines = []
    for group in collect_groups(parents):
        members = [pieces[i] for i in group]
        members.sort(key=lambda p: p["left"])       # left to right
        lines.append({
            "text": " ".join(p["text"] for p in members),
            "left": min(p["left"] for p in members),
            "right": max(p["right"] for p in members),
            "top": min(p["top"] for p in members),
            "bottom": max(p["bottom"] for p in members),
            "height": min(height(p) for p in members),
        })
    return lines


def close_lines(a, b):
    """Are two lines close together, one above the other?"""
    smaller = min(a["height"], b["height"])
    up_down_gap = max(a["top"], b["top"]) - min(a["bottom"], b["bottom"])
    sideways_overlap = min(a["right"], b["right"]) - max(a["left"], b["left"])
    return sideways_overlap > 0 and up_down_gap < SAME_BLOCK_MAX_GAP * smaller


def make_blocks(lines):
    """Step 2: join lines that sit close together into blocks."""
    parents = list(range(len(lines)))
    for i in range(len(lines)):
        for j in range(i + 1, len(lines)):
            if close_lines(lines[i], lines[j]):
                join_groups(parents, i, j)

    blocks = []
    for group in collect_groups(parents):
        members = [lines[i] for i in group]
        members.sort(key=lambda l: l["top"])        # top to bottom
        blocks.append({
            "text": "\n".join(l["text"] for l in members),
            "top": min(l["top"] for l in members),
            "left": min(l["left"] for l in members),
        })
    return blocks


for number in range(1, 21):
    pieces = json.load(open(boxes_folder + "/" + str(number) + ".json", encoding="utf-8"))

    lines = make_lines(pieces)
    blocks = make_blocks(lines)

    # Step 3: order the blocks, top to bottom (left first if they start at the same height).
    blocks.sort(key=lambda b: (b["top"], b["left"]))

    text = "\n\n".join(b["text"] for b in blocks)

    with open(output_folder + "/" + str(number) + ".txt", "w", encoding="utf-8") as file:
        file.write(text)

    print("done", number, "- pieces:", len(pieces), "lines:", len(lines), "blocks:", len(blocks))

print("All done. Text files are in", output_folder)
