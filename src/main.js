// Bootstraps Gobble Getaway, fixed-step 60 FPS game loop, viewport scaler, audio triggers & ?shot= staging.

import {
  drawBlazingOven,
  drawFarmerSilas,
  drawFeatherParticles,
  drawGleamingCarvingKnife,
  drawHarvestPickup,
  drawHaystackAndKitchenCover,
  drawPluckyTurkey,
  drawStageBackdrop,
} from './art.js';
import { createThanksgivingSoundEngine } from './audio.js';
import { FIXED_STEP, STORAGE_KEY, VIEWPORT } from './config.js';
import {
  drawComicCallouts,
  drawEscapeOrCaughtEndScreen,
  drawGameplayHud,
  drawPauseOverlay,
  drawTitleScreen,
  SCREEN_END,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './hud.js';
import {
  ACT_CONFIRM,
  ACT_DASH,
  ACT_HIDE,
  ACT_JUMP,
  ACT_LANG,
  ACT_MUTE,
  ACT_PAUSE,
  createKeyboardAndMouseInput,
} from './input.js';
import { createSeededRng } from './random.js';
import { stageShowcaseScene } from './shots.js';
import {
  createEscapeWorld,
  EVT_CAUGHT,
  EVT_DASH,
  EVT_ESCAPED,
  EVT_GRAZE,
  EVT_HIT,
  EVT_JUMP,
  EVT_KNIFE,
  EVT_OVEN,
  EVT_PICKUP,
  EVT_SPOTTED,
} from './world.js';

const MAX_FRAME_DELTA = 0.25;

function loadBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(STORAGE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Private browsing or sandboxed context without storage
  }
}

function createViewportRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    view.dpr = dpr;
    view.scale = Math.min(width / VIEWPORT.width, height / VIEWPORT.height);
    view.offsetX = (width - VIEWPORT.width * view.scale) * 0.5;
    view.offsetY = (height - VIEWPORT.height * view.scale) * 0.5;
  }

  function mapClientToWorld(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    const px = (clientX - bounds.left) * view.dpr;
    const py = (clientY - bounds.top) * view.dpr;
    return {
      x: Math.max(0, Math.min(VIEWPORT.width, (px - view.offsetX) / view.scale)),
      y: Math.max(0, Math.min(VIEWPORT.height, (py - view.offsetY) / view.scale)),
    };
  }

  function renderFrame(state, screen, bestScore, muted, lang = 'en', isTouch = false) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#140b06';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0 && screen === SCREEN_PLAY) {
      shakeX = Math.sin(state.elapsed * 55) * 6 * state.shakeTimer;
      shakeY = Math.cos(state.elapsed * 48) * 5 * state.shakeTimer;
    }

    ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX + shakeX, view.offsetY + shakeY);

    drawStageBackdrop(ctx, state);

    // Draw covers, pickups, ovens, actors, and knives sorted cleanly
    const { hazards, turkey, farmer } = state;
    for (let i = 0; i < hazards.covers.length; i += 1) {
      const c = hazards.covers[i];
      drawHaystackAndKitchenCover(
        ctx,
        c,
        turkey.hiding && turkey.hideSpotId === c.id,
        !turkey.hiding && turkey.nearestCoverId === c.id,
        lang,
      );
    }
    for (let i = 0; i < hazards.pickups.length; i += 1) {
      drawHarvestPickup(ctx, hazards.pickups[i]);
    }
    for (let i = 0; i < hazards.ovens.length; i += 1) {
      drawBlazingOven(ctx, hazards.ovens[i]);
    }

    drawFarmerSilas(ctx, farmer);
    drawPluckyTurkey(ctx, turkey);

    for (let i = 0; i < hazards.knives.length; i += 1) {
      drawGleamingCarvingKnife(ctx, hazards.knives[i]);
    }
    drawFeatherParticles(ctx, hazards.feathers);

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawComicCallouts(ctx, state, lang);
      drawGameplayHud(ctx, state, bestScore, muted, lang, isTouch);
    }
    if (screen === SCREEN_TITLE) drawTitleScreen(ctx, bestScore, lang, isTouch);
    else if (screen === SCREEN_PAUSED) drawPauseOverlay(ctx, lang, isTouch);
    else if (screen === SCREEN_END) {
      drawGameplayHud(ctx, state, bestScore, muted, lang, isTouch);
      drawEscapeOrCaughtEndScreen(ctx, state, bestScore, lang, isTouch);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  return { renderFrame, mapClientToWorld };
}

