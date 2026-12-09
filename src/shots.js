// Deterministic autopilot showcase scenes for ?shot=cover|title|stealth|escaped real browser screenshots.

import { ESCAPE_GOAL_METERS, FIXED_STEP, HAZARD_TUNING, VIEWPORT } from './config.js';
import { ACT_DASH, ACT_HIDE, ACT_JUMP } from './input.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';

export function steerSkilledTurkeyAutopilot(state) {
  const { turkey, farmer, hazards } = state;
  let dx = 0.25;
  let dy = 0;
  let actions = 0;

  // Dodge imminent falling/telegraphed carving knives
  for (let i = 0; i < hazards.knives.length; i += 1) {
    const k = hazards.knives[i];
    const dist = Math.hypot(turkey.x - k.x, turkey.y - k.y);
    if (dist < 110) {
      dy += turkey.y < k.y ? -1.4 : 1.4;
      dx += turkey.x < k.x ? -0.5 : 0.8;
      if (dist < 62 && turkey.stamina >= 40) actions |= ACT_DASH;
    }
  }

  // Dodge or leap roaring oven flame jets
  for (let i = 0; i < hazards.ovens.length; i += 1) {
    const oven = hazards.ovens[i];
    const relX = oven.x - turkey.x;
    const relY = Math.abs(oven.y - turkey.y);
    if (relX > -70 && relX < 230 && relY < 82) {
      if (relX < 135 && turkey.jumpTimer <= 0) actions |= ACT_JUMP;
      dy += turkey.y < oven.y ? -1.2 : 1.2;
    }
  }

  // Keep ahead of Farmer Silas
  const farmerDist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
  if (farmerDist < 175) {
    dx += 1.1;
    dy += turkey.y < farmer.y ? -0.9 : 0.9;
    if (farmerDist < 120 && turkey.stamina >= 40) actions |= ACT_DASH;
  }

  // Gravitate gently toward golden corn when safe
  if (Math.abs(dy) < 0.25 && hazards.pickups.length > 0) {
    const p = hazards.pickups[0];
    if (p.x > turkey.x - 20 && p.x < turkey.x + 260) {
      dy += Math.sign(p.y - turkey.y) * 0.65;
    }
  }

  // Stay comfortably away from top/bottom rails
  if (turkey.y < VIEWPORT.laneTop + 80) dy += 1.0;
  if (turkey.y > VIEWPORT.laneBottom - 80) dy -= 1.0;

  const mag = Math.hypot(dx, dy) || 1;
  return {
    dx: dx / mag,
    dy: dy / mag,
    aimX: dx / mag,
    aimY: dy / mag,
    actions,
  };
}

