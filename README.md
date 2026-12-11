# 汉字游戏 — Chinese Character Game

A web game for practicing Chinese character recognition. A character is shown
and the player picks the phrase that contains it — Duolingo-style.

## How to play

1. Select which lessons (课文) to practice.
2. Each round shows one character — pick the correct phrase from 4 options
   (or press keys 1–4).
3. The game ends automatically once every character has been seen, or press
   结束 Finish anytime to see your stats.

## Run locally

No build step — it's a fully static site. Serve the folder with any static
server:

```
python -m http.server 8000
```

then open http://localhost:8000

(Opening `index.html` directly in a browser also works, since the data is
bundled in `data.js`.)

## Updating the data

The phrase data lives in `工作簿2.csv` with columns `课文,字,词`
(lesson, character, phrase). After editing it, regenerate `data.js`:

```
python convert.py
```

## Deployment

The site is static — host it anywhere static files are served. For GitHub
Pages: push this repo, then Settings → Pages → Deploy from branch → `main`.
