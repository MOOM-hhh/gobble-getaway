// Pippin the Plucky Turkey: full-field movement, flutter-jump, feather-dash, generous cover/prop interaction & grazing.

import { TURKEY_TUNING, VIEWPORT } from './config.js';
import { ACT_CLICK_PROP, ACT_DASH, ACT_HIDE, ACT_JUMP } from './input.js';

export function createTurkeyPlayer() {
  return {
    x: 420,
    y: 455,
    vx: 0,
    vy: 0,
    z: 0,
    jumpTimer: 0,
    jumpBoost: 1,
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    stamina: TURKEY_TUNING.staminaMax,
    lives: TURKEY_TUNING.maxLives,
    invulnerable: 0,
    hiding: false,
    hideSpotId: -1,
    nearestCoverId: -1,
    grazeCooldown: 0,
    facing: 1,
    stridePhase: 0,
    panicTimer: 0,
    callout: '',
    calloutTimer: 0,
  };
}

export function resetTurkeyPlayer(turkey) {
  turkey.x = 430;
  turkey.y = 455;
  turkey.vx = 0;
  turkey.vy = 0;
  turkey.z = 0;
  turkey.jumpTimer = 0;
  turkey.jumpBoost = 1;
  turkey.dashTimer = 0;
  turkey.dashDirX = 1;
  turkey.dashDirY = 0;
  turkey.stamina = TURKEY_TUNING.staminaMax;
  turkey.lives = TURKEY_TUNING.maxLives;
  turkey.invulnerable = 0;
  turkey.hiding = false;
  turkey.hideSpotId = -1;
  turkey.nearestCoverId = -1;
  turkey.grazeCooldown = 0;
  turkey.facing = 1;
  turkey.stridePhase = 0;
  turkey.panicTimer = 0;
  turkey.callout = 'GOBBLE! RUN!';
  turkey.calloutTimer = 1.6;
}

export function findNearestInteractiveCover(turkey, covers, maxRange = TURKEY_TUNING.interactRadius) {
  let best = null;
  let bestDist = maxRange;
  for (let i = 0; i < covers.length; i += 1) {
    const cover = covers[i];
    if (!cover.active || cover.kind === 'flour_burst' || cover.kind === 'table_flipped') continue;
    const dist = Math.hypot(turkey.x - cover.x, turkey.y - cover.y);
    if (dist <= bestDist) {
      bestDist = dist;
      best = cover;
    }
  }
  return best;
}

export function triggerFeatherDash(turkey, aimX, aimY) {
  if (turkey.dashTimer > 0 || turkey.stamina < TURKEY_TUNING.dashCost) return false;
  const len = Math.hypot(aimX, aimY) || 1;
  turkey.dashDirX = aimX / len;
  turkey.dashDirY = aimY / len;
  turkey.dashTimer = TURKEY_TUNING.dashDuration;
  turkey.stamina = Math.max(0, turkey.stamina - TURKEY_TUNING.dashCost);
  turkey.hiding = false;
  turkey.hideSpotId = -1;
  turkey.facing = turkey.dashDirX >= -0.15 ? 1 : -1;
  turkey.callout = 'FEATHER DASH!';
  turkey.calloutTimer = 0.85;
  return true;
}

export function enterHidingSpot(turkey, covers, targetCover = null) {
  if (turkey.hiding) {
    turkey.hiding = false;
    turkey.hideSpotId = -1;
    turkey.jumpTimer = TURKEY_TUNING.jumpDuration * 0.75;
    turkey.jumpBoost = 1;
    turkey.callout = 'POP OUT!';
    turkey.calloutTimer = 0.65;
    return 'pop';
  }

  const cover = targetCover || findNearestInteractiveCover(turkey, covers, TURKEY_TUNING.interactRadius);
  if (!cover) {
    turkey.callout = 'NO COVER NEARBY!';
    turkey.calloutTimer = 0.7;
    return 'miss';
  }

  turkey.z = 0;
  turkey.jumpTimer = 0;
  turkey.dashTimer = 0;

  if (cover.kind === 'flour') {
    cover.kind = 'flour_burst';
    cover.timer = 2.6;
    turkey.callout = 'FLOUR CLOUD! +150';
    turkey.calloutTimer = 1.15;
    return 'flour';
  }

  if (cover.kind === 'pumpkin') {
    turkey.x = cover.x;
    turkey.y = cover.y;
    turkey.jumpTimer = TURKEY_TUNING.jumpDuration * 1.35;
    turkey.jumpBoost = 1.65;
    turkey.stamina = Math.min(TURKEY_TUNING.staminaMax, turkey.stamina + 28);
    turkey.callout = 'PUMPKIN BOUNCE! +80';
    turkey.calloutTimer = 1.0;
    return 'bounce';
  }

  if (cover.kind === 'table' && turkey.x > cover.x + 12) {
    cover.kind = 'table_flipped';
    cover.timer = 4.0;
    turkey.callout = 'TABLE BARRICADE! +120';
    turkey.calloutTimer = 1.1;
    return 'barricade';
  }

  turkey.stamina = Math.max(turkey.stamina, 35);
  turkey.hiding = true;
  turkey.hideSpotId = cover.id;
  turkey.x = cover.x;
  turkey.y = cover.y;
  turkey.callout = 'HIDDEN!';
  turkey.calloutTimer = 1.1;
  return 'hide';
}

