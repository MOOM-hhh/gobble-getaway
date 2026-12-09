// Clean HUD, non-overlapping comic callouts, pure-ASCII English & idiomatic Chinese [L] toggle.

import { AUTUMN_PALETTE, ESCAPE_GOAL_METERS, STAGES, TURKEY_TUNING, VIEWPORT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_END = 'end';

const UI_FONT = '"Segoe UI", "Microsoft YaHei", system-ui, sans-serif';

const STAGE_ZH = {
  1: { name: '阳光农庄', subtitle: '跳过围栏、躲进干草堆，甩开农夫追捕！' },
  2: { name: '备餐谷仓', subtitle: '躲避飞刀齐射，拍爆面粉袋致盲农夫！' },
  3: { name: '烈焰厨房', subtitle: '跃过喷火烤箱，冲向尽头窗户逃入枫叶林！' },
};

const CALLOUT_ZH = {
  'GOBBLE! RUN!': '咯咯！快跑！',
  'FEATHER DASH!': '飞羽冲刺！',
  'POP OUT!': '钻出草堆！',
  'NO COVER NEARBY!': '附近没有掩体！',
  'FLOUR CLOUD! +150': '面粉烟雾！+150',
  'PUMPKIN BOUNCE! +80': '南瓜高跳！+80',
  'TABLE BARRICADE! +120': '掀桌路障！+120',
  'HIDDEN!': '已隐蔽！',
  'CLOSE SHAVE! +50': '极限擦弹！+50',
  'CRANBERRY BOOST!': '蔓越莓满体力！',
  'YIKES! FEATHERS!': '哎呀！掉毛了！',
  'CARVING KNIFE!': '小心飞刀！',
  'HOT! OVEN BLAST!': '好烫！烤箱喷火！',
  'SUNLIT FARMYARD!': '进入阳光农庄！',
  'BUTCHER PREP BARN!': '进入备餐谷仓！',
  'BLAZING HEARTH KITCHEN!': '进入烈焰厨房！',
  'COME BACK, SUPPER!': '晚餐别跑！',
  'GET IN THE ROASTER!': '乖乖进烤盘吧！',
  'ACH-OO! MY EYES!': '阿嚏！迷眼了！',
  'WHERE DID IT GO?!': '火鸡跑哪去了？！',
  'OVEN IS PREHEATED!': '烤箱已经预热好了！',
  'THERE YOU ARE!': '抓到你的踪迹了！',
  'HUH? CHECK THE HAY!': '咦？搜搜干草堆！',
  'HUFF... MISSED!': '呼哧…扑空了！',
  'WATCH THE NET!': '看我的捕网！',
  'WHOOPS! TABLE!': '哎哟！被桌子绊了！',
};

const LOSS_ZH = {
  'Nabbed by Farmer Silas and his roasting net!': '被农夫塞拉斯用捕网逮住了！',
  'Clipped by a flying Thanksgiving carving knife!': '被飞来的感恩节餐刀擦中了！',
  'Singed by the roaring Farmhouse Roasting Oven!': '被农舍喷火烤箱燎到了尾羽！',
};

function formatInt(n) {
  const s = String(Math.floor(Math.max(0, n)));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function translateCallout(text, lang) {
  if (lang !== 'zh' || !text) return text;
  return CALLOUT_ZH[text] || text;
}

export function drawComicCallouts(ctx, state, lang = 'en') {
  const { turkey, farmer } = state;
  const minSafeY = state.stageBannerTimer > 0 ? 172 : 90;

  let farmerBubble = null;
  if (farmer.barkTimer > 0 && farmer.barkText) {
    const label = translateCallout(farmer.barkText, lang);
    farmerBubble = {
      x: Math.max(115, Math.min(VIEWPORT.width - 115, farmer.x + 14)),
      y: Math.max(minSafeY, farmer.y - 76),
      label,
    };
  }

  let turkeyBubble = null;
  if (!turkey.hiding && turkey.calloutTimer > 0 && turkey.callout) {
    const label = translateCallout(turkey.callout, lang);
    turkeyBubble = {
      x: Math.max(115, Math.min(VIEWPORT.width - 115, turkey.x)),
      y: Math.max(minSafeY, turkey.y - turkey.z - 54),
      label,
    };
  }

  // Prevent overlapping speech bubbles when Farmer Silas is right behind Pippin!
  if (farmerBubble && turkeyBubble) {
    if (Math.abs(farmerBubble.x - turkeyBubble.x) < 175 && Math.abs(farmerBubble.y - turkeyBubble.y) < 34) {
      turkeyBubble.y = Math.max(minSafeY, farmerBubble.y - 36);
      if (Math.abs(farmerBubble.y - turkeyBubble.y) < 28) {
        farmerBubble.y = Math.min(VIEWPORT.laneBottom - 20, turkeyBubble.y + 36);
      }
    }
  }

  if (farmerBubble) drawSpeechBubble(ctx, farmerBubble.x, farmerBubble.y, farmerBubble.label, '#fff6e5', '#b82547');
  if (turkeyBubble) drawSpeechBubble(ctx, turkeyBubble.x, turkeyBubble.y, turkeyBubble.label, '#fff8dc', '#8c3b1f');
}

function drawSpeechBubble(ctx, x, y, label, fill, border) {
  ctx.save();
  ctx.font = `bold 14px ${UI_FONT}`;
  const width = Math.max(92, ctx.measureText(label).width + 24);
  ctx.fillStyle = fill;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 25, width, 27, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1c110a';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 7);
  ctx.restore();
}

export function drawGameplayHud(ctx, state, bestScore, muted, lang = 'en', isTouch = false) {
  const w = VIEWPORT.width;
  const { turkey } = state;
  const zh = lang === 'zh';

  ctx.save();
  ctx.fillStyle = 'rgba(26, 13, 8, 0.90)';
  ctx.fillRect(0, 0, w, 62);
  ctx.fillStyle = '#d9822b';
  ctx.fillRect(0, 60, w, 3);

  // Left: Score & Combo badge (clean spacing so large scores never collide with combo pill)
  ctx.fillStyle = AUTUMN_PALETTE.cream;
  ctx.font = `bold 22px ${UI_FONT}`;
  ctx.textAlign = 'left';
  const scoreStr = zh ? `得分 ${formatInt(state.score)}` : `SCORE ${formatInt(state.score)}`;
  ctx.fillText(scoreStr, 20, 39);

  if (state.combo > 1) {
    const comboX = Math.max(210, 28 + ctx.measureText(scoreStr).width);
    ctx.fillStyle = AUTUMN_PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(comboX, 16, 82, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#1c110a';
    ctx.font = `bold 14px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(zh ? `${state.combo}连击` : `x${state.combo} COMBO`, comboX + 41, 35);
  }

  // Center: Escape Distance Progress Bar (0m -> 1200m Maple Woods)
  const barX = 338;
  const barY = 13;
  const barW = 456;
  const barH = 19;
  const pct = Math.max(0, Math.min(1, state.distance / ESCAPE_GOAL_METERS));

  ctx.fillStyle = '#3c2115';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 9);
  ctx.fill();

  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  barGrad.addColorStop(0, '#e05a1e');
  barGrad.addColorStop(0.55, '#ffbe3b');
  barGrad.addColorStop(1, '#6ab04c');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(14, barW * pct), barH, 9);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,246,229,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(barX + barW / 3, barY);
  ctx.lineTo(barX + barW / 3, barY + barH);
  ctx.moveTo(barX + (barW * 2) / 3, barY);
  ctx.lineTo(barX + (barW * 2) / 3, barY + barH);
  ctx.stroke();

  const stageTitle = zh ? STAGE_ZH[state.stageIndex]?.name || '阳光农庄' : state.stageName.toUpperCase();
  const progressText = zh
    ? `第 ${state.stageIndex}/3 关：${stageTitle}  |  逃亡进度 ${Math.floor(state.distance)}m / ${ESCAPE_GOAL_METERS}m`
    : `STAGE ${state.stageIndex}/3: ${stageTitle}  |  ${Math.floor(state.distance)}m / ${ESCAPE_GOAL_METERS}m TO WOODS`;

  ctx.fillStyle = AUTUMN_PALETTE.parchment;
  ctx.font = `bold 13px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(progressText, barX + barW / 2, 50);

  // Right: Dash Stamina + Lives + Language & Sound Pills
  const stamX = 818;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = `bold 12px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(zh ? '飞羽体力 [SHIFT]' : 'FEATHER DASH [SHIFT]', stamX, 22);

  ctx.fillStyle = '#3c2115';
  ctx.beginPath();
  ctx.roundRect(stamX, 28, 142, 16, 7);
  ctx.fill();
  ctx.fillStyle = turkey.stamina >= TURKEY_TUNING.dashCost ? '#38bdf8' : '#94a3b8';
  ctx.beginPath();
  ctx.roundRect(stamX, 28, Math.max(6, (142 * turkey.stamina) / TURKEY_TUNING.staminaMax), 16, 7);
  ctx.fill();

  // Lives Hearts
  ctx.fillStyle = AUTUMN_PALETTE.cream;
  ctx.font = `bold 12px ${UI_FONT}`;
  ctx.fillText(zh ? '生命' : 'LIVES', 980, 22);
  for (let i = 0; i < TURKEY_TUNING.maxLives; i += 1) {
    const hx = 990 + i * 32;
    const alive = i < turkey.lives;
    drawHeartEmblem(ctx, hx, 38, alive ? '#ef4444' : '#4a2e23', alive ? '#ffd166' : '#6b4c3e');
  }

  if (!isTouch) {
    ctx.fillStyle = 'rgba(255, 246, 229, 0.14)';
    ctx.beginPath();
    ctx.roundRect(1088, 15, 82, 32, 8);
    ctx.roundRect(1178, 15, 88, 32, 8);
    ctx.fill();

    ctx.fillStyle = AUTUMN_PALETTE.gold;
    ctx.font = `bold 12px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(zh ? '[L] 中文' : '[L] LANG', 1129, 36);

    ctx.fillStyle = AUTUMN_PALETTE.parchment;
    ctx.fillText(zh ? (muted ? '[M] 静音' : '[M] 音效') : muted ? 'SOUND OFF' : 'SOUND ON', 1222, 36);
  }
  ctx.textAlign = 'center';

  // Stage transition announcement ribbon
  if (state.stageBannerTimer > 0) {
    const stageObj = STAGES[state.stageIndex - 1] || STAGES[0];
    const bannerHead = zh
      ? `进入第 ${stageObj.index} 关：${STAGE_ZH[stageObj.index].name}`
      : `STAGE ${stageObj.index}: ${stageObj.name.toUpperCase()}`;
    const bannerSub = zh ? STAGE_ZH[stageObj.index].subtitle : stageObj.subtitle;

    ctx.fillStyle = 'rgba(28, 14, 8, 0.86)';
    ctx.strokeStyle = AUTUMN_PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 275, 76, 550, 58, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = AUTUMN_PALETTE.gold;
    ctx.font = `bold 20px ${UI_FONT}`;
    ctx.fillText(bannerHead, w / 2, 102);
    ctx.fillStyle = AUTUMN_PALETTE.cream;
    ctx.font = `14px ${UI_FONT}`;
    ctx.fillText(bannerSub, w / 2, 124);
  }

  // Bottom control hint bar (pure ASCII pipes — zero full-width CJK glyph glitches!)
  ctx.fillStyle = 'rgba(22, 11, 6, 0.82)';
  ctx.fillRect(0, VIEWPORT.height - 34, w, 34);
  ctx.fillStyle = '#f5deb3';
  ctx.font = `bold 13px ${UI_FONT}`;
  ctx.textAlign = 'center';
  const bestText = zh ? `最高分: ${formatInt(bestScore)}` : `BEST: ${formatInt(bestScore)}`;
  const desktopHint = zh
    ? '移动: WASD/方向键/鼠标  |  跳跃躲火: 空格/左键  |  飞羽冲刺: Shift/右键  |  掩体互动: E  |  切换语言: L'
    : 'MOVE: WASD / Arrows / Mouse  |  JUMP: Space / Click  |  DASH: Shift / Right-Click  |  INTERACT: E  |  LANG: L';
  const footerText = isTouch ? bestText : `${desktopHint}  |  ${bestText}`;
  ctx.fillText(footerText, w / 2, VIEWPORT.height - 12);

  ctx.restore();
}

function drawHeartEmblem(ctx, x, y, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-12, -2, -13, -11, -5.5, -11);
  ctx.bezierCurveTo(-2, -11, 0, -7, 0, -5.5);
  ctx.bezierCurveTo(0, -7, 2, -11, 5.5, -11);
  ctx.bezierCurveTo(13, -11, 12, -2, 0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawTitleScreen(ctx, bestScore, lang = 'en', isTouch = false) {
  const cx = VIEWPORT.width / 2;
  const zh = lang === 'zh';
  ctx.save();

  ctx.fillStyle = 'rgba(18, 9, 4, 0.56)';
  ctx.fillRect(0, 0, VIEWPORT.width, VIEWPORT.height);

  const cardW = 760;
  const cardH = 496;
  const cardX = cx - cardW / 2;
  const cardY = 142;

  ctx.fillStyle = 'rgba(34, 17, 10, 0.94)';
  ctx.strokeStyle = AUTUMN_PALETTE.gold;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = AUTUMN_PALETTE.crimson;
  ctx.beginPath();
  ctx.roundRect(cx - 215, cardY - 22, 430, 44, 14);
  ctx.fill();
  ctx.fillStyle = AUTUMN_PALETTE.cream;
  ctx.font = `bold 17px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(zh ? '感恩节火鸡大逃亡 · 街机动作潜行' : 'THANKSGIVING TURKEY ESCAPE ARCADE', cx, cardY + 6);

  ctx.fillStyle = AUTUMN_PALETTE.gold;
  ctx.font = `bold 54px ${UI_FONT}`;
  ctx.fillText(zh ? '火鸡大逃亡' : 'GOBBLE GETAWAY', cx, cardY + 84);

  ctx.fillStyle = AUTUMN_PALETTE.parchment;
  ctx.font = `bold 19px ${UI_FONT}`;
  ctx.fillText(
    zh
      ? '甩开农夫塞拉斯  |  跳过烈焰烤箱  |  躲避感恩节飞刀！'
      : 'Outrun Farmer Silas  |  Leap Blazing Ovens  |  Dodge Carving Knives!',
    cx,
    cardY + 122,
  );

  const pillLabels = zh
    ? ['1. 阳光农庄 (0m)', '2. 备餐谷仓 (400m)', '3. 烈焰厨房 (800-1200m)']
    : ['1. Sunlit Farmyard (0m)', '2. Prep Barn (400m)', '3. Hearth Kitchen (800-1200m)'];
  for (let i = 0; i < 3; i += 1) {
    const px = cardX + 46 + i * 228;
    ctx.fillStyle = i === 0 ? '#6b3f1d' : i === 1 ? '#5c2d1a' : '#7a2318';
    ctx.strokeStyle = '#f0b456';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, cardY + 148, 212, 42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = AUTUMN_PALETTE.cream;
    ctx.font = `bold 14px ${UI_FONT}`;
    ctx.fillText(pillLabels[i], px + 106, cardY + 174);
  }

  const controls = zh
    ? [
        [isTouch ? '拖动摇杆' : 'WASD / 方向键 / 鼠标', '自由走位变道，灵活周旋'],
        [isTouch ? '点按「跳跃」' : '空格键 / 鼠标左键', '扑翼起跳，跃过烤箱火舌'],
        [isTouch ? '点按「冲刺」' : 'Shift / 鼠标右键', '飞羽无敌冲刺，瞬间拉开身位'],
        [isTouch ? '点按「互动」' : 'E / F 键（或点选道具）', '躲干草堆 / 拍面粉致盲 / 踩南瓜高跳'],
      ]
    : [
        [isTouch ? 'Drag the pad' : 'WASD / Arrows / Mouse', 'Steer Pippin Freely Across Lanes'],
        [isTouch ? 'Tap Jump' : 'SPACE / Left Click', 'Flutter-Jump Over Oven Flames'],
        [isTouch ? 'Tap Dash' : 'SHIFT / Right Click', 'Feather-Dash With Brief Invincibility'],
        [isTouch ? 'Tap Interact' : 'E / F Key (or Click Prop)', 'Hide in Hay, Burst Flour & Bounce'],
      ];
  for (let i = 0; i < controls.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = cardX + 54 + col * 334;
    const by = cardY + 212 + row * 68;
    ctx.fillStyle = 'rgba(255, 246, 229, 0.08)';
    ctx.beginPath();
    ctx.roundRect(bx, by, 318, 54, 10);
    ctx.fill();
    ctx.fillStyle = AUTUMN_PALETTE.gold;
    ctx.font = `bold 15px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(controls[i][0], bx + 16, by + 23);
    ctx.fillStyle = AUTUMN_PALETTE.cream;
    ctx.font = `14px ${UI_FONT}`;
    ctx.fillText(controls[i][1], bx + 16, by + 43);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97d';
  ctx.font = `bold 17px ${UI_FONT}`;
  const highScore = zh ? `历史最高分：${formatInt(bestScore)} 分` : `HIGH SCORE: ${formatInt(bestScore)} PTS`;
  const languageTip = zh ? '（按 L 键可随时切换中/英文）' : '(Press L for Chinese / English)';
  ctx.fillText(isTouch ? highScore : `${highScore}   ${languageTip}`, cx, cardY + 384);

  ctx.fillStyle = '#5b8c3e';
  ctx.strokeStyle = '#d9ffcb';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 240, cardY + 406, 480, 58, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 23px ${UI_FONT}`;
  const startTip = zh ? '开始逃亡  [按空格键 或 点击屏幕]' : 'START ESCAPE  [SPACE / CLICK]';
  const touchStartTip = zh ? '点按开始逃亡' : 'TAP TO START';
  ctx.fillText(isTouch ? touchStartTip : startTip, cx, cardY + 443);

  ctx.restore();
}

export function drawPauseOverlay(ctx, lang = 'en', isTouch = false) {
  const cx = VIEWPORT.width / 2;
  const zh = lang === 'zh';
  ctx.save();
  ctx.fillStyle = 'rgba(15, 8, 4, 0.68)';
  ctx.fillRect(0, 0, VIEWPORT.width, VIEWPORT.height);

  ctx.fillStyle = '#24120b';
  ctx.strokeStyle = AUTUMN_PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 240, 290, 480, 210, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = AUTUMN_PALETTE.gold;
  ctx.font = `bold 42px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(zh ? '游戏已暂停' : 'ESCAPE PAUSED', cx, 362);

  ctx.fillStyle = AUTUMN_PALETTE.cream;
  ctx.font = `19px ${UI_FONT}`;
  ctx.fillText(zh ? '农夫塞拉斯正在原地喘气…' : 'Farmer Silas is catching his breath...', cx, 408);

  ctx.fillStyle = '#ffd97d';
  ctx.font = `bold 20px ${UI_FONT}`;
  const resumeTip = zh ? '按 P、ESC 或 空格键 继续逃亡' : 'Press P, ESC or SPACE to Resume';
  const touchResumeTip = zh ? '点按继续逃亡' : 'Tap to Resume';
  ctx.fillText(isTouch ? touchResumeTip : resumeTip, cx, 460);
  ctx.restore();
}

export function drawEscapeOrCaughtEndScreen(ctx, state, bestScore, lang = 'en', isTouch = false) {
  const cx = VIEWPORT.width / 2;
  const escaped = state.outcome === 'escaped';
  const zh = lang === 'zh';
  ctx.save();

  ctx.fillStyle = escaped ? 'rgba(20, 38, 16, 0.66)' : 'rgba(34, 10, 8, 0.72)';
  ctx.fillRect(0, 0, VIEWPORT.width, VIEWPORT.height);

  const cardW = 720;
  const cardH = 470;
  const cardX = cx - cardW / 2;
  const cardY = 165;

  ctx.fillStyle = 'rgba(30, 16, 10, 0.95)';
  ctx.strokeStyle = escaped ? '#8ce99a' : '#ff8787';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = escaped ? '#2f7a32' : '#b82525';
  ctx.beginPath();
  ctx.roundRect(cx - 240, cardY - 24, 480, 48, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 21px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    zh
      ? escaped
        ? '逃出生天！成功跃入秋日枫叶林！'
        : '逃亡失败！差点变成感恩节烤火鸡！'
      : escaped
        ? 'FREEDOM! ESCAPED TO MAPLE WOODS!'
        : 'CAUGHT FOR THANKSGIVING DINNER!',
    cx,
    cardY + 8,
  );

  ctx.fillStyle = escaped ? AUTUMN_PALETTE.gold : '#ffa94d';
  ctx.font = `bold 46px ${UI_FONT}`;
  ctx.fillText(zh ? (escaped ? '火鸡大捷！' : '不幸落网！') : escaped ? 'TURKEY TRIUMPHANT!' : 'ROASTED & BASTED!', cx, cardY + 84);

  ctx.fillStyle = AUTUMN_PALETTE.parchment;
  ctx.font = `18px ${UI_FONT}`;
  const lossMsg = zh
    ? LOSS_ZH[state.causeOfLoss] || '在抵达厨房逃生窗前被农夫拦住了！'
    : state.causeOfLoss || 'Farmer Silas cornered Pippin before the kitchen window!';
  ctx.fillText(
    escaped
      ? zh
        ? '皮平一跃跳出厨房窗户，只留农夫举着空烤盘干瞪眼！'
        : 'Pippin vaulted out the kitchen window and left Farmer Silas holding an empty pan!'
      : lossMsg,
    cx,
    cardY + 122,
  );

  const rank = state.score >= 3800 ? 'S' : state.score >= 2500 ? 'A' : state.score >= 1400 ? 'B' : 'C';
  const stats = zh
    ? [
        ['本局总分', `${formatInt(state.score)} 分`],
        ['逃亡距离', `${Math.floor(state.distance)}m / ${ESCAPE_GOAL_METERS}m`],
        ['躲避飞刀', `${state.knivesDodged} 把（${state.closeShaves} 次极限擦弹）`],
        ['逃亡评级', `${rank} 级  |  最高 ${formatInt(bestScore)}`],
      ]
    : [
        ['FINAL SCORE', `${formatInt(state.score)} pts`],
        ['DISTANCE RUN', `${Math.floor(state.distance)}m / ${ESCAPE_GOAL_METERS}m`],
        ['KNIVES DODGED', `${state.knivesDodged} (${state.closeShaves} Close Shaves)`],
        ['ESCAPE RANK', `Rank ${rank}  |  Best ${formatInt(bestScore)}`],
      ];

  for (let i = 0; i < stats.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = cardX + 48 + col * 320;
    const by = cardY + 152 + row * 92;
    ctx.fillStyle = 'rgba(255, 246, 229, 0.09)';
    ctx.strokeStyle = 'rgba(255, 190, 59, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 304, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd97d';
    ctx.font = `bold 13px ${UI_FONT}`;
    ctx.fillText(stats[i][0], bx + 152, by + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 21px ${UI_FONT}`;
    ctx.fillText(stats[i][1], bx + 152, by + 56);
  }

  ctx.fillStyle = escaped ? '#5b8c3e' : '#d9531e';
  ctx.strokeStyle = '#fff6e5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 250, cardY + 372, 500, 62, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 23px ${UI_FONT}`;
  const retryTip = zh ? '再来一局 / 重新挑战  [空格键 或 点击]' : 'PLAY AGAIN / RESTART  [SPACE / CLICK]';
  const touchRetryTip = zh ? '点按再来一局' : 'TAP TO PLAY AGAIN';
  ctx.fillText(isTouch ? touchRetryTip : retryTip, cx, cardY + 412);

  ctx.restore();
}
