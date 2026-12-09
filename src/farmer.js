// Farmer Silas AI: balanced pursuit, clear lunge windup, out-of-breath recovery pause, and haystack search.

import { FARMER_TUNING, TURKEY_TUNING, VIEWPORT } from './config.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_CHASE = 'chase';
export const FARMER_LUNGE_WINDUP = 'windup';
export const FARMER_LUNGE = 'lunge';
export const FARMER_RECOVER = 'recover';
export const FARMER_SEARCH = 'search';
export const FARMER_BLINDED = 'blinded';

export function createFarmerPursuer() {
  return {
    x: 96,
    y: 455,
    vx: 0,
    vy: 0,
    heading: 0,
    mode: FARMER_CHASE,
    modeTimer: 0,
    lastSeenX: 420,
    lastSeenY: 455,
    searchSweepPhase: 0,
    stridePhase: 0,
    barkText: 'COME BACK, SUPPER!',
    barkTimer: 1.8,
    alertFlash: 1,
  };
}

export function resetFarmerPursuer(farmer) {
  farmer.x = 96;
  farmer.y = 455;
  farmer.vx = 0;
  farmer.vy = 0;
  farmer.heading = 0;
  farmer.mode = FARMER_CHASE;
  farmer.modeTimer = 0;
  farmer.lastSeenX = 430;
  farmer.lastSeenY = 455;
  farmer.searchSweepPhase = 0;
  farmer.stridePhase = 0;
  farmer.barkText = 'GET IN THE ROASTER!';
  farmer.barkTimer = 2.1;
  farmer.alertFlash = 1;
}

export function evaluateFarmerSightCone(farmer, turkey) {
  if (turkey.hiding) return false;
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 120) return true;
  if (dist > FARMER_TUNING.sightRange + 110) return false;
  const angleToTurkey = Math.atan2(dy, dx);
  let diff = angleToTurkey - farmer.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= FARMER_TUNING.sightHalfAngle + 0.28;
}

export function computeCorneringIntercept(farmer, turkey) {
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  const leadSeconds = Math.min(0.28, dist / 800);
  const targetX = Math.max(85, Math.min(VIEWPORT.width - 210, turkey.x + turkey.vx * leadSeconds - 34));
  const targetY = Math.max(VIEWPORT.laneTop + 34, Math.min(VIEWPORT.laneBottom - 34, turkey.y + turkey.vy * leadSeconds * 0.85));
  return { targetX, targetY, dist };
}

export function blindFarmerWithFlour(farmer) {
  farmer.mode = FARMER_BLINDED;
  farmer.modeTimer = FARMER_TUNING.stunFromFlourSec;
  farmer.barkText = 'ACH-OO! MY EYES!';
  farmer.barkTimer = 1.8;
}

