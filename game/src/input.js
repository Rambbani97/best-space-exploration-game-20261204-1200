// Keyboard and mouse input for Nusantara Drift. The module only records
// what the pilot is doing; the game loop decides what it means.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    waypoint: null,
    firstGesture: false,
  };

  function markGesture() {
    input.firstGesture = true;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
    markGesture();
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clickX = event.clientX - rect.left;
    input.mouse.clickY = event.clientY - rect.top;
    input.mouse.clicked = true;
    markGesture();
  });

  return input;
}

export function isDown(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

// True once for the frame the key went down; the loop clears it.
export function wasPressed(input, ...codes) {
  return codes.some((code) => input.pressed.has(code));
}

export function endFrameInput(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}

export function thrustHeld(input) {
  return isDown(input, 'ArrowUp', 'KeyW');
}

export function turnHeld(input) {
  if (isDown(input, 'ArrowLeft', 'KeyA')) return -1;
  if (isDown(input, 'ArrowRight', 'KeyD')) return 1;
  return 0;
}

export function brakeHeld(input) {
  return isDown(input, 'Space');
}

export function scanHeld(input) {
  return isDown(input, 'KeyE');
}
