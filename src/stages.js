// Stage lookup, smooth damped scroll speed, distance milestones, and freedom-window escape check.

import { ESCAPE_GOAL_METERS, STAGES, TURKEY_TUNING } from './config.js';

export function currentStageProfile(distanceMeters) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distanceMeters >= STAGES[i].startMeters) return STAGES[i];
  }
  return STAGES[0];
}

export function advanceStageProgression(state, dt, isDashing, isHiding) {
  const stage = currentStageProfile(state.distance);
  const previousStageIndex = state.stageIndex;
  state.stageIndex = stage.index;
  state.stageName = stage.name;

  // Steady stage speed (no jarring X-position rubber-banding); stops completely when hiding in stationary cover!
  const targetSpeed = isHiding
    ? 0
    : TURKEY_TUNING.scrollBaseSpeed * stage.scrollMultiplier + (isDashing ? TURKEY_TUNING.scrollDashBonus : 0);

  const ease = Math.min(1, dt * (isHiding ? 10 : 6.5));
  state.scrollSpeed += (targetSpeed - state.scrollSpeed) * ease;

  const deltaPixels = state.scrollSpeed * dt;
  const deltaMeters = deltaPixels * 0.068;

  state.scrollOffset += deltaPixels;
  state.distance = Math.min(ESCAPE_GOAL_METERS, state.distance + deltaMeters);

  return {
    stage,
    deltaPixels,
    stageChanged: state.stageIndex !== previousStageIndex,
    escaped: checkFreedomEscapeGoal(state.distance),
  };
}

export function checkFreedomEscapeGoal(distanceMeters) {
  return distanceMeters >= ESCAPE_GOAL_METERS;
}
