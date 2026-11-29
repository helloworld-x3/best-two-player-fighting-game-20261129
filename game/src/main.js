// Rooftop Rumble: the entry point. A fixed-step loop (60 steps a second),
// keyboard for both players, screens for title / fight / match end, and the
// ?shot= scenes the screenshots are taken from. No network, no assets: the
// whole game is this canvas and its modules.
import { VIEW } from './config.js';
import { PHASE, makeWorld, startMatch, stepWorld } from './world.js';
import { anyKeyPressed, clearPressed, installKeyboard, readPlayer, P1_MAP, P2_MAP } from './input.js';
import { drawGame } from './render.js';
import { makeParticles, spawnBlock, spawnDust, spawnHit, stepParticles } from './particles.js';
import { sfx, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
installKeyboard();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const world = makeWorld();
const particles = makeParticles();
let shotScreen = null;
let prevPhase = world.phase;
if (shotName) {
  const staged = stageShot(shotName, world);
  shotScreen = staged.screen;
  // A staged frame is frozen: draw it once and stop.
  drainEvents(world);
  drawGame(ctx, world, particles);
  if (status) status.textContent = `Rooftop Rumble, ${shotName} scene.`;
} else {
  let last = performance.now();
  let accumulator = 0;
  const STEP_MS = 1000 / 60;
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(100, now - last);
    last = now;
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP_MS && steps < 5) {
      tick();
      accumulator -= STEP_MS;
      steps += 1;
    }
    drawGame(ctx, world, particles);
  });
}

function drainEvents(worldToDrain) {
  for (const event of worldToDrain.events) {
    if (event.type === 'hit') spawnHit(particles, event.at, event.heavy, event.damage, event.combo);
    if (event.type === 'block') spawnBlock(particles, event.at);
  }
  worldToDrain.events.length = 0;
}

function tick() {
  // A screen change drops stale key edges: a movement key held through the
  // final K.O. must not count as a fresh press on the winner's screen.
  if (world.phase !== prevPhase) {
    if (world.phase === PHASE.TITLE || world.phase === PHASE.MATCH_END) clearPressed();
    prevPhase = world.phase;
  }
  if (world.phase === PHASE.TITLE) {
    if (anyKeyPressed()) {
      unlockAudio();
      sfx.bell();
      startMatch(world);
    }
    stepWorld(world, [{ move: 0 }, { move: 0 }]);
    return;
  }
  if (world.phase === PHASE.MATCH_END) {
    if (anyKeyPressed()) {
      unlockAudio();
      startMatch(world);
    }
    stepWorld(world, [{ move: 0 }, { move: 0 }]);
    return;
  }
  const p1 = readPlayer(P1_MAP);
  const p2 = readPlayer(P2_MAP);
  const before = [world.fighters[0].y, world.fighters[1].y];
  stepWorld(world, [p1, p2]);
  for (let i = 0; i < 2; i += 1) {
    const fighter = world.fighters[i];
    if (before[i] < 452 && fighter.y >= 452 && fighter.airborne === false) spawnDust(particles, fighter.x, 452, 5);
  }
  for (const event of world.events) {
    if (event.type === 'hit') {
      spawnHit(particles, event.at, event.heavy, event.damage, event.combo);
      sfx.hit(event.heavy);
    }
    if (event.type === 'block') {
      spawnBlock(particles, event.at);
      sfx.block();
    }
    if (event.type === 'bell') sfx.bell();
    if (event.type === 'ko') sfx.ko();
  }
  world.events.length = 0;
  stepParticles(particles, 1 / 60);
  if (status) {
    const [a, b] = world.fighters;
    status.textContent = `Round ${world.round}: ${a.def.name} ${a.health} health, ${b.def.name} ${b.health} health, ${Math.ceil(world.timer)} seconds left.`;
  }
}
