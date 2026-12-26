# What this script does:
# Reads the judge results for one or more rounds, finds out which OCR each
# letter was, adds up the scores for each OCR, and prints one table per round.
# It also prints an average table across all the rounds you give it.
#
# How to run (from the visa-platform folder):
#   python ocr/judging/combine.py 1 2 3

import sys
import json
import csv


def build_rows(round_number):
    """Return one row of totals per OCR for a single round."""
    round_folder = "ocr/judging/round" + str(round_number)
    mapping = json.load(open(round_folder + "/mapping.json"))
    totals = {}

    for number in range(1, 21):
        result = json.load(open(round_folder + "/results/" + str(number) + ".json"))
        poster_words = result["poster_word_count"]

        for letter, scores in result["scores"].items():
            engine = mapping[str(number)][letter]

            if engine not in totals:
                totals[engine] = {"posters": 0, "poster_words": 0, "missed": 0,
                                  "wrong": 0, "order": 0, "grouping": 0}

            t = totals[engine]
            t["posters"] = t["posters"] + 1
            t["poster_words"] = t["poster_words"] + poster_words
            t["missed"] = t["missed"] + len(scores["missed_words"])
            t["wrong"] = t["wrong"] + len(scores["wrong_words"])
            t["order"] = t["order"] + scores["order_score"]
            t["grouping"] = t["grouping"] + scores["grouping_score"]

    rows = []
    for engine, t in totals.items():
        rows.append({
            "ocr": engine,
            "order": round(t["order"] / t["posters"], 2),
            "grouping": round(t["grouping"] / t["posters"], 2),
            "missed": t["missed"],
            "missed_pct": round(100 * t["missed"] / t["poster_words"], 1),
            "wrong": t["wrong"],
            "wrong_pct": round(100 * t["wrong"] / t["poster_words"], 1),
        })
    rows.sort(key=lambda r: r["missed_pct"])
    return rows


def print_table(title, rows):
    print("")
    print(title)
    print("OCR".ljust(12), "order".rjust(7), "group".rjust(7), "missed".rjust(8),
          "miss%".rjust(7), "wrong".rjust(7), "wrong%".rjust(7))
    for r in rows:
        print(r["ocr"].ljust(12), str(r["order"]).rjust(7), str(r["grouping"]).rjust(7),
              str(r["missed"]).rjust(8), str(r["missed_pct"]).rjust(7),
              str(r["wrong"]).rjust(7), str(r["wrong_pct"]).rjust(7))


# Which rounds to combine? We read them from the command line.
rounds = [int(x) for x in sys.argv[1:]]

all_rows = {}
for r in rounds:
    rows = build_rows(r)
    all_rows[r] = rows
    print_table("Round " + str(r), rows)

# Average across rounds (only if more than one round was given).
if len(rounds) > 1:
    average_rows = []
    for engine in [row["ocr"] for row in all_rows[rounds[0]]]:
        picked = []
        for r in rounds:
            for row in all_rows[r]:
                if row["ocr"] == engine:
                    picked.append(row)
        n = len(picked)
        average_rows.append({
            "ocr": engine,
            "order": round(sum(p["order"] for p in picked) / n, 2),
            "grouping": round(sum(p["grouping"] for p in picked) / n, 2),
            "missed": round(sum(p["missed"] for p in picked) / n, 1),
            "missed_pct": round(sum(p["missed_pct"] for p in picked) / n, 1),
            "wrong": round(sum(p["wrong"] for p in picked) / n, 1),
            "wrong_pct": round(sum(p["wrong_pct"] for p in picked) / n, 1),
        })
    average_rows.sort(key=lambda r: r["missed_pct"])
    print_table("Average of rounds " + ", ".join(str(r) for r in rounds), average_rows)

    with open("ocr/judging/summary_average.csv", "w", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=list(average_rows[0].keys()))
        writer.writeheader()
        writer.writerows(average_rows)

print("")
print("order and group = average score out of 10 (higher is better)")
print("miss% and wrong% = share of all poster words (lower is better)")
