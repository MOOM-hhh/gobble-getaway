// World simulation orchestrator: connects Pippin, Farmer Silas, stages, hazards, scoring, and run outcomes.

import { AUTUMN_PALETTE, ESCAPE_GOAL_METERS, TURKEY_TUNING, VIEWPORT } from './config.js';
import {
  blindFarmerWithFlour,
  createFarmerPursuer,
  resetFarmerPursuer,
  updateFarmerChaseAndSearch,
} from './farmer.js';
import { burstFeatherParticles, createHazardManager, resetHazardManager, updateStageHazards } from './hazards.js';
import { advanceStageProgression, currentStageProfile } from './stages.js';
import { createTurkeyPlayer, resetTurkeyPlayer, updateTurkeyMovement } from './turkey.js';

export const EVT_JUMP = 1;
export const EVT_DASH = 2;
export const EVT_PICKUP = 4;
export const EVT_GRAZE = 8;
export const EVT_SPOTTED = 16;
export const EVT_HIT = 32;
export const EVT_KNIFE = 64;
export const EVT_OVEN = 128;
export const EVT_STAGE = 256;
export const EVT_CAUGHT = 512;
export const EVT_ESCAPED = 1024;

export function createEscapeWorld(rng) {
  const turkey = createTurkeyPlayer();
  const farmer = createFarmerPursuer();
  const hazards = createHazardManager();

  const state = {
    turkey,
    farmer,
    hazards,
    score: 0,
    distance: 0,
    scrollOffset: 0,
    scrollSpeed: 160,
    stageIndex: 1,
    stageName: 'Sunlit Farmyard',
    stageBannerTimer: 0,
    knivesDodged: 0,
    closeShaves: 0,
    cornCount: 0,
    combo: 1,
    comboTimer: 0,
    shakeTimer: 0,
    outcome: 'running', // 'running' | 'caught' | 'escaped'
    causeOfLoss: '',
    elapsed: 0,
  };

  function resetEscapeRun() {
    resetTurkeyPlayer(turkey);
    resetFarmerPursuer(farmer);
    resetHazardManager(hazards, rng);
    state.score = 0;
    state.distance = 0;
    state.scrollOffset = 0;
    state.scrollSpeed = 160;
    state.stageIndex = 1;
    state.stageName = 'Sunlit Farmyard';
    state.stageBannerTimer = 2.0;
    state.knivesDodged = 0;
    state.closeShaves = 0;
    state.cornCount = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.shakeTimer = 0;
    state.outcome = 'running';
    state.causeOfLoss = '';
    state.elapsed = 0;
  }

  function applyDamage(reasonText, calloutText) {
    turkey.lives -= 1;
    turkey.invulnerable = TURKEY_TUNING.invulnerableSec;
    turkey.panicTimer = 1.1;
    turkey.hiding = false;
    turkey.hideSpotId = -1;
    turkey.callout = calloutText;
    turkey.calloutTimer = 1.1;
    state.combo = 1;
    state.shakeTimer = 0.32;
    burstFeatherParticles(hazards, rng, turkey.x, turkey.y, 16, AUTUMN_PALETTE.turkeyTail);
    if (turkey.lives <= 0) {
      state.outcome = 'caught';
      state.causeOfLoss = reasonText;
      return EVT_HIT | EVT_CAUGHT;
    }
    return EVT_HIT;
  }

  function stepEscapeSimulation(dt, intent, backdropDemo) {
    let flags = 0;
    state.elapsed += dt;
    if (state.stageBannerTimer > 0) state.stageBannerTimer = Math.max(0, state.stageBannerTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    const prog = advanceStageProgression(state, dt, turkey.dashTimer > 0, turkey.hiding);
    if (prog.stageChanged && !backdropDemo) {
      state.stageBannerTimer = 2.4;
      state.score += 250;
      turkey.callout = `${prog.stage.name.toUpperCase()}!`;
      turkey.calloutTimer = 1.4;
      flags |= EVT_STAGE;
    }

    if (backdropDemo) {
      // Lively attract-mode choreography on the Title Screen
      turkey.x = 585 + Math.cos(state.elapsed * 1.5) * 95;
      turkey.y = 465 + Math.sin(state.elapsed * 2.1) * 75;
      turkey.stridePhase = (turkey.stridePhase + dt * 11) % (Math.PI * 2);
      farmer.x = 245 + Math.sin(state.elapsed * 1.7) * 45;
      farmer.y = turkey.y + Math.cos(state.elapsed * 1.3) * 35;
      farmer.heading = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x);
      farmer.stridePhase = (farmer.stridePhase + dt * 9.5) % (Math.PI * 2);
      state.distance = (state.distance % 360);
      updateStageHazards(hazards, rng, turkey, currentStageProfile(120), prog.deltaPixels, dt, true);
      return 0;
    }

    const moveEvents = updateTurkeyMovement(turkey, intent, hazards.covers, prog.deltaPixels, dt);
    if (moveEvents.jumped || moveEvents.bounced) flags |= EVT_JUMP;
    if (moveEvents.bounced) {
      state.score += 80 * state.combo;
      burstFeatherParticles(hazards, rng, turkey.x, turkey.y, 10, ['#ff9f1c', '#ffbe3b', '#fff6e5']);
    }
    if (moveEvents.barricade) {
      state.score += 120 * state.combo;
      farmer.x = Math.max(70, farmer.x - 120);
      farmer.barkText = 'WHOOPS! TABLE!';
      farmer.barkTimer = 1.4;
      flags |= EVT_GRAZE;
    }
    if (moveEvents.dashed) {
      flags |= EVT_DASH;
      burstFeatherParticles(hazards, rng, turkey.x - turkey.dashDirX * 16, turkey.y, 9, AUTUMN_PALETTE.turkeyTail);
    }
    if (moveEvents.flourBurst) {
      blindFarmerWithFlour(farmer);
      burstFeatherParticles(hazards, rng, turkey.x, turkey.y, 18, ['#fffaf0', '#f5e6cc', '#ffd97d']);
      state.score += 150;
    }

    const farmerEvents = updateFarmerChaseAndSearch(farmer, turkey, state.stageIndex, dt);
    if (farmerEvents.spottedNow) flags |= EVT_SPOTTED;
    if (farmerEvents.closeEscape) {
      state.closeShaves += 1;
      state.score += 65 * state.combo;
      flags |= EVT_GRAZE;
    }
    if (farmerEvents.caughtHit) {
      flags |= applyDamage('Nabbed by Farmer Silas and his roasting net!', 'YIKES! FEATHERS!');
    }

    if (state.outcome === 'running') {
      const hazEvents = updateStageHazards(hazards, rng, turkey, prog.stage, prog.deltaPixels, dt, false);
      if (hazEvents.knifeStruck) flags |= EVT_KNIFE;
      if (hazEvents.ovenRoared) flags |= EVT_OVEN;
      state.knivesDodged += hazEvents.knivesDodged;
      state.score += hazEvents.knivesDodged * 12;

      if (hazEvents.closeShaves > 0) {
        state.closeShaves += hazEvents.closeShaves;
        state.combo = Math.min(5, state.combo + 1);
        state.comboTimer = 3.2;
        state.score += hazEvents.closeShaves * 50 * state.combo;
        flags |= EVT_GRAZE;
      }
      if (hazEvents.cornCollected > 0 || hazEvents.cranberryCollected > 0) {
        state.cornCount += hazEvents.cornCollected + hazEvents.cranberryCollected;
        state.combo = Math.min(5, state.combo + 1);
        state.comboTimer = 3.5;
        state.score += (hazEvents.cornCollected * 25 + hazEvents.cranberryCollected * 60) * state.combo;
        flags |= EVT_PICKUP;
      }

      if (hazEvents.hitByKnife && turkey.invulnerable <= 0) {
        flags |= applyDamage('Clipped by a flying Thanksgiving carving knife!', 'CARVING KNIFE!');
      } else if (hazEvents.hitByOven && turkey.invulnerable <= 0) {
        flags |= applyDamage('Singed by the roaring Farmhouse Roasting Oven!', 'HOT! OVEN BLAST!');
      }
    }

    if (state.outcome === 'running') {
      state.score += Math.round(prog.deltaPixels * 0.08);
      if (prog.escaped && state.distance >= ESCAPE_GOAL_METERS) {
        state.outcome = 'escaped';
        state.score += 500 + turkey.lives * 200;
        burstFeatherParticles(hazards, rng, turkey.x, turkey.y, 26, ['#ffbe3b', '#e05a1e', '#5b8c3e', '#fff6e5']);
        flags |= EVT_ESCAPED;
      }
    }

    return flags;
  }

  resetEscapeRun();
  return { state, resetEscapeRun, stepEscapeSimulation };
}
