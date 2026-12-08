// input.js — keyboard and mouse, translated into one small control state.

export function createInput(canvas) {
  const input = {
    keys: new Set(), mouseX: 900, mouseY: 424, mouseIn: false,
    passPressed: false, shootHeld: false, shootReleased: false,
    switchPressed: false, pausePressed: false, anyPressed: false,
    clicks: [],
  };
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 800,
    };
  };
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) event.preventDefault();
    if (!event.repeat) {
      input.anyPressed = true;
      if (key === "j") input.passPressed = true;
      if (key === "tab" || key === " ") input.switchPressed = true;
      if (key === "p" || key === "escape") input.pausePressed = true;
      input.clicks.push({ key });
    }
    input.keys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    input.keys.delete(key);
    if (key === "k") input.shootReleased = true;
  });
  canvas.addEventListener("mousemove", (event) => {
    const point = toGame(event);
    input.mouseX = point.x; input.mouseY = point.y; input.mouseIn = true;
  });
  canvas.addEventListener("mousedown", (event) => {
    const point = toGame(event);
    input.mouseX = point.x; input.mouseY = point.y; input.anyPressed = true;
    input.clicks.push({ x: point.x, y: point.y, button: event.button });
    if (event.button === 0) input.passPressed = true;
    if (event.button === 2) input.shootHeld = true;
  });
  window.addEventListener("mouseup", (event) => {
    if (event.button === 2 && input.shootHeld) { input.shootHeld = false; input.shootReleased = true; }
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  return input;
}

export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has("a") || input.keys.has("arrowleft")) x -= 1;
  if (input.keys.has("d") || input.keys.has("arrowright")) x += 1;
  if (input.keys.has("w") || input.keys.has("arrowup")) y -= 1;
  if (input.keys.has("s") || input.keys.has("arrowdown")) y += 1;
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length, active: x !== 0 || y !== 0 };
}

export function sprintHeld(input) {
  return input.keys.has("shift") || input.keys.has("l");
}

export function shootHeld(input) {
  return input.keys.has("k") || input.shootHeld;
}

export function clearPresses(input) {
  input.passPressed = false;
  input.shootReleased = false;
  input.switchPressed = false;
  input.pausePressed = false;
  input.anyPressed = false;
  input.clicks.length = 0;
}