function createTouchControls(controls, queueAction, getScreen) {
  const media = window.matchMedia('(any-pointer: coarse), (pointer: coarse)');
  const hint = controls.querySelector('#touch-hint');
  const buttons = new Map(
    Array.from(controls.querySelectorAll('[data-action]'), (button) => [button.dataset.action, button]),
  );
  const actionBits = { jump: ACT_JUMP, dash: ACT_DASH, interact: ACT_HIDE, mute: ACT_MUTE, language: ACT_LANG };

  function setVisibility() {
    controls.hidden = !media.matches;
  }

  setVisibility();
  media.addEventListener('change', setVisibility);
  buttons.get('primary').addEventListener('click', () => {
    queueAction(getScreen() === SCREEN_PLAY ? ACT_PAUSE : ACT_CONFIRM);
  });
  for (const [name, action] of Object.entries(actionBits)) {
    buttons.get(name).addEventListener('click', () => queueAction(action));
  }

  let lastScreen;
  let lastLanguage;
  let lastMuted;

  function update(screen, language, muted) {
    if (screen === lastScreen && language === lastLanguage && muted === lastMuted) return;
    lastScreen = screen;
    lastLanguage = language;
    lastMuted = muted;

    const zh = language === 'zh';
    const primary = zh
      ? { [SCREEN_TITLE]: '开始', [SCREEN_PLAY]: '暂停', [SCREEN_PAUSED]: '继续', [SCREEN_END]: '重玩' }
      : { [SCREEN_TITLE]: 'Start', [SCREEN_PLAY]: 'Pause', [SCREEN_PAUSED]: 'Resume', [SCREEN_END]: 'Retry' };
    controls.setAttribute('aria-label', zh ? '触屏操作' : 'Touch controls');
    hint.textContent = zh ? '拖动摇杆移动。横屏可获得更大的游戏画面。' : 'Drag the pad to steer. Rotate for a larger view.';
    buttons.get('primary').textContent = primary[screen];
    buttons.get('jump').textContent = zh ? '跳跃' : 'Jump';
    buttons.get('dash').textContent = zh ? '冲刺' : 'Dash';
    buttons.get('interact').textContent = zh ? '互动' : 'Interact';
    buttons.get('mute').textContent = zh ? '静音' : 'Mute';
    buttons.get('mute').setAttribute('aria-pressed', String(muted));
    buttons.get('language').textContent = zh ? 'EN' : '中文';
    buttons.get('language').setAttribute('aria-label', zh ? 'Switch to English' : '切换到中文');
    for (const name of ['jump', 'dash', 'interact']) buttons.get(name).disabled = screen !== SCREEN_PLAY;
  }

  return { update, isVisible: () => !controls.hidden };
}

export function stageDeterministicScreenshot(shotName, world, viewport) {
  const staged = stageShowcaseScene(shotName, world);
  viewport.renderFrame(world.state, staged.screen, staged.best, false);
  let framesPainted = 1;
  function paintPass() {
    viewport.renderFrame(world.state, staged.screen, staged.best, false);
    framesPainted += 1;
    if (framesPainted < 3) requestAnimationFrame(paintPass);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintPass);
}

