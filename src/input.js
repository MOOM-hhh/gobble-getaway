// Keyboard, mouse and touch input with actions latched until the next simulation step.

import { VIEWPORT } from './config.js';

export const ACT_CONFIRM = 1;
export const ACT_JUMP = 2;
export const ACT_DASH = 4;
export const ACT_HIDE = 8;
export const ACT_PAUSE = 16;
export const ACT_MUTE = 32;
export const ACT_CLICK_PROP = 64;
export const ACT_LANG = 128;

const UP_KEYS = new Set(['ArrowUp', 'KeyW']);
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const HIDE_KEYS = new Set(['KeyE', 'KeyF', 'KeyC']);

export function createKeyboardAndMouseInput(canvas, mapClientToWorld, { touchPad, onConfirmGesture } = {}) {
  const held = { up: false, down: false, left: false, right: false, mouseSteer: false };
  const pointer = { x: VIEWPORT.width * 0.55, y: VIEWPORT.height * 0.52, active: false, clickX: 0, clickY: 0 };
  const touch = { id: null, dx: 0, dy: 0 };
  let uiActions = 0;
  let simActions = 0;

  function queueAction(action) {
    if (action & ACT_CONFIRM) onConfirmGesture?.();
    uiActions |= action & (ACT_CONFIRM | ACT_PAUSE | ACT_MUTE | ACT_LANG);
    simActions |= action & (ACT_JUMP | ACT_DASH | ACT_HIDE | ACT_CLICK_PROP);
  }

  function updatePointer(event) {
    const pt = mapClientToWorld(event.clientX, event.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.active = true;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    const keyLower = (event.key || '').toLowerCase();
    if ((code === 'Space' || code === 'Enter') && event.target instanceof HTMLButtonElement) return;
    if (UP_KEYS.has(code) || keyLower === 'w') held.up = true;
    else if (DOWN_KEYS.has(code) || keyLower === 's') held.down = true;
    else if (LEFT_KEYS.has(code) || keyLower === 'a') held.left = true;
    else if (RIGHT_KEYS.has(code) || keyLower === 'd') held.right = true;
    else if (code === 'Space') {
      if (!event.repeat) queueAction(ACT_CONFIRM | ACT_JUMP);
    } else if (code === 'Enter') {
      if (!event.repeat) queueAction(ACT_CONFIRM);
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!event.repeat) simActions |= ACT_DASH;
    } else if (HIDE_KEYS.has(code) || keyLower === 'e' || keyLower === 'f' || keyLower === 'c') {
      if (!event.repeat) simActions |= ACT_HIDE;
    } else if (code === 'KeyP' || code === 'Escape' || keyLower === 'p') {
      if (!event.repeat) uiActions |= ACT_PAUSE;
    } else if (code === 'KeyM' || keyLower === 'm') {
      if (!event.repeat) uiActions |= ACT_MUTE;
    } else if (code === 'KeyL' || keyLower === 'l') {
      if (!event.repeat) uiActions |= ACT_LANG;
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const code = event.code;
    const keyLower = (event.key || '').toLowerCase();
    if (UP_KEYS.has(code) || keyLower === 'w') held.up = false;
    else if (DOWN_KEYS.has(code) || keyLower === 's') held.down = false;
    else if (LEFT_KEYS.has(code) || keyLower === 'a') held.left = false;
    else if (RIGHT_KEYS.has(code) || keyLower === 'd') held.right = false;
  });

  window.addEventListener('blur', () => {
    held.up = false;
    held.down = false;
    held.left = false;
    held.right = false;
    held.mouseSteer = false;
    resetTouchMovement();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch') updatePointer(event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') return;
    updatePointer(event);
    pointer.clickX = pointer.x;
    pointer.clickY = pointer.y;
    if (event.button === 2) {
      simActions |= ACT_DASH;
    } else {
      queueAction(ACT_CONFIRM | ACT_CLICK_PROP | ACT_JUMP);
      held.mouseSteer = true;
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch' && event.isPrimary) queueAction(ACT_CONFIRM);
  });

  function stopMouseSteering(event) {
    if (event.pointerType !== 'touch') held.mouseSteer = false;
  }

  window.addEventListener('pointerup', stopMouseSteering);
  window.addEventListener('pointercancel', stopMouseSteering);

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  function moveThumb(x, y) {
    touchPad?.style.setProperty('--thumb-x', `${x}px`);
    touchPad?.style.setProperty('--thumb-y', `${y}px`);
  }

  function resetTouchMovement() {
    touch.id = null;
    touch.dx = 0;
    touch.dy = 0;
    moveThumb(0, 0);
  }

  function updateTouchMovement(event) {
    if (event.pointerId !== touch.id) return;
    const bounds = touchPad.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    const radius = bounds.width / 4;
    const distance = Math.hypot(x, y);
    const scale = distance > radius ? radius / distance : 1;
    moveThumb(x * scale, y * scale);
    const deadZone = 4;
    const strength = Math.min(1, Math.max(0, (distance - deadZone) / (radius - deadZone)));
    touch.dx = distance ? x / distance * strength : 0;
    touch.dy = distance ? y / distance * strength : 0;
  }

  if (touchPad) {
    function stopTouchMovement(event) {
      if (event.pointerId === touch.id) resetTouchMovement();
    }

    touchPad.addEventListener('pointerdown', (event) => {
      if (touch.id !== null || event.button !== 0) return;
      touch.id = event.pointerId;
      touchPad.setPointerCapture(event.pointerId);
      updateTouchMovement(event);
    });
    touchPad.addEventListener('pointermove', updateTouchMovement);
    touchPad.addEventListener('pointerup', stopTouchMovement);
    touchPad.addEventListener('pointercancel', stopTouchMovement);
    touchPad.addEventListener('lostpointercapture', stopTouchMovement);
  }

  function takeUiActions() {
    const out = uiActions;
    uiActions = 0;
    return out;
  }

  function clearSimActions() {
    simActions = 0;
  }

  // Only consumes simActions when consume=true (inside an actual 60Hz simulation tick!), so 144Hz/240Hz never drops E/Space/Shift!
  function readIntent(playerX, playerY, consume = true) {
    let dx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    let dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    } else if (touch.id !== null) {
      dx = touch.dx;
      dy = touch.dy;
    } else if (held.mouseSteer && pointer.active) {
      const mx = pointer.x - playerX;
      const my = pointer.y - playerY;
      const dist = Math.hypot(mx, my);
      if (dist > 16) {
        dx = mx / dist;
        dy = my / dist;
      }
    }

    let aimX = dx;
    let aimY = dy;
    if (touch.id === null && pointer.active && aimX === 0 && aimY === 0) {
      const mx = pointer.x - playerX;
      const my = pointer.y - playerY;
      const dist = Math.hypot(mx, my);
      if (dist > 8) {
        aimX = mx / dist;
        aimY = my / dist;
      }
    }
    if (aimX === 0 && aimY === 0) aimX = 1;

    const actions = consume ? simActions : 0;
    if (consume) simActions = 0;
    return {
      dx,
      dy,
      aimX,
      aimY,
      pointerX: pointer.x,
      pointerY: pointer.y,
      clickX: pointer.clickX,
      clickY: pointer.clickY,
      actions,
    };
  }

  return { readIntent, takeUiActions, clearSimActions, queueAction, resetTouchMovement, pointer };
}
