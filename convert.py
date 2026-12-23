"""Convert word_lists CSVs -> data.js for the static game.

- 第四册.csv:  课文,字,词,英文   (lesson, character, phrase, english)
- HSK3.csv:    课文,英文,词     (lesson, english, phrase)

Re-run this any time the CSVs change:  python convert.py
"""
import csv
import json
import sys

sys.stdout.reconfigure(encoding="utf-8")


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


bk4 = read("第四册")
hsk3 = read("HSK3")

# sanity checks for the character mode
for r in bk4:
    if r["c"] and r["p"] and r["c"] not in r["p"]:
        print(f"WARN: char {r['c']!r} not in phrase {r['p']!r} (lesson {r['t']})")
missing = [r for r in bk4 + hsk3 if not r["p"] or not r["e"]]
for r in missing:
    print(f"WARN: missing phrase/english in row {r}")

with open("data.js", "w", encoding="utf-8") as f:
    f.write("const BK4 = " + json.dumps(bk4, ensure_ascii=False, indent=0) + ";\n")
    f.write("const HSK3 = " + json.dumps(hsk3, ensure_ascii=False, indent=0) + ";\n")

print(f"BK4: {len(bk4)} rows | HSK3: {len(hsk3)} rows -> data.js")
