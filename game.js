/* 汉字游戏 — pick the phrase that matches the prompt.
   Data comes from data.js: BK4 and HSK3 are arrays of
   { t: lesson, c: character|null, p: phrase, e: english|null } */

const $ = (id) => document.getElementById(id);

const SOURCES = {
  hsk3: { name: "HSK3", tag: "HSK3", data: HSK3 },
  hsk2: { name: "HSK2", tag: "HSK2", data: HSK2 },
  hsk1: { name: "HSK1", tag: "HSK1", data: HSK1 },
  bk4: { name: "中文 第四册", tag: "第四册", data: BK4 },
};
for (const [key, src] of Object.entries(SOURCES)) {
  src.data.forEach((r) => (r.s = key));
}

const MODES = {
  char: {
    label: "识字 Characters",
    prompt: (r) => r.c,
    correct: (r) => r.p,
    key: (r) => r.p,
    seenKey: (r) => r.c,
    // a distractor containing the prompt char is a second "correct" answer
    exclude: (item, x) => x.includes(item.c),
    valid: (r) => r.c && r.p,
    hint: "Which phrase contains this character?",
    sources: ["bk4"],
  },
  "zh-en": {
    label: "中→英",
    prompt: (r) => r.p,
    correct: (r) => r.e,
    key: (r) => r.e,
    seenKey: (r) => r.p,
    deckKey: (r) => r.p, // one question per unique Chinese phrase
    other: (r) => r.e,
    exclude: () => false,
    valid: (r) => r.p && r.e,
    hint: "What does this mean in English?",
    sources: ["bk4", "hsk3", "hsk2", "hsk1"],
  },
  "en-zh": {
    label: "英→中",
    prompt: (r) => r.e,
    correct: (r) => r.p,
    key: (r) => r.p,
    seenKey: (r) => r.p,
    deckKey: (r) => r.p, // one question per unique Chinese phrase
    other: (r) => r.e,
    exclude: () => false,
    valid: (r) => r.e && r.p,
    hint: "Which phrase matches this English?",
    sources: ["bk4", "hsk3", "hsk2", "hsk1"],
  },
};

