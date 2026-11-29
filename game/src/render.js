// Rooftop Rumble: everything drawn. The night rooftop (skyline, moon, string
// lights, neon sign), the two fighters in posed canvas figures, the HUD
// (health bars, round pips, timer), banners and the title / match-end screens.
import { ARENA, COLOURS, GROUND_Y, VIEW } from './config.js';
import { STATE } from './fighter.js';
import { PHASE } from './world.js';
import { drawParticles } from './particles.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** The night skyline behind the roof, drawn once per frame from fixed shapes. */
function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, COLOURS.skyTop);
  sky.addColorStop(0.55, COLOURS.skyMid);
  sky.addColorStop(1, COLOURS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Moon and its halo.
  ctx.fillStyle = 'rgba(255,233,168,0.18)';
  ctx.beginPath();
  ctx.arc(820, 66, 46, 0, TAU);
  ctx.fill();
  ctx.fillStyle = COLOURS.moon;
  ctx.beginPath();
  ctx.arc(820, 66, 30, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,150,80,0.5)';
  ctx.beginPath();
  ctx.arc(811, 59, 6, 0, TAU);
  ctx.arc(831, 75, 4, 0, TAU);
  ctx.fill();

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const stars = [[60, 48], [150, 90], [240, 40], [330, 70], [470, 36], [560, 80], [660, 44], [880, 150], [920, 60], [120, 150], [420, 110]];
  for (const [x, y] of stars) ctx.fillRect(x, y, 2, 2);

  // Far skyline with lit windows.
  const buildings = [
    [0, 300, 90, 150], [86, 250, 70, 200], [152, 320, 110, 130], [258, 270, 64, 180],
    [318, 330, 96, 120], [410, 290, 78, 160], [484, 340, 110, 110], [590, 280, 66, 170],
    [652, 330, 96, 120], [744, 300, 80, 150], [820, 260, 70, 190], [886, 320, 74, 130],
  ];
  ctx.fillStyle = '#141a38';
  for (const [x, y, w, h] of buildings) ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,214,120,0.75)';
  for (let i = 0; i < buildings.length; i += 1) {
    const [bx, by, bw, bh] = buildings[i];
    for (let wy = by + 14; wy < by + bh - 12; wy += 24) {
      for (let wx = bx + 10; wx < bx + bw - 10; wx += 20) {
        if ((i * 7 + wx + wy) % 3 === 0) ctx.fillRect(wx, wy, 7, 9);
      }
    }
  }
  // Antenna blinkers.
  const blink = Math.sin(time * 3) > 0;
  ctx.fillStyle = blink ? '#ff5d5d' : '#5d1a1a';
  ctx.fillRect(118, 242, 4, 4);
  ctx.fillRect(852, 252, 4, 4);

  // Water tower silhouette on the left.
  ctx.fillStyle = '#0e1330';
  ctx.fillRect(28, 296, 10, 60);
  ctx.fillRect(96, 296, 10, 60);
  ctx.beginPath();
  ctx.ellipse(67, 292, 44, 34, 0, 0, TAU);
  ctx.fill();
  ctx.fillRect(23, 292, 88, 10);

  // Neon sign, hung under the moon between the lights and the skyline.
  ctx.save();
  ctx.translate(798, 205);
  ctx.fillStyle = '#ff2e88';
  ctx.globalAlpha = 0.9 + Math.sin(time * 2.2) * 0.08;
  ctx.font = '900 20px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff2e88';
  ctx.shadowBlur = 14;
  ctx.fillText('ROOFTOP', 0, 0);
  ctx.fillStyle = '#37e6ff';
  ctx.shadowColor = '#37e6ff';
  ctx.fillText('RUMBLE', 0, 24);
  ctx.restore();

  // String lights across the roof.
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(480, 210, 960, 150);
  ctx.stroke();
  const bulbColours = ['#ffd94d', '#ff7ad9', '#37e6ff', '#8dff6e'];
  for (let i = 0; i < 13; i += 1) {
    const t = i / 12;
    const x = t * 960;
    const y = 150 + Math.sin(t * Math.PI) * 34;
    ctx.fillStyle = bulbColours[i % 4];
    ctx.shadowColor = bulbColours[i % 4];
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y + 8, 4, 0, TAU);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // The roof itself.
  ctx.fillStyle = COLOURS.roof;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = COLOURS.roofEdge;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = 20; x < VIEW.width; x += 90) ctx.fillRect(x, GROUND_Y + 14, 52, 3);
  // Puddle reflections.
  ctx.fillStyle = 'rgba(120,140,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(200, 500, 90, 8, 0, 0, TAU);
  ctx.ellipse(760, 508, 110, 9, 0, 0, TAU);
  ctx.fill();
  // Air-conditioning unit, right side.
  ctx.fillStyle = '#1a1530';
  ctx.fillRect(868, GROUND_Y - 42, 66, 42);
  ctx.fillStyle = '#2c2350';
  ctx.fillRect(876, GROUND_Y - 34, 50, 26);
  ctx.strokeStyle = '#453a75';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(880, GROUND_Y - 28 + i * 9);
    ctx.lineTo(922, GROUND_Y - 28 + i * 9);
    ctx.stroke();
  }
}

