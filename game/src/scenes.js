// scenes.js — deterministic ?scene= presets for screenshots.
// Each scene builds a fixed game state so the screenshots are reproducible:
// menu (the how-to screen), cover (title over a mid-game board), game (a
// round in progress with feedback on both boards), win (both words solved).
import { newGame, submitGuess, useHint } from "./engine.js";

function midGame() {
  const state = newGame(0); // APPLE / GRAPE
  state.startedAt = 1;
  submitGuess(state, "ALERT");
  submitGuess(state, "PLANT");
  submitGuess(state, "GRAPE");
  state.current = "APPLE";
  return state;
}

export function sceneState(scene) {
  switch (scene) {
    case "menu":
      return { state: newGame(0), started: false, paused: false };
    case "cover": {
      const state = midGame();
      return { state, started: true, paused: false };
    }
    case "game": {
      const state = midGame();
      useHint(state);
      state.current = "CRANE";
      return { state, started: true, paused: false };
    }
    case "win": {
      const state = newGame(3); // DANCE / MUSIC
      submitGuess(state, "DANCE");
      submitGuess(state, "MUSIC");
      return { state, started: true, paused: false };
    }
    default:
      return null;
  }
}

export function sceneFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("scene");
}