const state = {
  mode: "char",
  // per-mode selected lessons: { mode: { src: Set<lesson> } }
  sel: { char: {}, "zh-en": {}, "en-zh": {} },
  pool: [],
  deck: [],
  item: null,
  seen: new Set(),
  seenTotal: 0,
  correct: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  answered: false,
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const uniq = (arr) => [...new Set(arr)];

/* A distractor equal to the correct answer's key — or sharing the same
   prompt (e.g. another phrase meaning the same English) — would be a
   second "correct" answer. A row is playable only if >= 3 clean unique
   answer-side values exist in the pool. */
const usableKeys = (rows, mode, item) => {
  const clash = new Set(
    rows
      .filter((o) => o !== item && mode.prompt(o) === mode.prompt(item))
      .map(mode.key)
  );
  return uniq(rows.map((r) => mode.key(r)).filter(Boolean)).filter(
    (x) => x !== mode.key(item) && !clash.has(x) && !mode.exclude(item, x)
  );
};

const validRows = (rows, mode) =>
  rows.filter((r) => mode.valid(r) && usableKeys(rows, mode, r).length >= 3);

/* Chinese maps one-to-one to English, so the deck holds one question per
   unique Chinese phrase. Rows sharing a phrase but disagreeing on the
   English are a data error — dropped as unresolvable. One English may map
   to several phrases: each becomes its own question, and usableKeys keeps
   sibling phrases out of each other's options. */
const deckRows = (rows, mode) => {
  if (!mode.deckKey) return rows;
  const groups = new Map();
  for (const r of rows) {
    const k = mode.deckKey(r);
    if (!groups.has(k)) groups.set(k, r);
    else if (groups.get(k) && mode.other(groups.get(k)) !== mode.other(r)) {
      groups.set(k, null);
    }
  }
  return [...groups.values()].filter(Boolean);
};

const sourceLessons = (src, mode) =>
  uniq(src.data.filter(mode.valid).map((r) => r.t)).sort((a, b) => a - b);

const selFor = (modeKey, srcKey) => {
  const m = state.sel[modeKey];
  return m[srcKey] || (m[srcKey] = new Set());
};

/* ---------- menu ---------- */

function renderMenu() {
  const mode = MODES[state.mode];

  for (const chip of document.querySelectorAll(".mode-chip")) {
    chip.classList.toggle("selected", chip.dataset.mode === state.mode);
  }

  for (const [key, src] of Object.entries(SOURCES)) {
    const grp = $("grp-" + key);
    const allowed = mode.sources.includes(key);
    grp.classList.toggle("hidden", !allowed);
    if (!allowed) continue;

    const grid = $("grid-" + key);
    grid.innerHTML = "";
    const sel = selFor(state.mode, key);

    for (const t of sourceLessons(src, mode)) {
      // count what the deck would actually contain for this lesson alone
      const lessonRows = src.data.filter((r) => r.t === t);
      const count = deckRows(validRows(lessonRows, mode), mode).length;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "lesson-chip" + (sel.has(t) ? " selected" : "");
      chip.innerHTML = `<span class="lesson-num">${t}</span><span class="lesson-count">${count} 词</span>`;
      chip.addEventListener("click", () => {
        sel.has(t) ? sel.delete(t) : sel.add(t);
        renderMenu();
      });
      grid.appendChild(chip);
    }

  }

  const n = totalPlayable().length;
  $("menu-count").textContent = `${n} playable item${n === 1 ? "" : "s"}`;
  $("btn-start").disabled = n === 0;
  if (n === 0) $("menu-count").textContent += " — pick some lessons to play";
}

function totalPlayable() {
  const mode = MODES[state.mode];
  const rows = [];
  for (const key of mode.sources) {
    const sel = selFor(state.mode, key);
    rows.push(
      ...SOURCES[key].data.filter((r) => sel.has(r.t) && mode.valid(r))
    );
  }
  // translation modes dedupe to one row per phrase; char mode keeps every row
  return deckRows(validRows(rows, mode), mode);
}

/* ---------- game ---------- */

function show(screen) {
  $("screen-menu").classList.toggle("hidden", screen !== "menu");
  $("screen-game").classList.toggle("hidden", screen !== "game");
  $("screen-finish").classList.toggle("hidden", screen !== "finish");
  $("score").classList.toggle("hidden", screen !== "game");
}

function showFinish() {
  const mode = MODES[state.mode];
  const acc = state.total ? Math.round((state.correct / state.total) * 100) : 0;
  const poolKeys = state.seenTotal;
  $("stat-score").textContent = `${state.correct}/${state.total}`;
  $("stat-acc").textContent = `${acc}%`;
  $("stat-streak").textContent = state.bestStreak;
  $("stat-chars").textContent = `${state.seen.size}/${poolKeys}`;
  $("stat-chars-label").textContent =
    state.mode === "char" ? "字 Characters" : "词 Phrases";
  const lessonDesc = mode.sources
    .map((k) => {
      const ls = [...selFor(state.mode, k)].sort((a, b) => a - b);
      return ls.length ? `${SOURCES[k].tag} ${ls.join(", ")}` : null;
    })
    .filter(Boolean)
    .join(" · ");
  $("stat-lessons").textContent = `Mode: ${mode.label} · Lessons: ${lessonDesc}`;
  show("finish");
}

function updateScore() {
  $("score-correct").textContent = state.correct;
  $("score-total").textContent = state.total;
  const streakEl = $("streak");
  streakEl.textContent = state.streak >= 2 ? `${state.streak} in a row` : "";
  streakEl.classList.toggle("hidden", state.streak < 2);
}

function pickDistractors(item, mode) {
  return shuffle(usableKeys(state.pool, mode, item)).slice(0, 3);
}

function nextQuestion() {
  if (!state.deck.length) {
    showFinish();
    return;
  }
  state.answered = false;
  const mode = MODES[state.mode];
  state.item = state.deck.pop();
  state.seen.add(mode.seenKey(state.item));

  const options = shuffle([
    mode.correct(state.item),
    ...pickDistractors(state.item, mode),
  ]);

  $("char").textContent = mode.prompt(state.item);
  $("char-lesson").textContent =
    `${SOURCES[state.item.s].tag} · ${state.item.t}`;
  document.querySelector(".prompt").textContent = mode.hint;
  $("feedback").className = "feedback hidden";

  const box = $("options");
  box.innerHTML = "";
  options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.innerHTML = `<span class="key">${i + 1}</span><span>${opt}</span>`;
    btn.addEventListener("click", () => answer(btn, opt));
    box.appendChild(btn);
  });
}

