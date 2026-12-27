"""Convert word_lists CSVs -> data.js for the static game.

- 第四册.csv: 课文,字,词,英文  (lesson, character, phrase, english)
- HSK*.csv:   课文,英文,词    (lesson, english, phrase)

Re-run this any time the CSVs change:  python convert.py
"""
import csv
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")

# (csv name, js variable)
FILES = [
    ("第四册", "BK4"),
    ("HSK3", "HSK3"),
    ("HSK2", "HSK2"),
    ("HSK1", "HSK1"),
]


def read(name):
    rows = []
    with open(f"word_lists/{name}.csv", encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            t = (r.get("课文") or "").strip()
            if not t:
                continue
            c = (r.get("字") or "").strip() or None
            p = (r.get("词") or "").strip() or None
            e = (r.get("英文") or "").strip() or None
            rows.append({"t": int(t), "c": c, "p": p, "e": e})
    return rows


sets = {var: read(name) for name, var in FILES}

# sanity checks for the character mode
for r in sets["BK4"]:
    if r["c"] and r["p"] and r["c"] not in r["p"]:
        print(f"WARN: char {r['c']!r} not in phrase {r['p']!r} (lesson {r['t']})")
missing = [r for rows in sets.values() for r in rows if not r["p"] or not r["e"]]
for r in missing:
    print(f"WARN: missing phrase/english in row {r}")

with open("data.js", "w", encoding="utf-8") as f:
    for var in [v for _, v in FILES]:
        f.write(f"const {var} = " + json.dumps(sets[var], ensure_ascii=False, indent=0) + ";\n")

for name, var in FILES:
    print(f"{var} ({name}): {len(sets[var])} rows")
print("-> data.js")
