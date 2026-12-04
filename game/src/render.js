// render.js — everything Twin Words draws on screen.
// Two boards side by side, one per hidden word; each guess is scored on
// both. Tiles flip green / yellow / grey; the on-screen keyboard follows.
import { WORD_LEN, MAX_GUESSES, keyboardState, scoreOf } from "./engine.js";
import { buildKeyboard } from "./input.js";

export function createRenderer(root, callbacks) {
  root.innerHTML = `
    <div class="app">
      <header class="top">
        <div class="brand"><span class="logo">TWIN<br>WORDS</span></div>
        <div class="hud">
          <div class="hud-item"><span class="hud-label">GUESS</span><span id="hud-guess" class="hud-value">1 / 6</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span id="hud-score" class="hud-value">0</span></div>
          <div class="hud-item"><span class="hud-label">STREAK</span><span id="hud-streak" class="hud-value">0</span></div>
          <div class="hud-item"><span class="hud-label">HINT</span><span id="hud-hint" class="hud-value">1 left</span></div>
        </div>
        <div class="top-btns">
          <button id="btn-hint" class="btn small" title="Reveal one letter (H)">💡 Hint</button>
          <button id="btn-mute" class="btn small" title="Mute (M)">🔊 Sound</button>
          <button id="btn-pause" class="btn small" title="Pause (P)">⏸ Pause</button>
        </div>
      </header>
      <p class="tagline">One guess, two words. Crack <b>both</b> in six tries — the twist is you solve them together.</p>
      <div id="toast" class="toast" aria-live="polite"></div>
      <div class="boards">
        <section class="board" id="board-0">
          <h2>WORD 1 <span class="solved-badge" id="badge-0"></span></h2>
          <div class="grid" id="grid-0"></div>
          <div class="hint-strip" id="hint-0"></div>
        </section>
        <section class="board" id="board-1">
          <h2>WORD 2 <span class="solved-badge" id="badge-1"></span></h2>
          <div class="grid" id="grid-1"></div>
          <div class="hint-strip" id="hint-1"></div>
        </section>
      </div>
      <div id="keyboard" class="keyboard"></div>
      <div id="end-panel" class="end-panel hidden"></div>
      <div id="start-screen" class="overlay">
        <div class="card">
          <h1>TWIN WORDS</h1>
          <p class="sub">One guess. Two hidden words. Six tries.</p>
          <h3>How to play</h3>
          <ul>
            <li>Type a 5-letter word. It is scored against <b>both</b> hidden words at once.</li>
            <li><span class="sw green"></span> Green — right letter, right slot.</li>
            <li><span class="sw yellow"></span> Yellow — the word has this letter, another slot.</li>
            <li><span class="sw grey"></span> Grey — this word does not have the letter.</li>
            <li>Solve <b>both</b> words within 6 guesses to win. One free <b>💡 Hint</b> (H) reveals a letter.</li>
          </ul>
          <h3>Controls</h3>
          <p>Type on your keyboard or tap the keys below. <b>Enter</b> submits, <b>Backspace</b> deletes, <b>H</b> hint, <b>P</b> pause, <b>M</b> mute.</p>
          <button id="btn-start" class="btn big">▶ Start playing</button>
        </div>
      </div>
      <div id="pause-screen" class="overlay hidden">
        <div class="card">
          <h1>Paused</h1>
          <p>Take a breath. Your words are waiting.</p>
          <button id="btn-resume" class="btn big">▶ Resume</button>
        </div>
      </div>
    </div>`;

  const $ = (id) => root.querySelector("#" + id);
  const paintKeyboard = buildKeyboard($("keyboard"), callbacks);
  $("btn-start").addEventListener("click", callbacks.onStart);
  $("btn-resume").addEventListener("click", callbacks.onResume);
  $("btn-hint").addEventListener("click", callbacks.onHint);
  $("btn-mute").addEventListener("click", callbacks.onMute);
  $("btn-pause").addEventListener("click", callbacks.onPause);

  let toastTimer = null;
  function showToast(msg) {
    const toast = $("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  function buildGrid(gridEl) {
    gridEl.innerHTML = "";
    for (let r = 0; r < MAX_GUESSES; r++) {
      const row = document.createElement("div");
      row.className = "tile-row";
      for (let c = 0; c < WORD_LEN; c++) {
        const tile = document.createElement("div");
        tile.className = "tile";
        row.appendChild(tile);
      }
      gridEl.appendChild(row);
    }
  }
  buildGrid($("grid-0"));
  buildGrid($("grid-1"));

  function render(state, ui) {
    $("hud-guess").textContent =
      state.over ? `${state.guesses.length} / ${MAX_GUESSES}` : `${state.guesses.length + 1} / ${MAX_GUESSES}`;
    $("hud-score").textContent = String(ui.roundScore);
    $("hud-streak").textContent = String(ui.streak);
    $("hud-hint").textContent = state.hintUsed ? "used" : "1 left";
    $("btn-hint").disabled = state.hintUsed || state.over;
    $("btn-mute").textContent = ui.muted ? "🔇 Muted" : "🔊 Sound";
    $("start-screen").classList.toggle("hidden", ui.started);
    $("pause-screen").classList.toggle("hidden", !ui.paused);

    for (let w = 0; w < 2; w++) {
      $("badge-" + w).textContent = state.solved[w] ? "✓ SOLVED" : "";
      const grid = $("grid-" + w);
      const rows = grid.children;
      for (let r = 0; r < MAX_GUESSES; r++) {
        const tiles = rows[r].children;
        const guess = state.guesses[r];
        for (let c = 0; c < WORD_LEN; c++) {
          const tile = tiles[c];
          tile.className = "tile";
          if (guess) {
            tile.textContent = guess.word[c];
            tile.classList.add(guess.marks[w][c]);
          } else if (r === state.guesses.length && !state.over) {
            tile.textContent = state.current[c] || "";
            if (state.current[c]) tile.classList.add("filled");
          } else {
            tile.textContent = "";
          }
        }
      }
      const hints = [];
      for (let c = 0; c < WORD_LEN; c++) {
        hints.push(state.revealed[w][c] ? state.words[w][c] : "_");
      }
      const anyRevealed = state.revealed[w].some(Boolean);
      $("hint-" + w).textContent = anyRevealed
        ? `💡 Revealed: ${hints.join(" ")}`
        : "";
    }

    paintKeyboard(keyboardState(state));

    const end = $("end-panel");
    if (state.over) {
      end.classList.remove("hidden");
      end.innerHTML = state.won
        ? `<span class="end-msg">🎉 You cracked both words! <b>${state.words[0]}</b> + <b>${state.words[1]}</b> in ${state.guesses.length} guess${state.guesses.length === 1 ? "" : "es"}</span>
           <span class="big-score">Score: ${scoreOf(state)}</span>
           <button id="btn-next" class="btn">▶ Next pair</button>`
        : `<span class="end-msg">Out of guesses — the words were <b>${state.words[0]}</b> and <b>${state.words[1]}</b></span>
           <button id="btn-next" class="btn">▶ Next pair</button>`;
      const next = end.querySelector("#btn-next");
      if (next) next.addEventListener("click", callbacks.onNext);
    } else {
      end.classList.add("hidden");
      end.innerHTML = "";
    }
  }

  return { render, showToast };
}