export function runFixedStepLoop(world, viewport, statusNode) {
  const sound = createThanksgivingSoundEngine();
  const canvas = document.getElementById('escape-canvas');
  const input = createKeyboardAndMouseInput(canvas, viewport.mapClientToWorld, {
    touchPad: document.getElementById('touch-move'),
    onConfirmGesture: sound.ensureContext,
  });
  const defaultZh = /^zh/i.test(navigator.language || '');
  let lang = defaultZh ? 'zh' : 'en';
  let screen = SCREEN_TITLE;
  let bestScore = loadBestScore();
  let accumulator = 0;
  let lastNow = performance.now();
  const touchControls = createTouchControls(document.getElementById('touch-controls'), input.queueAction, () => screen);

  // Allow clicking top-right [L] language and [M] sound pills directly on HUD!
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'touch' || touchControls.isVisible()) return;
    const pt = viewport.mapClientToWorld(ev.clientX, ev.clientY);
    if (pt.y >= 10 && pt.y <= 52) {
      if (pt.x >= 1084 && pt.x <= 1174) {
        lang = lang === 'zh' ? 'en' : 'zh';
        ev.stopImmediatePropagation();
      } else if (pt.x >= 1176 && pt.x <= 1270) {
        sound.toggleMute();
        ev.stopImmediatePropagation();
      }
    }
  }, true);

  function announce(msg) {
    if (statusNode) statusNode.textContent = msg;
  }

  function startNewEscape() {
    sound.ensureContext();
    sound.playTurkeyGobble(true);
    world.resetEscapeRun();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Escape started! Outrun Farmer Silas across 1200 meters to Maple Woods.');
  }

  function finishRun() {
    screen = SCREEN_END;
    input.resetTouchMovement();
    if (world.state.score > bestScore) {
      bestScore = world.state.score;
      saveBestScore(bestScore);
    }
    if (world.state.outcome === 'escaped') {
      sound.playVictoryFanfare();
      announce(`Escaped to Maple Woods! Final score ${world.state.score}.`);
    } else {
      sound.playCaughtThud();
      announce(`Caught! Final score ${world.state.score}. Press Space or click to restart.`);
    }
  }

  function playSimulationEvents(flags) {
    if (flags & (EVT_JUMP | EVT_DASH)) sound.playTurkeyGobble( Boolean(flags & EVT_DASH) );
    if (flags & EVT_PICKUP) sound.playPickupChime();
    if (flags & EVT_GRAZE) sound.playPickupChime();
    if (flags & EVT_SPOTTED) sound.playFarmerAlertHorn();
    if (flags & EVT_KNIFE) sound.playKnifeWhoosh();
    if (flags & EVT_OVEN) sound.playOvenSizzle();
    if (flags & EVT_HIT && !(flags & EVT_CAUGHT)) sound.playCaughtThud();
    if (flags & (EVT_CAUGHT | EVT_ESCAPED)) finishRun();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastNow) / 1000, MAX_FRAME_DELTA);
    lastNow = now;
    accumulator += dt;

    const uiActions = input.takeUiActions();
    if (uiActions & ACT_MUTE) sound.toggleMute();
    if (uiActions & ACT_LANG) lang = lang === 'zh' ? 'en' : 'zh';

    if ((uiActions & ACT_CONFIRM) && (screen === SCREEN_TITLE || screen === SCREEN_END)) {
      input.clearSimActions();
      startNewEscape();
    } else if ((uiActions & ACT_PAUSE) && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      input.resetTouchMovement();
      announce('Game paused.');
    } else if ((uiActions & (ACT_PAUSE | ACT_CONFIRM)) && screen === SCREEN_PAUSED) {
      input.clearSimActions();
      screen = SCREEN_PLAY;
      announce('Resumed escape.');
    }

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= FIXED_STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        const stepIntent = input.readIntent(world.state.turkey.x, world.state.turkey.y, screen === SCREEN_PLAY);
        const flags = world.stepEscapeSimulation(FIXED_STEP, stepIntent, screen === SCREEN_TITLE);
        if (screen === SCREEN_PLAY) {
          playSimulationEvents(flags);
          sound.updateBanjoKitchenMusic(FIXED_STEP, world.state.stageIndex, true);
        }
        accumulator -= FIXED_STEP;
      }
    } else {
      accumulator = 0;
    }

    const muted = sound.isMuted();
    if (document.documentElement.lang !== lang) document.documentElement.lang = lang;
    touchControls.update(screen, lang, muted);
    viewport.renderFrame(world.state, screen, bestScore, muted, lang, touchControls.isVisible());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      input.resetTouchMovement();
      announce('Game paused.');
    }
  });

  announce('Gobble Getaway ready. Press Space or click to start.');
  requestAnimationFrame(frame);
}

export function bootTurkeyEscapeGame() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedRaw = Number.parseInt(params.get('seed') ?? '', 10);
  const seed = Number.isInteger(seedRaw) ? seedRaw : Math.floor(Math.random() * 4294967296);

  const canvas = document.getElementById('escape-canvas');
  const statusNode = document.getElementById('sr-status');
  const world = createEscapeWorld(createSeededRng(seed));
  const viewport = createViewportRenderer(canvas);

  if (shot) stageDeterministicScreenshot(shot, world, viewport);
  else runFixedStepLoop(world, viewport, statusNode);
}

bootTurkeyEscapeGame();