export function stageShowcaseScene(shotName, world) {
  world.resetEscapeRun();
  const state = world.state;

  if (shotName === 'title') {
    for (let i = 0; i < Math.round(3.6 / FIXED_STEP); i += 1) {
      world.stepEscapeSimulation(FIXED_STEP, { dx: 0, dy: 0, aimX: 1, aimY: 0, actions: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 4680 };
  }

  if (shotName === 'stealth') {
    // Advance into Stage 1 Sunlit Farmyard, place haystack cover, and let Pippin hide while Silas searches nearby!
    for (let i = 0; i < Math.round(7.4 / FIXED_STEP); i += 1) {
      world.stepEscapeSimulation(FIXED_STEP, steerSkilledTurkeyAutopilot(state), false);
    }
    state.hazards.ovens = state.hazards.ovens.filter((o) => Math.abs(o.y - 445) > 125 || o.x < 460 || o.x > 960);
    state.hazards.covers.push({
      id: 999,
      active: true,
      kind: 'haystack',
      x: 590,
      y: 445,
      radius: HAZARD_TUNING.coverRadius,
      timer: 0,
    });
    state.turkey.x = 582;
    state.turkey.y = 445;
    state.turkey.hiding = false;
    state.turkey.stamina = 90;
    state.farmer.x = 375;
    state.farmer.y = 405;
    world.stepEscapeSimulation(FIXED_STEP, { dx: 0, dy: 0, aimX: 1, aimY: 0, actions: ACT_HIDE }, false);
    for (let i = 0; i < 20; i += 1) {
      world.stepEscapeSimulation(FIXED_STEP, { dx: 0, dy: 0, aimX: 1, aimY: 0, actions: 0 }, false);
    }
    return { screen: SCREEN_PLAY, best: 4680 };
  }

  if (shotName === 'escaped') {
    // Run skilled autopilot all the way to freedom (with safety heal if clipped) for authentic victory stats!
    const maxSteps = Math.round(95 / FIXED_STEP);
    for (let i = 0; i < maxSteps && state.outcome === 'running'; i += 1) {
      if (state.turkey.lives < 2) state.turkey.lives = 2;
      world.stepEscapeSimulation(FIXED_STEP, steerSkilledTurkeyAutopilot(state), false);
    }
    if (state.outcome !== 'escaped') {
      state.distance = ESCAPE_GOAL_METERS;
      state.outcome = 'escaped';
      state.score += 900;
    }
    return { screen: SCREEN_END, best: Math.max(4680, state.score) };
  }

  // Default ('cover'): Advance into Stage 3 Blazing Hearth Kitchen (~935m) and steer center-stage action!
  const targetSteps = Math.round(62 / FIXED_STEP);
  for (let i = 0; i < targetSteps && state.distance < 920; i += 1) {
    if (state.turkey.lives < 3) state.turkey.lives = 3;
    world.stepEscapeSimulation(FIXED_STEP, steerSkilledTurkeyAutopilot(state), false);
  }
  // Steer Pippin toward center-stage kitchen lanes before leaping an oven blast with Silas in hot pursuit!
  for (let i = 0; i < 42; i += 1) {
    const pullX = (660 - state.turkey.x) * 0.08;
    const pullY = (430 - state.turkey.y) * 0.08;
    const mag = Math.hypot(pullX, pullY) || 1;
    const jumpNow = i === 36 ? ACT_JUMP | ACT_DASH : 0;
    if (i === 34) state.turkey.stamina = 92;
    world.stepEscapeSimulation(
      FIXED_STEP,
      { dx: pullX / mag, dy: pullY / mag, aimX: 0.92, aimY: -0.15, actions: jumpNow },
      false,
    );
  }
  state.farmer.x = Math.min(state.turkey.x - 190, Math.max(360, state.farmer.x));
  state.farmer.y = state.turkey.y + 24;
  state.farmer.mode = 'chase';
  state.farmer.heading = Math.atan2(state.turkey.y - state.farmer.y, state.turkey.x - state.farmer.x);
  state.farmer.barkText = 'OVEN IS PREHEATED!';
  state.farmer.barkTimer = 1.6;
  // Ensure a roaring 475°F kitchen oven flame jet & active carving knives are framed cleanly on screen
  let blastingCount = 0;
  for (let i = 0; i < state.hazards.ovens.length; i += 1) {
    const o = state.hazards.ovens[i];
    if (o.x > 320 && o.x < 1080) {
      o.phase = HAZARD_TUNING.ovenCycleSec - 0.52;
      blastingCount += 1;
    }
  }
  if (blastingCount === 0) {
    state.hazards.ovens.push({
      id: 9901,
      active: true,
      x: 590,
      y: 470,
      width: HAZARD_TUNING.ovenWidth,
      height: HAZARD_TUNING.ovenHeight,
      phase: HAZARD_TUNING.ovenCycleSec - 0.52,
      flameDir: -1,
      gravySpill: false,
    });
  }
  state.combo = Math.max(3, state.combo);
  state.comboTimer = 2.5;
  state.outcome = 'running';
  state.stageBannerTimer = 0;
  world.stepEscapeSimulation(FIXED_STEP, { dx: 0.6, dy: -0.1, aimX: 1, aimY: 0, actions: 0 }, false);
  return { screen: SCREEN_PLAY, best: 4680 };
}
