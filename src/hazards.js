// Thanksgiving hazards & stage props: carving knives, blazing roasting ovens, haystacks/flour sacks, and corn pickups.

import { HAZARD_TUNING, TURKEY_TUNING, VIEWPORT } from './config.js';
import { jitterRange } from './random.js';
import { resolveCloseCallGrazing } from './turkey.js';

export function createHazardManager() {
  return {
    nextId: 1,
    knives: [],
    ovens: [],
    covers: [],
    pickups: [],
    feathers: [],
    knifeTimer: 0.75,
    ovenTimer: 1.5,
    coverTimer: 1.1,
    pickupTimer: 0.6,
  };
}

export function resetHazardManager(hazards, rng) {
  hazards.nextId = 1;
  hazards.knives.length = 0;
  hazards.ovens.length = 0;
  hazards.covers.length = 0;
  hazards.pickups.length = 0;
  hazards.feathers.length = 0;
  hazards.knifeTimer = 0.55;
  hazards.ovenTimer = 1.2;
  hazards.coverTimer = 0.9;
  hazards.pickupTimer = 0.45;

  // Pre-seed starting interactive props & pickups across distinct lanes (never blocking oven flames!)
  hazards.ovens.push({
    id: hazards.nextId++,
    active: true,
    x: 940,
    y: 430,
    width: HAZARD_TUNING.ovenWidth,
    height: HAZARD_TUNING.ovenHeight,
    phase: HAZARD_TUNING.ovenCycleSec - 0.55,
    flameDir: -1,
    gravySpill: false,
  });
  hazards.covers.push(
    { id: hazards.nextId++, active: true, kind: 'haystack', x: 540, y: 265, radius: HAZARD_TUNING.coverRadius, timer: 0 },
    { id: hazards.nextId++, active: true, kind: 'pumpkin', x: 735, y: 615, radius: 36, timer: 0 },
    { id: hazards.nextId++, active: true, kind: 'flour', x: 1085, y: 255, radius: 38, timer: 0 },
    { id: hazards.nextId++, active: true, kind: 'haystack', x: 1175, y: 615, radius: HAZARD_TUNING.coverRadius, timer: 0 },
  );
  for (let i = 0; i < 4; i += 1) {
    hazards.pickups.push({
      active: true,
      kind: i === 2 ? 'cranberry' : 'corn',
      x: 560 + i * 155,
      y: 250 + ((i * 137) % 390),
      bob: rng() * Math.PI * 2,
    });
  }
}

export function burstFeatherParticles(hazards, rng, x, y, count, paletteColors) {
  for (let i = 0; i < count; i += 1) {
    if (hazards.feathers.length >= 90) hazards.feathers.shift();
    const angle = rng() * Math.PI * 2;
    const speed = jitterRange(rng, 65, 250);
    hazards.feathers.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      rot: rng() * Math.PI * 2,
      vrot: jitterRange(rng, -7, 7),
      life: jitterRange(rng, 0.45, 0.95),
      maxLife: 0.95,
      color: paletteColors[i % paletteColors.length],
    });
  }
}

function isCoverInOvenFlameCorridor(coverX, coverY, oven) {
  const flameLeft = oven.x - oven.width * 0.5 - HAZARD_TUNING.flameReach - 85;
  const bodyRight = oven.x + oven.width * 0.5 + 80;
  return coverX >= flameLeft && coverX <= bodyRight && Math.abs(coverY - oven.y) < 116;
}

