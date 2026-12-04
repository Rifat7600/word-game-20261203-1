// input.js — keyboard input for Twin Words.
// Physical keys and the on-screen keyboard feed the same three callbacks:
// a letter key, backspace, and enter. P pauses, M mutes, H uses the hint.
export const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

export function attachInput(handlers) {
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === "Enter") {
      event.preventDefault();
      handlers.onEnter();
    } else if (key === "Backspace") {
      event.preventDefault();
      handlers.onBackspace();
    } else if (key === "p" || key === "P") {
      handlers.onPause();
    } else if (key === "m" || key === "M") {
      handlers.onMute();
    } else if (key === "h" || key === "H") {
      handlers.onHint();
    } else if (/^[a-zA-Z]$/.test(key)) {
      handlers.onLetter(key.toUpperCase());
    }
  });
}

// Build the on-screen keyboard inside a container element. Returns a
// function that repaints key colours from a {LETTER: mark} map.
export function buildKeyboard(container, handlers) {
  container.innerHTML = "";
  const keyButtons = {};
  KEY_ROWS.forEach((row, rowIndex) => {
    const rowEl = document.createElement("div");
    rowEl.className = "kb-row";
    if (rowIndex === 2) {
      const enter = document.createElement("button");
      enter.className = "kb-key kb-wide";
      enter.textContent = "ENTER";
      enter.addEventListener("click", () => handlers.onEnter());
      rowEl.appendChild(enter);
    }
    for (const letter of row) {
      const btn = document.createElement("button");
      btn.className = "kb-key";
      btn.textContent = letter;
      btn.dataset.letter = letter;
      btn.addEventListener("click", () => handlers.onLetter(letter));
      rowEl.appendChild(btn);
      keyButtons[letter] = btn;
    }
    if (rowIndex === 2) {
      const back = document.createElement("button");
      back.className = "kb-key kb-wide";
      back.textContent = "⌫";
      back.addEventListener("click", () => handlers.onBackspace());
      rowEl.appendChild(back);
    }
    container.appendChild(rowEl);
  });
  return function paint(keyMarks) {
    for (const [letter, btn] of Object.entries(keyButtons)) {
      btn.classList.remove("green", "yellow", "grey");
      if (keyMarks[letter]) btn.classList.add(keyMarks[letter]);
    }
  };
}
