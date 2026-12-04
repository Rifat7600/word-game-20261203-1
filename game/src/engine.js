// engine.js — Twin Words game state and guess evaluation.
// One guess is scored against BOTH hidden words at once. A letter is
// green when it sits in the right slot, yellow when the word holds it in
// another slot, grey otherwise. Duplicate letters are handled the Wordle
// way: a word's letter counts only as many times as the answer holds it.
import { isValidGuess, pairFor } from "./words.js";

export const WORD_LEN = 5;
export const MAX_GUESSES = 6;

export function evaluateGuess(guess, answer) {
  const result = Array(WORD_LEN).fill("grey");
  const remaining = {};
  for (let i = 0; i < WORD_LEN; i++) {
    if (guess[i] === answer[i]) {
      result[i] = "green";
    } else {
      remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < WORD_LEN; i++) {
    if (result[i] === "green") continue;
    const letter = guess[i];
    if (remaining[letter] > 0) {
      result[i] = "yellow";
      remaining[letter] -= 1;
    }
  }
  return result;
}

export function isSolved(results) {
  return results.every((r) => r === "green");
}

export function newGame(pairIndex) {
  const [wordA, wordB] = pairFor(pairIndex);
  return {
    pairIndex,
    words: [wordA, wordB],
    guesses: [], // { word, marks: [marksA, marksB] }
    current: "",
    solved: [false, false],
    hintUsed: false,
    revealed: [[false, false, false, false, false], [false, false, false, false, false]],
    over: false,
    won: false,
    startedAt: 0,
  };
}

// Score: each solved word pays 100 per guess left, plus 500 when both fall.
export function scoreOf(state) {
  if (!state.over) return 0;
  let score = 0;
  for (let w = 0; w < 2; w++) {
    if (state.solved[w]) score += (MAX_GUESSES - state.guesses.length + 1) * 100;
  }
  if (state.won) score += 500;
  return score;
}

export function submitGuess(state, word) {
  if (state.over) return { ok: false, reason: "over" };
  if (word.length !== WORD_LEN) return { ok: false, reason: "short" };
  if (!isValidGuess(word)) return { ok: false, reason: "notword" };
  const marks = [evaluateGuess(word, state.words[0]), evaluateGuess(word, state.words[1])];
  state.guesses.push({ word, marks });
  state.solved = [isSolved(marks[0]) || state.solved[0], isSolved(marks[1]) || state.solved[1]];
  state.current = "";
  if (state.solved[0] && state.solved[1]) {
    state.over = true;
    state.won = true;
  } else if (state.guesses.length >= MAX_GUESSES) {
    state.over = true;
    state.won = false;
  }
  return { ok: true, marks };
}

// The one free hint: reveal the first still-hidden letter of the leftmost
// unsolved word, at its true slot.
export function useHint(state) {
  if (state.over || state.hintUsed) return null;
  for (let w = 0; w < 2; w++) {
    if (state.solved[w]) continue;
    for (let i = 0; i < WORD_LEN; i++) {
      if (!state.revealed[w][i]) {
        state.revealed[w][i] = true;
        state.hintUsed = true;
        return { word: w, slot: i, letter: state.words[w][i] };
      }
    }
  }
  return null;
}

// Keyboard colours across both words: green beats yellow beats grey.
export function keyboardState(state) {
  const keys = {};
  const rank = { grey: 0, yellow: 1, green: 2 };
  for (const g of state.guesses) {
    for (let w = 0; w < 2; w++) {
      for (let i = 0; i < WORD_LEN; i++) {
        const letter = g.word[i];
        const mark = g.marks[w][i];
        if (!keys[letter] || rank[mark] > rank[keys[letter]]) keys[letter] = mark;
      }
    }
  }
  return keys;
}