export function spawnCarvingKnifeVolley(hazards, rng, turkey, stageIndex) {
  const count = stageIndex >= 3 ? 2 : stageIndex === 2 && rng() < 0.45 ? 2 : 1;
  for (let i = 0; i < count; i += 1) {
    const aimAheadX = turkey.x + turkey.vx * 0.28 + jitterRange(rng, -70, 145) + i * 95;
    const aimAheadY = turkey.y + turkey.vy * 0.25 + jitterRange(rng, -85, 85);
    const x = Math.max(250, Math.min(VIEWPORT.width - 90, aimAheadX));
    let y = Math.max(VIEWPORT.laneTop + 38, Math.min(VIEWPORT.laneBottom - 38, aimAheadY));
    // Avoid dropping knives right on top of a hiding cover
    for (let c = 0; c < hazards.covers.length; c += 1) {
      const cov = hazards.covers[c];
      if (Math.hypot(x - cov.x, y - cov.y) < cov.radius + 36) {
        y = cov.y > (VIEWPORT.laneTop + VIEWPORT.laneBottom) * 0.5 ? cov.y - 88 : cov.y + 88;
        y = Math.max(VIEWPORT.laneTop + 38, Math.min(VIEWPORT.laneBottom - 38, y));
      }
    }
    hazards.knives.push({
      id: hazards.nextId++,
      active: true,
      kind: stageIndex === 2 && i === 1 ? 'cleaver' : 'carving_knife',
      x,
      y,
      state: 'telegraph',
      timer: HAZARD_TUNING.knifeTelegraphSec,
      angle: jitterRange(rng, -0.32, 0.32),
      grazed: false,
    });
  }
}

export function spawnRoastingOvenTrap(hazards, rng, stageIndex) {
  const ovenX = VIEWPORT.width + 95;
  let chosenY = null;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const candidateY = jitterRange(rng, VIEWPORT.laneTop + 66, VIEWPORT.laneBottom - 66);
    const pseudoOven = { x: ovenX, y: candidateY, width: HAZARD_TUNING.ovenWidth };
    const hitsCover = hazards.covers.some((c) => c.active && isCoverInOvenFlameCorridor(c.x, c.y, pseudoOven));
    const hitsOven = hazards.ovens.some(
      (o) => Math.abs(o.x - ovenX) < 230 && Math.abs(o.y - candidateY) < 135,
    );
    if (!hitsCover && !hitsOven) {
      chosenY = candidateY;
      break;
    }
  }
  if (chosenY === null) return;

  hazards.ovens.push({
    id: hazards.nextId++,
    active: true,
    x: ovenX,
    y: chosenY,
    width: HAZARD_TUNING.ovenWidth,
    height: HAZARD_TUNING.ovenHeight,
    phase: rng() * HAZARD_TUNING.ovenCycleSec,
    flameDir: -1,
    gravySpill: stageIndex >= 2 && rng() < 0.45,
  });
}

export function spawnHidingCoverAndCorn(hazards, rng, stageIndex) {
  const roll = rng();
  let kind = 'haystack';
  if (roll < 0.24) kind = 'pumpkin';
  else if (roll < 0.50) kind = 'flour';
  else if (stageIndex >= 2 && roll < 0.78) kind = 'table';

  const coverX = VIEWPORT.width + 75;
  let chosenY = null;
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const candidateY = jitterRange(rng, VIEWPORT.laneTop + 56, VIEWPORT.laneBottom - 56);
    const inFlame = hazards.ovens.some((o) => isCoverInOvenFlameCorridor(coverX, candidateY, o));
    const nearCover = hazards.covers.some(
      (c) => c.active && Math.hypot(c.x - coverX, c.y - candidateY) < 125,
    );
    if (!inFlame && !nearCover) {
      chosenY = candidateY;
      break;
    }
  }
  if (chosenY === null) return;

  hazards.covers.push({
    id: hazards.nextId++,
    active: true,
    kind,
    x: coverX,
    y: chosenY,
    radius: kind === 'pumpkin' ? 36 : HAZARD_TUNING.coverRadius,
    timer: 0,
  });
}

