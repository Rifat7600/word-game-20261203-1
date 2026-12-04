// main.js — Twin Words bootstrap.
// Owns the app object (game state + UI flags), wires input, audio and
// rendering, and applies ?scene= presets for screenshots.
import { newGame, submitGuess, useHint, scoreOf, WORD_LEN } from "./engine.js";
import { ANSWER_PAIRS } from "./words.js";
import {
  playKey, playFlip, playGreen, playError, playHint, playWin, playLose,
  setMuted, isMuted,
} from "./audio.js";
import { attachInput } from "./input.js";
import { createRenderer } from "./render.js";
import { sceneState, sceneFromUrl } from "./scenes.js";

const root = document.getElementById("app");

function loadNumber(key) {
  try {
    const v = Number(window.localStorage.getItem(key));
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

function saveNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Private mode or no storage: the game still plays.
  }
}

const ui = {
  started: false,
  paused: false,
  muted: false,
  streak: loadNumber("twinwords-streak"),
  roundScore: 0,
  pairIndex: loadNumber("twinwords-pair") % ANSWER_PAIRS.length,
};

let state = newGame(ui.pairIndex);
let renderer;

function render() {
  renderer.render(state, ui);
}

function toast(msg) {
  renderer.showToast(msg);
}

function onLetter(letter) {
  if (!ui.started || ui.paused || state.over) return;
  if (state.current.length >= WORD_LEN) return;
  state.current += letter;
  playKey();
  render();
}

function onBackspace() {
  if (!ui.started || ui.paused || state.over) return;
  state.current = state.current.slice(0, -1);
  playKey();
  render();
}

function onEnter() {
  if (!ui.started || ui.paused || state.over) return;
  if (state.current.length < WORD_LEN) {
    toast("Too short — five letters");
    playError();
    return;
  }
  const result = submitGuess(state, state.current);
  if (!result.ok) {
    toast(result.reason === "notword" ? "Not in the word list" : "Too short — five letters");
    playError();
    return;
  }
  playFlip();
  if (state.solved[0] || state.solved[1]) playGreen();
  if (state.over) {
    if (state.won) {
      ui.streak += 1;
      ui.roundScore += scoreOf(state);
      saveNumber("twinwords-streak", ui.streak);
      playWin();
    } else {
      ui.streak = 0;
      saveNumber("twinwords-streak", 0);
      playLose();
    }
  }
  render();
}

function onHint() {
  if (!ui.started || ui.paused || state.over) return;
  const hint = useHint(state);
  if (!hint) {
    toast("Hint already used");
    return;
  }
  playHint();
  toast(`Hint: ${state.words[hint.word]} has ${hint.letter} in slot ${hint.slot + 1}`);
  render();
}

function onMute() {
  ui.muted = setMuted(!isMuted());
  render();
}

function onPause() {
  if (!ui.started || state.over) return;
  ui.paused = !ui.paused;
  render();
}

function onStart() {
  ui.started = true;
  render();
}

function onResume() {
  ui.paused = false;
  render();
}

function onNext() {
  ui.pairIndex = (ui.pairIndex + 1) % ANSWER_PAIRS.length;
  saveNumber("twinwords-pair", ui.pairIndex);
  ui.roundScore = 0;
  state = newGame(ui.pairIndex);
  render();
}

renderer = createRenderer(root, {
  onLetter, onBackspace, onEnter, onHint, onMute, onPause,
  onStart, onResume, onNext,
});
attachInput({ onLetter, onBackspace, onEnter, onHint, onMute, onPause });

// Scenes (for screenshots) override live play with a fixed state.
const scene = sceneFromUrl();
if (scene) {
  const preset = sceneState(scene);
  if (preset) {
    state = preset.state;
    ui.started = preset.started;
    ui.paused = preset.paused;
    if (scene === "win") {
      ui.roundScore = scoreOf(state);
      ui.streak = 3;
    }
    if (scene === "game") ui.streak = 2;
    render();
  } else {
    render();
  }
} else {
  render();
}
