// Embervale — input: keyboard (WASD, E, 1-5, M, P) and mouse.
// One clear job: keep the current pressed keys and the mouse position, and
// hand the game single "just pressed" events so a held key never double-fires.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys pressed since the last consume()
  const mouse = { x: 0, y: 0, worldX: 0, worldY: 0, clicked: false, down: false };

  const toCanvas = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener("keydown", (ev) => {
    const k = ev.key.toLowerCase();
    if (["w", "a", "s", "d", "e", "1", "2", "3", "4", "5", "m", "p", " "].includes(k)) ev.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener("keyup", (ev) => keys.delete(ev.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("mousemove", (ev) => {
    const p = toCanvas(ev);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener("mousedown", (ev) => {
    const p = toCanvas(ev);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener("mouseup", () => {
    mouse.down = false;
  });
  canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

  return {
    keys,
    mouse,
    isDown(k) {
      return keys.has(k);
    },
    // True once per physical press; the game calls this every frame.
    justPressed(k) {
      if (pressed.has(k)) {
        pressed.delete(k);
        return true;
      }
      return false;
    },
    consumeClick() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
    moveAxis() {
      let x = 0;
      let y = 0;
      if (keys.has("a") || keys.has("arrowleft")) x -= 1;
      if (keys.has("d") || keys.has("arrowright")) x += 1;
      if (keys.has("w") || keys.has("arrowup")) y -= 1;
      if (keys.has("s") || keys.has("arrowdown")) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
  };
}
