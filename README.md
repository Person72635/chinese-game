# 汉字游戏 — Chinese Character Game

https://person72635.github.io/chinese-game/

A web game for practicing Chinese vocabulary. Three modes:

- **识字 Characters** — a character is shown, pick the phrase containing it
- **中→英** — a Chinese phrase is shown, pick its English meaning
- **英→中** — an English phrase is shown, pick the matching Chinese phrase

## How to play

1. Pick a mode, then select which lessons to practice. 识字 uses 第四册
   only; the translation modes can also include HSK1–3.
2. Each round shows one prompt. Pick the correct option from 4
   or press keys 1–4.
3. Every phrase/character is prompted exactly once, in random order. The
   game ends automatically when the deck runs out, or press 结束 Finish
   anytime to see your stats.

## Updating the data

Word lists live in `word_lists/` as CSVs:

- `第四册.csv` — columns `课文,字,词,英文` (lesson, character, phrase, english)
- `HSK1.csv` / `HSK2.csv` / `HSK3.csv` — columns `课文,英文,词` (lesson, english, phrase)

After editing, regenerate `data.js`:

```
python convert.py
```
