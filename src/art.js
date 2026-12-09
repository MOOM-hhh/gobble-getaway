// Bespoke Thanksgiving vector artwork: Pippin the Turkey, Farmer Silas, Blazing Ovens, Carving Knives & 3 Stages.

import { AUTUMN_PALETTE, ESCAPE_GOAL_METERS, FARMER_TUNING, HAZARD_TUNING, TURKEY_TUNING, VIEWPORT } from './config.js';
import { FARMER_BLINDED, FARMER_LUNGE, FARMER_LUNGE_WINDUP, FARMER_SEARCH } from './farmer.js';
import { currentStageProfile } from './stages.js';

export function drawStageBackdrop(ctx, state) {
  const stage = currentStageProfile(state.distance);
  const w = VIEWPORT.width;
  const h = VIEWPORT.height;
  const scroll = state.scrollOffset;

  // Upper wall / autumn sky backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEWPORT.laneTop);
  skyGrad.addColorStop(0, stage.skyTop);
  skyGrad.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, VIEWPORT.laneTop);

  if (stage.id === 'farmyard') {
    // Golden sunset sun, distant red barn, seamlessly wrapping autumn trees
    ctx.fillStyle = 'rgba(255, 198, 88, 0.28)';
    ctx.beginPath();
    ctx.arc(980, 74, 52, 0, Math.PI * 2);
    ctx.fill();

    const treeSpan = 1600;
    for (let i = 0; i < 8; i += 1) {
      const tx = (((i * 200 - scroll * 0.25) % treeSpan) + treeSpan) % treeSpan - 120;
      ctx.fillStyle = i % 2 === 0 ? '#a84319' : '#cc6b1d';
      ctx.beginPath();
      ctx.arc(tx, VIEWPORT.laneTop - 22, 32 + (i % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a2512';
      ctx.fillRect(tx - 4, VIEWPORT.laneTop - 22, 8, 24);
    }

    // Distant red barn silhouette
    const barnSpan = 1600;
    const barnX = (((620 - scroll * 0.16) % barnSpan) + barnSpan) % barnSpan - 160;
    ctx.fillStyle = '#8f2519';
    ctx.beginPath();
    ctx.moveTo(barnX - 52, VIEWPORT.laneTop);
    ctx.lineTo(barnX - 52, 78);
    ctx.lineTo(barnX, 50);
    ctx.lineTo(barnX + 52, 78);
    ctx.lineTo(barnX + 52, VIEWPORT.laneTop);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f7e4c3';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(barnX - 16, 86, 32, 30);
  } else if (stage.id === 'barn') {
    // Timber rafters and hanging harvest lanterns (seamless 1600px wrap)
    const beamSpan = 1600;
    for (let i = 0; i < 8; i += 1) {
      const bx = (((i * 200 - scroll * 0.45) % beamSpan) + beamSpan) % beamSpan - 120;
      ctx.fillStyle = '#3c1e10';
      ctx.fillRect(bx, 0, 16, VIEWPORT.laneTop);
      ctx.fillStyle = '#d98a36';
      ctx.beginPath();
      ctx.arc(bx + 62, 82, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 194, 102, 0.16)';
      ctx.beginPath();
      ctx.arc(bx + 62, 92, 38, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Stage 3 Kitchen brick hearth wall, copper skillets & open freedom window ahead!
    ctx.fillStyle = '#471b14';
    ctx.fillRect(0, 56, w, VIEWPORT.laneTop - 56);
    const panSpan = 1540;
    for (let i = 0; i < 7; i += 1) {
      const px = (((i * 220 - scroll * 0.5) % panSpan) + panSpan) % panSpan - 110;
      ctx.fillStyle = '#1f1917';
      ctx.beginPath();
      ctx.arc(px, 92, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c86428';
      ctx.beginPath();
      ctx.arc(px, 92, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - 2.5, 66, 5, 16);
    }

    // Freedom window beacon when nearing 1200m
    const remain = ESCAPE_GOAL_METERS - state.distance;
    if (remain < 340) {
      const winX = w - 128;
      ctx.fillStyle = '#7ed992';
      ctx.fillRect(winX - 46, 62, 92, 52);
      ctx.strokeStyle = '#fff6e5';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(winX - 46, 62, 92, 52);
      ctx.beginPath();
      ctx.moveTo(winX, 62);
      ctx.lineTo(winX, 114);
      ctx.moveTo(winX - 46, 88);
      ctx.lineTo(winX + 46, 88);
      ctx.stroke();
    }
  }

  // Playable ground surface (smooth natural path lanes & subtle pebbles instead of dizzying vertical stripes!)
  ctx.fillStyle = stage.groundMain;
  ctx.fillRect(0, VIEWPORT.laneTop, w, VIEWPORT.laneBottom - VIEWPORT.laneTop);

  if (stage.id === 'kitchen') {
    const tile = 84;
    const mod = tile * 2;
    const shift = ((scroll % mod) + mod) % mod;
    ctx.fillStyle = 'rgba(255, 238, 210, 0.11)';
    for (let x = -mod; x < w + mod; x += tile) {
      const col = Math.round((x + mod) / tile);
      for (let y = VIEWPORT.laneTop, row = 0; y < VIEWPORT.laneBottom; y += tile, row += 1) {
        if ((col + row) % 2 === 0) {
          const drawY = y;
          const drawH = Math.min(tile, VIEWPORT.laneBottom - y);
          ctx.fillRect(x - shift, drawY, tile, drawH);
        }
      }
    }
  } else {
    // Horizontal wagon-trail paths + gently scrolling autumn leaves/pebbles (zero vertical-stripe strobe!)
    ctx.fillStyle = stage.groundAlt;
    ctx.fillRect(0, VIEWPORT.laneTop + 95, w, 135);
    ctx.fillRect(0, VIEWPORT.laneTop + 345, w, 145);

    const tuftSpan = 1600;
    for (let i = 0; i < 16; i += 1) {
      const gx = (((i * 100 - scroll) % tuftSpan) + tuftSpan) % tuftSpan - 80;
      const gy = VIEWPORT.laneTop + 52 + ((i * 173) % (VIEWPORT.laneBottom - VIEWPORT.laneTop - 95));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(91, 140, 62, 0.42)' : 'rgba(255, 190, 59, 0.28)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 11, 5, (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top & bottom wooden rails / counters framing the escape corridor
  ctx.fillStyle = stage.trimColor;
  ctx.fillRect(0, VIEWPORT.laneTop - 10, w, 14);
  ctx.fillRect(0, VIEWPORT.laneBottom - 4, w, h - VIEWPORT.laneBottom + 4);

  const postSpacing = 120;
  const postShift = scroll % postSpacing;
  ctx.fillStyle = '#5a3012';
  for (let x = -postSpacing; x < w + postSpacing; x += postSpacing) {
    ctx.fillRect(x - postShift, VIEWPORT.laneTop - 22, 14, 28);
    ctx.fillRect(x - postShift, VIEWPORT.laneBottom - 14, 14, 30);
  }
}

export function drawHaystackAndKitchenCover(ctx, cover, isOccupied, isInRange = false, lang = 'en') {
  ctx.save();
  ctx.translate(cover.x, cover.y);

  if (cover.kind === 'flour_burst') {
    const alpha = Math.min(0.85, cover.timer * 0.45);
    ctx.fillStyle = `rgba(255, 250, 240, ${alpha})`;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + cover.timer;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 28, Math.sin(a) * 20, 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (cover.kind === 'table_flipped') {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c431e';
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-22, -38, 44, 64, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Highlight ring & clear [E] prompt when Pippin is inside the generous 175px interaction range!
  if (isInRange) {
    ctx.strokeStyle = '#ffe066';
    ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.arc(0, 2, cover.radius + 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 10, 4, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 24, cover.radius * 1.04, cover.radius * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  if (cover.kind === 'flour') {
    ctx.fillStyle = '#efe2c6';
    ctx.beginPath();
    ctx.roundRect(-28, -28, 56, 54, 14);
    ctx.fill();
    ctx.strokeStyle = '#8d6b43';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#b83728';
    ctx.font = 'bold 13px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'zh' ? '面粉袋' : 'FLOUR', 0, 4);
  } else if (cover.kind === 'pumpkin') {
    // Springy giant harvest pumpkin trampoline!
    ctx.fillStyle = '#e6671f';
    ctx.strokeStyle = '#5c260c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ff9f43';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 23, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4a7c2f';
    ctx.fillRect(-4, -27, 8, 10);
  } else if (cover.kind === 'table') {
    ctx.fillStyle = '#6b3819';
    ctx.fillRect(-40, 8, 10, 22);
    ctx.fillRect(30, 8, 10, 22);
    ctx.fillStyle = '#9e582b';
    ctx.beginPath();
    ctx.roundRect(-46, -26, 92, 38, 8);
    ctx.fill();
    ctx.strokeStyle = '#f7e4c3';
    ctx.lineWidth = 2;
    ctx.strokeRect(-40, -21, 80, 28);
  } else {
    ctx.fillStyle = AUTUMN_PALETTE.hayShadow;
    ctx.beginPath();
    ctx.arc(0, 6, cover.radius, Math.PI, 0);
    ctx.ellipse(0, 6, cover.radius, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = AUTUMN_PALETTE.hayGold;
    ctx.beginPath();
    ctx.arc(0, 2, cover.radius * 0.9, Math.PI, 0);
    ctx.ellipse(0, 2, cover.radius * 0.9, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff0a8';
    ctx.lineWidth = 2.5;
    for (let s = -22; s <= 22; s += 11) {
      ctx.beginPath();
      ctx.moveTo(s, -16);
      ctx.lineTo(s + 6, 4);
      ctx.stroke();
    }
  }

  if (isInRange && !isOccupied) {
    const promptLabel =
      lang === 'zh'
        ? cover.kind === 'flour'
          ? '[E] 扬面粉致盲'
          : cover.kind === 'pumpkin'
            ? '[E] 南瓜弹跳'
            : cover.kind === 'table'
              ? '[E] 躲桌底/掀桌'
              : '[E] 躲进草堆'
        : cover.kind === 'flour'
          ? '[E] FLOUR'
          : cover.kind === 'pumpkin'
            ? '[E] BOUNCE'
            : cover.kind === 'table'
              ? '[E] DUCK/FLIP'
              : '[E] HIDE';
    const shiftX = cover.x > VIEWPORT.width - 64 ? VIEWPORT.width - 64 - cover.x : cover.x < 64 ? 64 - cover.x : 0;
    ctx.fillStyle = '#1c110a';
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-56 + shiftX, -56, 112, 24, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 13px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(promptLabel, shiftX, -39);
  }

  if (isOccupied) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8, -4, 6, 0, Math.PI * 2);
    ctx.arc(8, -4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140c06';
    ctx.beginPath();
    ctx.arc(-7, -4, 2.8, 0, Math.PI * 2);
    ctx.arc(9, -4, 2.8, 0, Math.PI * 2);
    ctx.fill();

    const hiddenLabel = lang === 'zh' ? '隐蔽中 [E] 钻出' : 'HIDDEN [E] EXIT';
    ctx.fillStyle = '#1f3d21';
    ctx.beginPath();
    ctx.roundRect(-58, -54, 116, 24, 6);
    ctx.fill();
    ctx.strokeStyle = '#9ef07f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#d9ffcb';
    ctx.font = 'bold 13px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hiddenLabel, 0, -37);
  }

  ctx.restore();
}

export function drawBlazingOven(ctx, oven) {
  const blastStart = HAZARD_TUNING.ovenCycleSec - HAZARD_TUNING.ovenBlastSec;
  const warnStart = blastStart - HAZARD_TUNING.ovenWarnSec;
  const warning = oven.phase >= warnStart && oven.phase < blastStart;
  const blasting = oven.phase >= blastStart;

  ctx.save();
  ctx.translate(oven.x, oven.y);

  // Telegraph or roaring flame tongue to the left of the oven door!
  if (warning) {
    ctx.fillStyle = 'rgba(255, 110, 25, 0.24)';
    ctx.strokeStyle = 'rgba(255, 210, 90, 0.78)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-oven.width * 0.5 - HAZARD_TUNING.flameReach, -28, HAZARD_TUNING.flameReach, 56, 16);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (blasting) {
    const reach = HAZARD_TUNING.flameReach;
    const grad = ctx.createLinearGradient(-oven.width * 0.4, 0, -oven.width * 0.5 - reach, 0);
    grad.addColorStop(0, '#fff49c');
    grad.addColorStop(0.45, '#ff7b1c');
    grad.addColorStop(1, 'rgba(217, 42, 22, 0.08)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-oven.width * 0.42, -24);
    ctx.quadraticCurveTo(-oven.width * 0.5 - reach * 0.6, -42, -oven.width * 0.5 - reach, 0);
    ctx.quadraticCurveTo(-oven.width * 0.5 - reach * 0.6, 42, -oven.width * 0.42, 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffe56b';
    ctx.beginPath();
    ctx.ellipse(-oven.width * 0.5 - reach * 0.36, 0, reach * 0.36, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cast-iron roasting oven body
  ctx.fillStyle = 'rgba(15, 8, 4, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, oven.height * 0.48, oven.width * 0.54, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d292b';
  ctx.strokeStyle = AUTUMN_PALETTE.copper;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-oven.width / 2, -oven.height / 2, oven.width, oven.height, 10);
  ctx.fill();
  ctx.stroke();

  // Glowing oven window
  ctx.fillStyle = blasting ? '#ffe169' : warning ? '#ff7a24' : '#8f2d14';
  ctx.fillRect(-oven.width * 0.34, -oven.height * 0.16, oven.width * 0.68, oven.height * 0.44);

  // Burner dials & OVEN label
  ctx.fillStyle = '#ffbe3b';
  for (let d = -24; d <= 24; d += 24) {
    ctx.beginPath();
    ctx.arc(d, -oven.height * 0.32, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff6e5';
  ctx.font = 'bold 11px "Segoe UI", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  const ovenText = langOvenLabel(blasting, warning);
  ctx.fillText(ovenText, 0, oven.height * 0.42);

  ctx.restore();
}

function langOvenLabel(blasting, warning) {
  if (blasting) return 'HOT BLAST!';
  if (warning) return 'HEATING!';
  return 'OVEN';
}

export function drawGleamingCarvingKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);

  if (knife.state === 'telegraph') {
    const frac = 1 - knife.timer / HAZARD_TUNING.knifeTelegraphSec;
    ctx.strokeStyle = '#ff4938';
    ctx.fillStyle = `rgba(217, 56, 41, ${0.14 + frac * 0.22})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, HAZARD_TUNING.knifeRadius * (1.2 - frac * 0.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Falling shadow silhouette high above
    const dropY = -180 * (1 - frac);
    ctx.globalAlpha = 0.55 + frac * 0.45;
    drawKnifeBladeShape(ctx, 0, dropY, knife.kind === 'cleaver', 0.35);
    ctx.restore();
    return;
  }

  const dropOffset = knife.state === 'falling' ? -135 * (knife.timer / HAZARD_TUNING.knifeFallDuration) : 0;
  ctx.fillStyle = 'rgba(18, 9, 4, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  drawKnifeBladeShape(ctx, 0, dropOffset, knife.kind === 'cleaver', knife.angle);
  ctx.restore();
}

function drawKnifeBladeShape(ctx, x, y, isCleaver, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Wooden riveted handle
  ctx.fillStyle = '#5c2c12';
  ctx.fillRect(-6, -58, 12, 22);
  ctx.fillStyle = '#ffd27d';
  ctx.beginPath();
  ctx.arc(0, -51, 2.3, 0, Math.PI * 2);
  ctx.arc(0, -42, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Gleaming steel blade
  ctx.fillStyle = AUTUMN_PALETTE.steel;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (isCleaver) {
    ctx.roundRect(-16, -36, 30, 38, 4);
  } else {
    ctx.moveTo(-11, -36);
    ctx.lineTo(11, -36);
    ctx.lineTo(2, 6);
    ctx.lineTo(-9, -4);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Specular glint
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -30);
  ctx.lineTo(-2, -10);
  ctx.stroke();

  ctx.restore();
}

export function drawHarvestPickup(ctx, item) {
  const yOff = Math.sin(item.bob) * 4;
  ctx.save();
  ctx.translate(item.x, item.y + yOff);

  ctx.fillStyle = 'rgba(20, 10, 4, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 15 - yOff, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (item.kind === 'cranberry') {
    ctx.fillStyle = AUTUMN_PALETTE.cranberry;
    ctx.beginPath();
    ctx.arc(-5, 2, 9, 0, Math.PI * 2);
    ctx.arc(6, 4, 8, 0, Math.PI * 2);
    ctx.arc(1, -5, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6ab04c';
    ctx.beginPath();
    ctx.ellipse(0, -13, 9, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Golden ear of corn with green husk
    ctx.rotate(-0.35);
    ctx.fillStyle = '#5b8c3e';
    ctx.beginPath();
    ctx.ellipse(-6, 5, 6, 14, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, 5, 6, 14, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = AUTUMN_PALETTE.gold;
    ctx.strokeStyle = '#c27d16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -2, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawPluckyTurkey(ctx, turkey) {
  if (turkey.hiding) return;
  if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 14) % 2 === 1) return;

  ctx.save();
  ctx.translate(turkey.x, turkey.y);

  // Ground shadow shrinks slightly while Pippin flutter-jumps airborne!
  const shadowScale = Math.max(0.55, 1 - turkey.z / 110);
  ctx.fillStyle = 'rgba(18, 9, 4, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 24 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dash golden speed-ring aura
  if (turkey.dashTimer > 0) {
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-turkey.dashDirX * 14, -turkey.z, 32, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, -turkey.z);
  ctx.scale(turkey.facing, 1);

  // Fan of Thanksgiving tail feathers
  const fanSpread = turkey.dashTimer > 0 ? 0.34 : 0.25;
  for (let i = -3; i <= 3; i += 1) {
    ctx.save();
    ctx.rotate(i * fanSpread - 0.32);
    const color = AUTUMN_PALETTE.turkeyTail[Math.abs(i) % AUTUMN_PALETTE.turkeyTail.length];
    ctx.fillStyle = color;
    ctx.strokeStyle = '#2b1308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-18, -4, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Running orange legs
  const legSwing = Math.sin(turkey.stridePhase) * 8;
  ctx.strokeStyle = '#f39c12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, 10);
  ctx.lineTo(-6 + legSwing, 22);
  ctx.moveTo(5, 10);
  ctx.lineTo(6 - legSwing, 22);
  ctx.stroke();

  // Plump chestnut body & wing
  ctx.fillStyle = AUTUMN_PALETTE.turkeyBody;
  ctx.strokeStyle = '#2b1308';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const wingFlap = turkey.z > 2 ? Math.sin(turkey.stridePhase * 2.4) * 0.55 : Math.sin(turkey.stridePhase) * 0.18;
  ctx.save();
  ctx.rotate(wingFlap);
  ctx.fillStyle = AUTUMN_PALETTE.turkeyBreast;
  ctx.beginPath();
  ctx.ellipse(-2, 2, 13, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck, expressive head, beak & crimson wattle
  ctx.fillStyle = '#8f4c28';
  ctx.beginPath();
  ctx.arc(15, -13, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Beak
  ctx.fillStyle = AUTUMN_PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(23, -15);
  ctx.lineTo(33, -11);
  ctx.lineTo(23, -7);
  ctx.closePath();
  ctx.fill();

  // Red gobbler wattle
  ctx.fillStyle = AUTUMN_PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(22, -4, 4.5, 7.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Wide comic eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(18, -15, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#120a05';
  ctx.beginPath();
  ctx.arc(19.5, -15, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawFarmerSilas(ctx, farmer) {
  ctx.save();
  ctx.translate(farmer.x, farmer.y);

  // Sight / Alert Cone projected onto the ground
  if (farmer.mode !== FARMER_BLINDED) {
    const coneRange = 235;
    const isSearching = farmer.mode === FARMER_SEARCH;
    const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, coneRange);
    if (isSearching) {
      grad.addColorStop(0, 'rgba(255, 214, 92, 0.30)');
      grad.addColorStop(1, 'rgba(255, 214, 92, 0.0)');
    } else {
      grad.addColorStop(0, 'rgba(235, 64, 52, 0.30)');
      grad.addColorStop(1, 'rgba(235, 64, 52, 0.0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneRange, farmer.heading - FARMER_TUNING.sightHalfAngle, farmer.heading + FARMER_TUNING.sightHalfAngle);
    ctx.closePath();
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(18, 9, 4, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 28, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Running boots
  const bootSwing = Math.sin(farmer.stridePhase) * 10;
  ctx.fillStyle = '#3b2110';
  ctx.beginPath();
  ctx.ellipse(-7 + bootSwing, 25, 9, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(7 - bootSwing, 25, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Plaid shirt + blue overalls torso
  ctx.fillStyle = AUTUMN_PALETTE.farmerPlaid;
  ctx.strokeStyle = '#241109';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-20, -14, 40, 36, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = AUTUMN_PALETTE.farmerOveralls;
  ctx.fillRect(-15, -2, 30, 22);

  // Farmer head & straw harvest hat
  ctx.fillStyle = '#f2c199';
  ctx.beginPath();
  ctx.arc(2, -23, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = AUTUMN_PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(2, -31, 22, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-10, -43, 24, 13, 5);
  ctx.fill();
  ctx.stroke();

  // Giant Roasting Net / Carving Fork weapon extended toward Pippin!
  ctx.save();
  const lungeExtend = farmer.mode === FARMER_LUNGE ? 22 : farmer.mode === FARMER_LUNGE_WINDUP ? -10 : 6;
  ctx.rotate(farmer.heading * 0.45);
  ctx.strokeStyle = '#6e401d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, 2);
  ctx.lineTo(44 + lungeExtend, -4);
  ctx.stroke();

  // Two-pronged carving fork + crosshatched turkey net hoop
  const hoopX = 54 + lungeExtend;
  ctx.strokeStyle = 'rgba(255, 246, 229, 0.52)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(hoopX - 9, -11);
  ctx.lineTo(hoopX + 9, 1);
  ctx.moveTo(hoopX - 9, 1);
  ctx.lineTo(hoopX + 9, -11);
  ctx.stroke();

  ctx.strokeStyle = '#e3ecf5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hoopX, -5, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Pure ASCII / vector Alert "!", Search "?", or Blinded "@@" badge above hat (zero garbled Unicode glyphs!)
  const badgeText = farmer.mode === FARMER_SEARCH ? '?' : farmer.mode === FARMER_BLINDED ? 'X' : '!';
  ctx.fillStyle = farmer.mode === FARMER_SEARCH ? '#ffbe3b' : farmer.mode === FARMER_BLINDED ? '#94a3b8' : '#e6392e';
  ctx.beginPath();
  ctx.arc(2, -58, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6e5';
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, 2, -53);

  ctx.restore();
}

export function drawFeatherParticles(ctx, feathers) {
  for (let i = 0; i < feathers.length; i += 1) {
    const f = feathers[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