export function spawnHarvestPickup(hazards, rng) {
  const isCranberry = rng() < 0.26;
  const px = VIEWPORT.width + 48;
  let py = jitterRange(rng, VIEWPORT.laneTop + 42, VIEWPORT.laneBottom - 42);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const insideOven = hazards.ovens.some(
      (o) => Math.abs(px - o.x) < o.width * 0.7 && Math.abs(py - o.y) < o.height * 0.75,
    );
    if (!insideOven) break;
    py = jitterRange(rng, VIEWPORT.laneTop + 42, VIEWPORT.laneBottom - 42);
  }
  hazards.pickups.push({
    active: true,
    kind: isCranberry ? 'cranberry' : 'corn',
    x: px,
    y: py,
    bob: rng() * Math.PI * 2,
  });
}

export function updateStageHazards(hazards, rng, turkey, stage, deltaScrollPx, dt, harmless) {
  const result = {
    hitByKnife: false,
    hitByOven: false,
    knivesDodged: 0,
    closeShaves: 0,
    cornCollected: 0,
    cranberryCollected: 0,
    knifeStruck: false,
    ovenRoared: false,
  };

  hazards.knifeTimer -= dt;
  if (hazards.knifeTimer <= 0) {
    spawnCarvingKnifeVolley(hazards, rng, turkey, stage.index);
    hazards.knifeTimer = stage.knifeInterval * jitterRange(rng, 0.82, 1.18);
  }

  hazards.ovenTimer -= dt;
  if (hazards.ovenTimer <= 0) {
    spawnRoastingOvenTrap(hazards, rng, stage.index);
    hazards.ovenTimer = stage.ovenInterval * jitterRange(rng, 0.85, 1.2);
  }

  hazards.coverTimer -= dt;
  if (hazards.coverTimer <= 0) {
    spawnHidingCoverAndCorn(hazards, rng, stage.index);
    hazards.coverTimer = stage.coverInterval * jitterRange(rng, 0.85, 1.2);
  }

  hazards.pickupTimer -= dt;
  if (hazards.pickupTimer <= 0) {
    spawnHarvestPickup(hazards, rng);
    hazards.pickupTimer = stage.pickupInterval * jitterRange(rng, 0.8, 1.25);
  }

  // Update covers (haystacks, flour sacks, pumpkin trampolines, kitchen tables)
  for (let i = hazards.covers.length - 1; i >= 0; i -= 1) {
    const cover = hazards.covers[i];
    cover.x -= deltaScrollPx;
    if (cover.kind === 'flour_burst' || cover.kind === 'table_flipped') {
      cover.timer -= dt;
      if (cover.timer <= 0) cover.active = false;
    }
    if (!cover.active || cover.x < -95) hazards.covers.splice(i, 1);
  }

  // Update carving knives & butcher cleavers (anchored cleanly to ground coordinates so reticles never skate!)
  for (let i = hazards.knives.length - 1; i >= 0; i -= 1) {
    const knife = hazards.knives[i];
    knife.x -= deltaScrollPx;
    knife.timer -= dt;

    if (knife.state === 'telegraph' && knife.timer <= 0) {
      knife.state = 'falling';
      knife.timer = HAZARD_TUNING.knifeFallDuration;
    } else if (knife.state === 'falling' && knife.timer <= 0) {
      knife.state = 'stuck';
      knife.timer = HAZARD_TUNING.knifeStickSec;
      result.knifeStruck = true;

      if (!harmless && !turkey.hiding && turkey.dashTimer <= 0 && turkey.invulnerable <= 0) {
        const dist = Math.hypot(turkey.x - knife.x, turkey.y - knife.y);
        if (dist <= TURKEY_TUNING.radius + HAZARD_TUNING.knifeRadius) {
          result.hitByKnife = true;
        } else if (!knife.grazed && resolveCloseCallGrazing(turkey, knife.x, knife.y, HAZARD_TUNING.knifeRadius)) {
          knife.grazed = true;
          result.closeShaves += 1;
        }
      }
      result.knivesDodged += 1;
    } else if (knife.state === 'stuck' && knife.timer <= 0) {
      knife.active = false;
    }

    if (!knife.active || knife.x < -80) hazards.knives.splice(i, 1);
  }

  // Update blazing roasting ovens & flame tongues
  for (let i = hazards.ovens.length - 1; i >= 0; i -= 1) {
    const oven = hazards.ovens[i];
    oven.x -= deltaScrollPx;
    const prevPhase = oven.phase;
    oven.phase = (oven.phase + dt) % HAZARD_TUNING.ovenCycleSec;
    const blastStart = HAZARD_TUNING.ovenCycleSec - HAZARD_TUNING.ovenBlastSec;
    const blasting = oven.phase >= blastStart;

    if (prevPhase < blastStart && blasting && oven.x > 120 && oven.x < VIEWPORT.width) {
      result.ovenRoared = true;
    }

    if (!harmless && !turkey.hiding && turkey.invulnerable <= 0 && turkey.dashTimer <= 0) {
      // Solid oven body collision unless leaping high
      const bodyHalfW = oven.width * 0.46;
      const bodyHalfH = oven.height * 0.44;
      const inBody =
        Math.abs(turkey.x - oven.x) < bodyHalfW + TURKEY_TUNING.radius * 0.8 &&
        Math.abs(turkey.y - oven.y) < bodyHalfH + TURKEY_TUNING.radius * 0.8;
      if (inBody && turkey.z < 34) {
        result.hitByOven = true;
      }

      // Searing flame jet shooting out the front of the oven door (can be jumped over or dodged!)
      if (blasting && turkey.z < 26) {
        const flameLeft = oven.x - oven.width * 0.5 - HAZARD_TUNING.flameReach;
        const flameRight = oven.x - oven.width * 0.35;
        if (
          turkey.x + TURKEY_TUNING.radius * 0.65 > flameLeft &&
          turkey.x - TURKEY_TUNING.radius * 0.65 < flameRight &&
          Math.abs(turkey.y - oven.y) < 34 + TURKEY_TUNING.radius * 0.65
        ) {
          result.hitByOven = true;
        } else if (
          Math.abs(turkey.y - oven.y) < 58 &&
          turkey.x > flameLeft - 24 &&
          turkey.x < flameRight + 18 &&
          resolveCloseCallGrazing(turkey, (flameLeft + flameRight) * 0.5, oven.y, 32)
        ) {
          result.closeShaves += 1;
        }
      }
    }

    if (oven.x < -160) hazards.ovens.splice(i, 1);
  }

  // Update golden corn & cranberry pickups (with smooth proximity magnet!)
  for (let i = hazards.pickups.length - 1; i >= 0; i -= 1) {
    const item = hazards.pickups[i];
    item.x -= deltaScrollPx;
    item.bob += dt * 4.5;
    if (!harmless && !turkey.hiding) {
      const dx = turkey.x - item.x;
      const dy = turkey.y - item.y;
      const dist = Math.hypot(dx, dy);
      if (dist < TURKEY_TUNING.pickupMagnetRadius && dist > 1) {
        item.x += (dx / dist) * 260 * dt;
        item.y += (dy / dist) * 260 * dt;
      }
      if (dist <= TURKEY_TUNING.radius + HAZARD_TUNING.cornRadius + 14) {
        item.active = false;
        if (item.kind === 'cranberry') {
          result.cranberryCollected += 1;
          turkey.stamina = TURKEY_TUNING.staminaMax;
          turkey.callout = 'CRANBERRY BOOST!';
          turkey.calloutTimer = 0.85;
        } else {
          result.cornCollected += 1;
          turkey.stamina = Math.min(TURKEY_TUNING.staminaMax, turkey.stamina + 14);
        }
      }
    }
    if (!item.active || item.x < -60) hazards.pickups.splice(i, 1);
  }

  // Update feather burst particles
  for (let i = hazards.feathers.length - 1; i >= 0; i -= 1) {
    const f = hazards.feathers[i];
    f.life -= dt;
    f.x += (f.vx - deltaScrollPx * 0.45) * dt;
    f.y += f.vy * dt;
    f.vy += 120 * dt;
    f.rot += f.vrot * dt;
    if (f.life <= 0) hazards.feathers.splice(i, 1);
  }

  return result;
}
