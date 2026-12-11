"""Convert 工作簿2.csv -> data.js for the static game.

Columns: 课文 (lesson number), 字 (character), 词 (phrase).
Re-run this any time the CSV changes.
"""
import csv
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")

CSV_PATH = "工作簿2.csv"
OUT_PATH = "data.js"

rows = []
with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
    for r in csv.DictReader(f):
        t = (r["课文"] or "").strip()
        c = (r["字"] or "").strip()
        p = (r["词"] or "").strip()
        if not (t and c and p):
            continue
        rows.append({"t": int(t), "c": c, "p": p})

# sanity check: the character should appear in its phrase
for r in rows:
    if r["c"] not in r["p"]:
        print(f"WARN: char {r['c']!r} not in phrase {r['p']!r} (lesson {r['t']})")

with open(OUT_PATH, "w", encoding="utf-8") as f:
    f.write("const DATA = " + json.dumps(rows, ensure_ascii=False, indent=0) + ";\n")

lessons = sorted({r["t"] for r in rows})
print(f"{len(rows)} rows -> {OUT_PATH} (lessons: {lessons})")