function answer(btn, opt) {
  if (state.answered) return;
  state.answered = true;
  state.total += 1;
  const mode = MODES[state.mode];
  const right = mode.correct(state.item);

  const hit = opt === right;
  if (hit) {
    state.correct += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
  } else {
    state.streak = 0;
  }
  updateScore();

  for (const el of $("options").children) {
    el.disabled = true;
    const text = el.lastElementChild.textContent;
    if (text === right) el.classList.add("correct");
    else if (el === btn) el.classList.add("wrong");
    else el.classList.add("dim");
  }

  const fb = $("feedback");
  fb.className = "feedback " + (hit ? "ok" : "bad");
  $("feedback-text").innerHTML = hit
    ? "正确！ Correct"
    : `正确答案 <br class="br-mobile">Correct answer <span class="answer">${right}</span>`;
  $("btn-next").textContent = state.deck.length ? "继续 Continue" : "完成 Finish";
  $("btn-next").focus();
}

function startGame() {
  const mode = MODES[state.mode];
  state.pool = totalPlayable();
  state.deck = shuffle(state.pool);
  if (!state.deck.length) return;
  state.seenTotal = uniq(state.deck.map(mode.seenKey)).length;
  state.correct = 0;
  state.total = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.seen = new Set();
  updateScore();
  localStorage.setItem("cg_mode", state.mode);
  for (const key of mode.sources) {
    localStorage.setItem(
      `cg_sel_${state.mode}_${key}`,
      JSON.stringify([...selFor(state.mode, key)])
    );
  }
  show("game");
  nextQuestion();
}

/* ---------- wiring ---------- */

document.querySelectorAll(".mode-chip").forEach((chip) =>
  chip.addEventListener("click", () => {
    state.mode = chip.dataset.mode;
    renderMenu();
  })
);

// group headers collapse/expand their lesson grids
document.querySelectorAll(".src-head").forEach((head) =>
  head.addEventListener("click", () => {
    const key = head.dataset.src;
    $("body-" + key).classList.toggle("hidden");
    head.classList.toggle("collapsed");
  })
);

// per-source and global select-all / clear buttons
for (const key of Object.keys(SOURCES)) {
  const lessons = (modeKey) => sourceLessons(SOURCES[key], MODES[modeKey]);
  $("selall-" + key).addEventListener("click", () => {
    const sel = selFor(state.mode, key);
    lessons(state.mode).forEach((t) => sel.add(t));
    renderMenu();
  });
  $("selnone-" + key).addEventListener("click", () => {
    selFor(state.mode, key).clear();
    renderMenu();
  });
}
$("btn-all").addEventListener("click", () => {
  for (const key of MODES[state.mode].sources) {
    const sel = selFor(state.mode, key);
    sourceLessons(SOURCES[key], MODES[state.mode]).forEach((t) => sel.add(t));
  }
  renderMenu();
});
$("btn-none").addEventListener("click", () => {
  for (const key of MODES[state.mode].sources) selFor(state.mode, key).clear();
  renderMenu();
});

$("btn-start").addEventListener("click", startGame);
$("btn-again").addEventListener("click", startGame);
$("btn-back").addEventListener("click", () => show("menu"));
$("btn-menu2").addEventListener("click", () => show("menu"));
$("btn-finish").addEventListener("click", showFinish);
$("btn-next").addEventListener("click", nextQuestion);

document.addEventListener("keydown", (e) => {
  if (!$("screen-finish").classList.contains("hidden")) {
    if (e.key === "Enter") startGame();
    return;
  }
  if ($("screen-game").classList.contains("hidden")) return;
  if (!state.answered && /^[1-4]$/.test(e.key)) {
    const btn = $("options").children[Number(e.key) - 1];
    if (btn) btn.click();
  } else if (state.answered && e.key === "Enter") {
    nextQuestion();
  }
});

/* ---------- restore saved prefs ---------- */

try {
  const m = localStorage.getItem("cg_mode");
  if (MODES[m]) state.mode = m;
  for (const modeKey of Object.keys(MODES)) {
    for (const srcKey of Object.keys(SOURCES)) {
      const saved = JSON.parse(localStorage.getItem(`cg_sel_${modeKey}_${srcKey}`));
      if (Array.isArray(saved)) {
        const valid = saved.filter((n) =>
          sourceLessons(SOURCES[srcKey], MODES[modeKey]).includes(n)
        );
        state.sel[modeKey][srcKey] = new Set(valid);
      }
    }
  }
} catch {}

renderMenu();
show("menu");