/** One fighter, posed by state. Drawn in feet-relative coordinates: the
 * origin is the fighter's feet, y grows downward, so a fallen fighter can
 * rotate around its feet and lie flat on the roof. */
function drawFighter(ctx, f) {
  const def = f.def;
  const h = 108 + def.tall;
  const bob = f.state === STATE.IDLE || f.state === STATE.WIN ? Math.sin(f.stateTime * 4) * 2 : 0;
  const fx = f.facing;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(f.x, f.y);

  // Shadow on the roof.
  const airK = f.airborne ? Math.max(0.35, 1 - (GROUND_Y - f.y) / 260) : 1;
  ctx.fillStyle = `rgba(0,0,0,${0.4 * airK})`;
  ctx.beginPath();
  ctx.ellipse(0, 8, 34 * airK, 6 * airK, 0, 0, TAU);
  ctx.fill();

  if (f.state === STATE.DOWN) {
    // Fallen flat: rotate the upright body around the feet until it lies
    // along the roof, backward, away from the direction faced.
    ctx.rotate(-fx * Math.PI * 0.5 * f.koFall);
    ctx.translate(0, -10);
  } else {
    const lean = f.state === STATE.HIT ? -fx * 0.22 : f.state === STATE.ATTACK && f.attack?.move.key === 'heavy' ? fx * 0.14 : 0;
    ctx.rotate(lean);
  }
  drawBody(ctx, f, def, h, bob, fx);
  ctx.restore();

  if (flash) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - h / 2, 30, h / 2, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawBody(ctx, f, def, h, bob, fx) {
  const hipY = -h * 0.42 + bob * 0.3;
  const shoulderY = -h * 0.82 + bob;
  const headY = -h * 0.94 + bob;
  const step = f.walkCycle;
  const front = fx; // forward x direction
  const back = -fx;

  // Legs.
  const legSwing = f.state === STATE.WALK ? Math.sin(step) * 12 : 0;
  const crouch = f.state === STATE.BLOCK ? 8 : 0;
  const airTuck = f.airborne ? 16 : 0;
  limb(ctx, 0, hipY, back * 12 - legSwing, 0, 9, def.dark);
  limb(ctx, 0, hipY, front * 12 + legSwing, -airTuck, 9, def.dark);
  // Shoes.
  ctx.fillStyle = '#efe6d8';
  ctx.beginPath();
  ctx.ellipse(back * 14 - legSwing, -2, 8, 4, 0, 0, TAU);
  ctx.ellipse(front * 14 + legSwing, -2 - airTuck, 8, 4, 0, 0, TAU);
  ctx.fill();

  // Torso: jacket with a belt line.
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.moveTo(-13, hipY + crouch * 0.4);
  ctx.quadraticCurveTo(-16, (hipY + shoulderY) / 2, -11, shoulderY);
  ctx.lineTo(11, shoulderY);
  ctx.quadraticCurveTo(16, (hipY + shoulderY) / 2, 13, hipY + crouch * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.dark;
  ctx.fillRect(-13, hipY - 4 + crouch * 0.4, 26, 5);
  // Chest emblem.
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(front * 4, shoulderY + 12, 3.5, 0, TAU);
  ctx.fill();

  // Head.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(front * 2, headY, 13, 0, TAU);
  ctx.fill();
  // Hair / headband.
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.arc(front * 1, headY - 4, 12, Math.PI, TAU);
  ctx.fill();
  if (f.def.id === 'vex') {
    ctx.fillStyle = def.accent;
    ctx.fillRect(-12, headY - 8, 24, 4);
    ctx.fillRect(back * 12 - 2, headY - 8, 10, 3);
  }
  // Eye.
  ctx.fillStyle = '#141414';
  ctx.beginPath();
  ctx.arc(front * 8, headY - 1, 2, 0, TAU);
  ctx.fill();

  // Arms, posed by state.
  const guardY = shoulderY + 14;
  if (f.state === STATE.BLOCK) {
    limb(ctx, 0, shoulderY + 4, front * 20, guardY + 4, 8, def.body);
    limb(ctx, 0, shoulderY + 4, front * 16, guardY - 8, 8, def.body);
    glove(ctx, front * 22, guardY + 4, def);
    glove(ctx, front * 18, guardY - 8, def);
    // Block shimmer.
    ctx.strokeStyle = 'rgba(155,232,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(front * 22, guardY - 2, 16, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === STATE.ATTACK && f.attack) {
    const move = f.attack.move;
    const frame = f.attack.frame;
    const extend = frame >= move.startup ? 1 : 0.35;
    if (move.key === 'jab') {
      const reach = 14 + 34 * extend;
      limb(ctx, 0, shoulderY + 6, front * reach, guardY - 2, 8, def.body);
      glove(ctx, front * (reach + 4), guardY - 2, def);
      limb(ctx, 0, shoulderY + 8, back * 8, guardY + 12, 8, def.body);
      glove(ctx, back * 10, guardY + 14, def);
    } else {
      // Heavy: a wide overhead swing.
      const reach = 16 + 44 * extend;
      const swingY = guardY - 26 * extend;
      limb(ctx, 0, shoulderY + 4, front * reach, swingY, 9, def.body);
      glove(ctx, front * (reach + 5), swingY, def);
      limb(ctx, 0, shoulderY + 6, back * 12, guardY + 14, 8, def.body);
      glove(ctx, back * 14, guardY + 16, def);
    }
  } else if (f.state === STATE.HIT) {
    limb(ctx, 0, shoulderY + 4, back * 16, guardY - 14, 8, def.body);
    limb(ctx, 0, shoulderY + 6, back * 10, guardY + 16, 8, def.body);
    glove(ctx, back * 18, guardY - 16, def);
    glove(ctx, back * 12, guardY + 18, def);
  } else if (f.state === STATE.WIN) {
    limb(ctx, 0, shoulderY + 4, front * 10, shoulderY - 34, 8, def.body);
    glove(ctx, front * 11, shoulderY - 38, def);
    limb(ctx, 0, shoulderY + 6, back * 14, guardY + 12, 8, def.body);
    glove(ctx, back * 16, guardY + 14, def);
  } else {
    // Idle / walk / jump guard.
    const swing = f.state === STATE.WALK ? Math.sin(step) * 5 : Math.sin(f.stateTime * 4) * 1.5;
    limb(ctx, 0, shoulderY + 4, front * 15, guardY - 4 + swing, 8, def.body);
    limb(ctx, 0, shoulderY + 6, front * 11, guardY + 12 - swing, 8, def.body);
    glove(ctx, front * 17, guardY - 4 + swing, def);
    glove(ctx, front * 13, guardY + 12 - swing, def);
  }
}

function glove(ctx, x, y, def) {
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(x, y, 6.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(x + 2, y + 2, 3, 0, TAU);
  ctx.fill();
}

function healthBar(ctx, x, y, w, health, alignRight, colour) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#2a2a3a';
  rr(ctx, x, y, w, 16, 4);
  ctx.fill();
  const ratio = Math.max(0, health / 100);
  const fillW = w * ratio;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, '#ffd94d');
  ctx.fillStyle = grad;
  if (alignRight) {
    rr(ctx, x + w - fillW, y, fillW, 16, 4);
  } else {
    rr(ctx, x, y, fillW, 16, 4);
  }
  ctx.fill();
  ctx.fillStyle = ratio < 0.3 ? '#ff5d5d' : '#ffffff';
  if (ratio < 0.3 && Math.floor(performance.now() / 300) % 2 === 0) {
    ctx.font = '900 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOW', x + w / 2, y + 12);
  }
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textAlign = 'left';
  ctx.font = '900 20px "Arial Black", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 4;
  ctx.strokeText(a.def.name, 36, 34);
  ctx.fillText(a.def.name, 36, 34);
  ctx.textAlign = 'right';
  ctx.strokeText(b.def.name, 924, 34);
  ctx.fillText(b.def.name, 924, 34);

  healthBar(ctx, 36, 44, 360, a.health, false, '#ff4d3d');
  healthBar(ctx, 564, 44, 360, b.health, true, '#19c8c2');

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = world.wins[0] > i ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(52 + i * 22, 78, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = world.wins[1] > i ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(908 - i * 22, 78, 7, 0, TAU);
    ctx.fill();
  }

  // Timer in the middle.
  ctx.fillStyle = COLOURS.hudBack;
  ctx.beginPath();
  ctx.moveTo(480, 30);
  ctx.lineTo(516, 44);
  ctx.lineTo(516, 72);
  ctx.lineTo(480, 86);
  ctx.lineTo(444, 72);
  ctx.lineTo(444, 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.timer)), 480, 66);

  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy', 36, 104);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · K jab · L heavy', 924, 104);
}

