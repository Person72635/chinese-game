# 汉字游戏 — Chinese Character Game

https://person72635.github.io/chinese-game/

A web game for practicing Chinese character recognition. A character is shown
and the player picks the phrase that contains it.

## How to play

1. Select which lessons (课文) to practice.
2. Each round shows one character — pick the correct phrase from 4 options
   (or press keys 1–4).
3. The game ends automatically once every character has been seen, or press
   结束 Finish anytime to see your stats.

## Updating the data

The phrase data lives in `工作簿2.csv` with columns `课文,字,词`
(lesson, character, phrase). After editing it, regenerate `data.js`:

```
python convert.py
```

Currently only has data from Textbook 4 (第四册).