export function updateFarmerChaseAndSearch(farmer, turkey, stageIndex, dt) {
  const outcome = { spottedNow: false, lunged: false, caughtHit: false, closeEscape: false };

  if (farmer.barkTimer > 0) farmer.barkTimer = Math.max(0, farmer.barkTimer - dt);
  if (farmer.alertFlash > 0) farmer.alertFlash = Math.max(0, farmer.alertFlash - dt * 1.8);

  // Feather Dash leaves Farmer Silas further behind on screen!
  if (turkey.dashTimer > 0) {
    farmer.x = Math.max(64, farmer.x - 175 * dt);
  }

  if (farmer.mode === FARMER_BLINDED) {
    farmer.modeTimer -= dt;
    farmer.x = Math.max(64, farmer.x - 115 * dt);
    farmer.heading += 5.0 * dt;
    if (farmer.modeTimer <= 0) {
      farmer.mode = FARMER_SEARCH;
      farmer.modeTimer = 1.6;
      farmer.barkText = 'WHERE DID IT GO?!';
      farmer.barkTimer = 1.3;
    }
    return outcome;
  }

  // Out-of-breath pause after missing a net lunge so juking Silas feels fair and rewarding!
  if (farmer.mode === FARMER_RECOVER) {
    farmer.modeTimer -= dt;
    farmer.x = Math.max(68, farmer.x - 85 * dt);
    farmer.vx *= 0.82;
    farmer.vy *= 0.82;
    if (farmer.modeTimer <= 0) {
      farmer.mode = turkey.hiding ? FARMER_SEARCH : FARMER_CHASE;
      farmer.modeTimer = 1.4;
    }
    return outcome;
  }

  const seesTurkey = evaluateFarmerSightCone(farmer, turkey);

  if (seesTurkey) {
    if (farmer.mode === FARMER_SEARCH || farmer.mode === FARMER_PATROL) {
      outcome.spottedNow = true;
      farmer.alertFlash = 1;
      farmer.barkText = stageIndex === 3 ? 'OVEN IS PREHEATED!' : 'THERE YOU ARE!';
      farmer.barkTimer = 1.4;
      farmer.mode = FARMER_CHASE;
    }
    farmer.lastSeenX = turkey.x;
    farmer.lastSeenY = turkey.y;
  } else if (farmer.mode === FARMER_CHASE || (turkey.hiding && farmer.mode !== FARMER_SEARCH)) {
    farmer.mode = FARMER_SEARCH;
    farmer.modeTimer = FARMER_TUNING.searchDuration;
    farmer.barkText = 'HUH? CHECK THE HAY!';
    farmer.barkTimer = 1.9;
  }

  const chaseSpeed =
    stageIndex >= 3
      ? FARMER_TUNING.kitchenFrenzySpeed
      : stageIndex === 2
        ? FARMER_TUNING.alertSpeed
        : FARMER_TUNING.baseSpeed;

  if (farmer.mode === FARMER_LUNGE_WINDUP) {
    farmer.modeTimer -= dt;
    farmer.x = Math.max(68, farmer.x - 40 * dt);
    farmer.vx *= 0.8;
    farmer.vy *= 0.8;
    if (turkey.hiding) {
      farmer.mode = FARMER_SEARCH;
      farmer.modeTimer = FARMER_TUNING.searchDuration;
    } else if (farmer.modeTimer <= 0) {
      farmer.mode = FARMER_LUNGE;
      farmer.modeTimer = FARMER_TUNING.lungeDuration;
      const aimAngle = Math.atan2(farmer.lastSeenY - farmer.y, farmer.lastSeenX - farmer.x);
      farmer.heading = aimAngle;
      farmer.vx = Math.cos(aimAngle) * FARMER_TUNING.lungeSpeed;
      farmer.vy = Math.sin(aimAngle) * FARMER_TUNING.lungeSpeed;
      outcome.lunged = true;
    }
  } else if (farmer.mode === FARMER_LUNGE) {
    farmer.modeTimer -= dt;
    farmer.x += farmer.vx * dt;
    farmer.y += farmer.vy * dt;
    if (farmer.modeTimer <= 0) {
      farmer.mode = FARMER_RECOVER;
      farmer.modeTimer = FARMER_TUNING.recoverDuration;
      farmer.barkText = 'HUFF... MISSED!';
      farmer.barkTimer = 0.95;
      if (!outcome.caughtHit) outcome.closeEscape = true;
    }
  } else if (farmer.mode === FARMER_CHASE) {
    const { targetX, targetY, dist } = computeCorneringIntercept(farmer, turkey);
    const desiredX = Math.min(turkey.x - 28, targetX);
    const angle = Math.atan2(targetY - farmer.y, desiredX - farmer.x);
    farmer.heading = angle;
    const paceFactor = dist > 520 ? 1.05 : dist < 185 ? 0.78 : 0.92;
    farmer.vx = Math.cos(angle) * chaseSpeed * paceFactor;
    farmer.vy = Math.sin(angle) * chaseSpeed * 0.86;
    farmer.x += farmer.vx * dt;
    farmer.y += farmer.vy * dt;

    if (dist <= FARMER_TUNING.lungeRange && !turkey.hiding && turkey.invulnerable <= 0) {
      farmer.mode = FARMER_LUNGE_WINDUP;
      farmer.modeTimer = FARMER_TUNING.lungeWindup;
      farmer.barkText = 'WATCH THE NET!';
      farmer.barkTimer = 0.85;
    }
  } else {
    // FARMER_SEARCH: sweep lantern sight cone around last-seen spot while drifting back slightly.
    farmer.modeTimer -= dt;
    farmer.searchSweepPhase += dt * 3.1;
    const sweepY = farmer.lastSeenY + Math.sin(farmer.searchSweepPhase) * 95;
    const targetX = Math.max(85, Math.min(340, farmer.lastSeenX - 125));
    const angle = Math.atan2(sweepY - farmer.y, targetX - farmer.x);
    farmer.heading = Math.sin(farmer.searchSweepPhase) * 0.72;
    farmer.vx = Math.cos(angle) * (chaseSpeed * 0.58);
    farmer.vy = Math.sin(angle) * (chaseSpeed * 0.68);
    farmer.x += farmer.vx * dt;
    farmer.y += farmer.vy * dt;
    if (farmer.modeTimer <= 0 && !turkey.hiding) {
      farmer.mode = FARMER_CHASE;
    }
  }

  farmer.x = Math.max(64, Math.min(VIEWPORT.width - 235, farmer.x));
  farmer.y = Math.max(VIEWPORT.laneTop + 32, Math.min(VIEWPORT.laneBottom - 32, farmer.y));
  farmer.stridePhase = (farmer.stridePhase + (Math.hypot(farmer.vx, farmer.vy) + 70) * dt * 0.034) % (Math.PI * 2);

  const hitDist = FARMER_TUNING.radius + TURKEY_TUNING.radius - 6;
  const distNow = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);
  if (!turkey.hiding && turkey.z < 18 && turkey.dashTimer <= 0 && turkey.invulnerable <= 0 && distNow <= hitDist) {
    outcome.caughtHit = true;
    farmer.x = 68;
    farmer.mode = FARMER_RECOVER;
    farmer.modeTimer = 1.35;
  }

  return outcome;
}
