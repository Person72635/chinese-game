/* 汉字游戏 — pick the phrase that contains the shown character.
   Data comes from data.js: [{ t: lesson, c: character, p: phrase }] */

const $ = (id) => document.getElementById(id);

const lessons = [...new Set(DATA.map((r) => r.t))].sort((a, b) => a - b);

const state = {
  selected: new Set(lessons),
  pool: [],
  item: null,
  seen: new Set(),
  correct: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  answered: false,
};

try {
  const saved = JSON.parse(localStorage.getItem("cg_lessons"));
  if (Array.isArray(saved) && saved.length) {
    const valid = saved.filter((n) => lessons.includes(n));
    if (valid.length) state.selected = new Set(valid);
  }
} catch {}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const uniquePhrases = (rows) => [...new Set(rows.map((r) => r.p))];

/* ---------- menu ---------- */

function renderMenu() {
  const grid = $("lesson-grid");
  grid.innerHTML = "";

  for (const t of lessons) {
    const count = DATA.filter((r) => r.t === t).length;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "lesson-chip" + (state.selected.has(t) ? " selected" : "");
    chip.setAttribute("aria-pressed", state.selected.has(t));
    chip.innerHTML = `<span class="lesson-num">${t}</span><span class="lesson-count">${count} 字</span>`;
    chip.addEventListener("click", () => {
      state.selected.has(t) ? state.selected.delete(t) : state.selected.add(t);
      renderMenu();
    });
    grid.appendChild(chip);
  }

  const n = DATA.filter((r) => state.selected.has(r.t)).length;
  $("menu-count").textContent = `${state.selected.size} lesson(s) selected, ${n} characters`;
  $("btn-start").disabled = uniquePhrases(DATA.filter((r) => state.selected.has(r.t))).length < 4;
  if ($("btn-start").disabled) {
    $("menu-count").textContent += " — select at least 4 distinct phrases to play";
  }
}

$("btn-all").addEventListener("click", () => {
  state.selected = new Set(lessons);
  renderMenu();
});
$("btn-none").addEventListener("click", () => {
  state.selected = new Set();
  renderMenu();
});

/* ---------- game ---------- */

function show(screen) {
  $("screen-menu").classList.toggle("hidden", screen !== "menu");
  $("screen-game").classList.toggle("hidden", screen !== "game");
  $("screen-finish").classList.toggle("hidden", screen !== "finish");
  $("score").classList.toggle("hidden", screen !== "game");
}

function allSeen() {
  return state.seen.size >= new Set(state.pool.map((r) => r.c)).size;
}

function showFinish() {
  const acc = state.total ? Math.round((state.correct / state.total) * 100) : 0;
  const poolChars = new Set(state.pool.map((r) => r.c)).size;
  $("stat-score").textContent = `${state.correct}/${state.total}`;
  $("stat-acc").textContent = `${acc}%`;
  $("stat-streak").textContent = state.bestStreak;
  $("stat-chars").textContent = `${state.seen.size}/${poolChars}`;
  $("stat-lessons").textContent =
    "Lessons: " + [...state.selected].sort((a, b) => a - b).join(", ");
  show("finish");
}

function updateScore() {
  $("score-correct").textContent = state.correct;
  $("score-total").textContent = state.total;
  const streakEl = $("streak");
  streakEl.textContent = state.streak >= 2 ? `${state.streak} in a row` : "";
  streakEl.classList.toggle("hidden", state.streak < 2);
}

function pickDistractors(item) {
  const phrases = uniquePhrases(state.pool).filter((p) => p !== item.p);

  // Prefer options that don't also contain the character (avoids ambiguity,
  // e.g. 园 appears in both 颐和园 and 花园).
  const clean = phrases.filter((p) => !p.includes(item.c));
  let picked = shuffle(clean).slice(0, 3);
  if (picked.length < 3) {
    const rest = phrases.filter((p) => !picked.includes(p));
    picked = picked.concat(shuffle(rest).slice(0, 3 - picked.length));
  }
  return picked;
}

function nextQuestion() {
  if (allSeen()) {
    showFinish();
    return;
  }
  state.answered = false;
  // Draw from unseen characters first so every character appears before repeat
  const unseen = state.pool.filter((r) => !state.seen.has(r.c));
  const draw = unseen.length ? unseen : state.pool;
  state.item = draw[Math.floor(Math.random() * draw.length)];
  state.seen.add(state.item.c);

  const options = shuffle([state.item.p, ...pickDistractors(state.item)]);

  $("char").textContent = state.item.c;
  $("char-lesson").textContent = `课文 ${state.item.t}`;
  $("feedback").className = "feedback hidden";

  const box = $("options");
  box.innerHTML = "";
  options.forEach((phrase, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.innerHTML = `<span class="key">${i + 1}</span><span>${phrase}</span>`;
    btn.addEventListener("click", () => answer(btn, phrase));
    box.appendChild(btn);
  });
}

function answer(btn, phrase) {
  if (state.answered) return;
  state.answered = true;
  state.total += 1;

  const hit = phrase === state.item.p;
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
    if (text === state.item.p) el.classList.add("correct");
    else if (el === btn) el.classList.add("wrong");
    else el.classList.add("dim");
  }

  const fb = $("feedback");
  fb.className = "feedback " + (hit ? "ok" : "bad");
  $("feedback-text").innerHTML = hit
    ? "正确！ Correct"
    : `正确答案 Correct answer <span class="answer">${state.item.p}</span>`;
  $("btn-next").textContent = allSeen() ? "完成 Finish" : "继续 Continue";
  $("btn-next").focus();
}

function startGame() {
  state.pool = DATA.filter((r) => state.selected.has(r.t));
  state.correct = 0;
  state.total = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.seen = new Set();
  updateScore();
  localStorage.setItem("cg_lessons", JSON.stringify([...state.selected]));
  show("game");
  nextQuestion();
}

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

renderMenu();
show("menu");