function drawBanner(ctx, banner) {
  const progress = banner.time / banner.total;
  const alpha = progress < 0.15 ? progress / 0.15 : progress > 0.8 ? (1 - progress) / 0.2 : 1;
  const scale = progress < 0.15 ? 0.8 + (progress / 0.15) * 0.2 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(VIEW.width / 2, 220);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 64px "Arial Black", sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 10;
  ctx.strokeText(banner.text, 0, 0);
  ctx.fillText(banner.text, 0, 0);
  if (banner.sub) {
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(banner.sub, 0, 34);
    ctx.fillText(banner.sub, 0, 34);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,10,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 78px "Arial Black", sans-serif';
  ctx.fillStyle = '#ff4d3d';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 10;
  ctx.strokeText('ROOFTOP', VIEW.width / 2, 170);
  ctx.fillText('ROOFTOP', VIEW.width / 2, 170);
  ctx.fillStyle = '#37e6ff';
  ctx.strokeText('RUMBLE', VIEW.width / 2, 248);
  ctx.fillText('RUMBLE', VIEW.width / 2, 248);
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two fighters. One roof. Best of three rounds.', VIEW.width / 2, 292);
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('VEX  vs  MARA', VIEW.width / 2, 322);

  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    ctx.font = '900 22px "Arial Black", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS ANY KEY TO FIGHT', VIEW.width / 2, 380);
  }
  ctx.font = '400 14px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G heavy', VIEW.width / 2, 424);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L heavy', VIEW.width / 2, 448);
  ctx.fillText('Block and take only 1–2 chip damage. Jump to dodge. Heavy hits hurt — if they land.', VIEW.width / 2, 478);
}