export function updateTurkeyMovement(turkey, intent, covers, deltaScrollPx, dt) {
  const events = { jumped: false, dashed: false, hid: false, flourBurst: false, bounced: false, barricade: false };

  if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  if (turkey.grazeCooldown > 0) turkey.grazeCooldown = Math.max(0, turkey.grazeCooldown - dt);
  if (turkey.panicTimer > 0) turkey.panicTimer = Math.max(0, turkey.panicTimer - dt);
  if (turkey.calloutTimer > 0) turkey.calloutTimer = Math.max(0, turkey.calloutTimer - dt);

  const nearest = findNearestInteractiveCover(turkey, covers, TURKEY_TUNING.interactRadius);
  turkey.nearestCoverId = nearest ? nearest.id : -1;

  // Check direct click on a nearby interactive prop OR pressing E/F/C!
  let clickedCover = null;
  if ((intent.actions & ACT_CLICK_PROP) && nearest) {
    const clickDist = Math.hypot((intent.clickX ?? -999) - nearest.x, (intent.clickY ?? -999) - nearest.y);
    if (clickDist <= nearest.radius + 36) clickedCover = nearest;
  }

  if ((intent.actions & ACT_HIDE) || clickedCover) {
    const hideResult = enterHidingSpot(turkey, covers, clickedCover);
    if (hideResult === 'hide') events.hid = true;
    else if (hideResult === 'flour') events.flourBurst = true;
    else if (hideResult === 'bounce') events.bounced = true;
    else if (hideResult === 'barricade') events.barricade = true;
    if (clickedCover) intent.actions &= ~ACT_JUMP;
  }

  if ((intent.actions & ACT_DASH) && triggerFeatherDash(turkey, intent.aimX, intent.aimY)) {
    events.dashed = true;
  }

  if ((intent.actions & ACT_JUMP) && turkey.jumpTimer <= 0 && !turkey.hiding) {
    turkey.jumpTimer = TURKEY_TUNING.jumpDuration;
    turkey.jumpBoost = 1;
    events.jumped = true;
  }

  if (turkey.hiding) {
    let hostCover = null;
    for (let i = 0; i < covers.length; i += 1) {
      if (covers[i].active && covers[i].id === turkey.hideSpotId) {
        hostCover = covers[i];
        break;
      }
    }
    turkey.stamina = Math.max(0, turkey.stamina - TURKEY_TUNING.hideDrainPerSec * dt);
    // Stay hidden even if WASD was still held when diving in; exit via E, Space, Shift, or steering after 0.75s!
    const wantsPopOut =
      (intent.actions & ACT_JUMP) !== 0 ||
      (Math.hypot(intent.dx, intent.dy) > 0.65 && turkey.calloutTimer < 0.35);
    if (!hostCover || turkey.stamina <= 1 || wantsPopOut) {
      turkey.hiding = false;
      turkey.hideSpotId = -1;
    } else {
      turkey.x = hostCover.x;
      turkey.y = hostCover.y;
      turkey.vx = -deltaScrollPx / Math.max(dt, 0.001);
      turkey.vy = 0;
      return events;
    }
  }

  turkey.stamina = Math.min(TURKEY_TUNING.staminaMax, turkey.stamina + TURKEY_TUNING.staminaRegen * dt);

  if (turkey.jumpTimer > 0) {
    const totalDur = TURKEY_TUNING.jumpDuration * (turkey.jumpBoost > 1 ? 1.35 : 1);
    turkey.jumpTimer = Math.max(0, turkey.jumpTimer - dt);
    const progress = 1 - Math.min(1, turkey.jumpTimer / totalDur);
    turkey.z = Math.sin(progress * Math.PI) * TURKEY_TUNING.jumpPeakHeight * turkey.jumpBoost;
    if (turkey.jumpTimer <= 0) turkey.jumpBoost = 1;
  } else {
    turkey.z = 0;
  }

  if (turkey.dashTimer > 0) {
    turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);
    turkey.vx = turkey.dashDirX * TURKEY_TUNING.dashSpeed;
    turkey.vy = turkey.dashDirY * TURKEY_TUNING.dashSpeed;
  } else {
    turkey.vx = intent.dx * TURKEY_TUNING.moveSpeed;
    turkey.vy = intent.dy * TURKEY_TUNING.moveSpeed;
    if (Math.abs(intent.dx) > 0.12) turkey.facing = intent.dx > 0 ? 1 : -1;
    else turkey.facing = 1;
  }

  turkey.x += turkey.vx * dt;
  turkey.y += turkey.vy * dt;

  // Generous full-screen playable area!
  const minX = 82;
  const maxX = VIEWPORT.width - 78;
  const minY = VIEWPORT.laneTop + 36;
  const maxY = VIEWPORT.laneBottom - 26;
  turkey.x = Math.max(minX, Math.min(maxX, turkey.x));
  turkey.y = Math.max(minY, Math.min(maxY, turkey.y));

  const moveMag = Math.hypot(turkey.vx, turkey.vy) + 150;
  turkey.stridePhase = (turkey.stridePhase + moveMag * dt * 0.04) % (Math.PI * 2);

  return events;
}

export function resolveCloseCallGrazing(turkey, dangerX, dangerY, dangerRadius) {
  if (turkey.grazeCooldown > 0 || turkey.invulnerable > 0 || turkey.hiding) return false;
  const dist = Math.hypot(turkey.x - dangerX, turkey.y - dangerY);
  const hitDist = TURKEY_TUNING.radius + dangerRadius;
  if (dist > hitDist && dist <= hitDist + TURKEY_TUNING.grazeMargin) {
    turkey.grazeCooldown = TURKEY_TUNING.grazeCooldown;
    turkey.stamina = Math.min(TURKEY_TUNING.staminaMax, turkey.stamina + 18);
    turkey.callout = 'CLOSE SHAVE! +50';
    turkey.calloutTimer = 0.9;
    return true;
  }
  return false;
}