function drawMatchEnd(ctx, world) {
  const winner = world.fighters[world.matchWinner];
  ctx.fillStyle = 'rgba(8,10,28,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 60px "Arial Black", sans-serif';
  ctx.fillStyle = winner.def.body;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 10;
  ctx.strokeText(`${winner.def.name} WINS`, VIEW.width / 2, 200);
  ctx.fillText(`${winner.def.name} WINS`, VIEW.width / 2, 200);
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${world.wins[0]} — ${world.wins[1]}  ·  ${winner.def.title} owns the roof tonight`, VIEW.width / 2, 244);
  if (Math.sin(world.time * 4) > -0.2) {
    ctx.font = '900 20px "Arial Black", sans-serif';
    ctx.fillText('PRESS ANY KEY FOR A REMATCH', VIEW.width / 2, 300);
  }
}

/** Draw one frame. `world.time` drives the ambient animation. */
export function drawGame(ctx, world, particles) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStage(ctx, world.time);
  for (const fighter of world.fighters) drawFighter(ctx, fighter);
  drawParticles(ctx, particles);
  ctx.restore();

  if (world.phase !== PHASE.TITLE) drawHud(ctx, world);
  if (world.banner) drawBanner(ctx, world.banner);
  if (world.phase === PHASE.TITLE) drawTitle(ctx, world);
  if (world.phase === PHASE.MATCH_END) drawMatchEnd(ctx, world);
}
