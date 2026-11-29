// Rooftop Rumble: the staged screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh match for a fixed
// number of steps, steered by a scripted autopilot, so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { PHASE, startMatch, stepWorld } from './world.js';
import { scriptedInput } from './input.js';

/** Tiny deterministic generator: the same scene every run. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Autopilot for one fighter: walk toward the other, jab in range, heavy
 * sometimes, block sometimes, jump rarely. `style` tunes aggression.
 */
function autopilot(world, index, style, random) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const input = { move: 0, jump: false, block: false, jab: false, heavy: false };
  if (me.state === 'attack' || me.state === 'hit' || me.state === 'down') return scriptedInput(input);
  if (gap > 90) {
    input.move = toward;
    if (random() < 0.01 * style.jumpiness) input.jump = true;
    return scriptedInput(input);
  }
  if (style.passive) return scriptedInput(input);
  if (style.defensive && random() < 0.45) {
    input.block = true;
    return scriptedInput(input);
  }
  if (gap <= 76 && random() < style.heavyChance) {
    input.heavy = true;
    return scriptedInput(input);
  }
  if (gap <= 58 && random() < (style.jabChance ?? 0.8)) {
    input.jab = true;
    return scriptedInput(input);
  }
  if (gap > 58) input.move = toward;
  return scriptedInput(input);
}

const STYLES = {
  play: [
    { heavyChance: 0.12, defensive: false, jumpiness: 0.5 },
    { heavyChance: 0.1, defensive: true, jumpiness: 0.4 },
  ],
  end: [
    { heavyChance: 0.4, jabChance: 0.95, defensive: false, jumpiness: 0.2 },
    { heavyChance: 0, defensive: false, jumpiness: 0, passive: true },
  ],
};

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title screen with both fighters idling. play: mid-fight, both
 * fighters hurt, a heavy about to land. end: the K.O. banner and the winner.
 */
export function stageShot(name, world) {
  const random = rng(name === 'end' ? 90210 : 424242);
  if (name !== 'play' && name !== 'end') {
    world.phase = PHASE.TITLE;
    world.time = 3.2;
    return { screen: PHASE.TITLE };
  }
  const styles = STYLES[name];
  startMatch(world);
  const limit = name === 'end' ? 60 * 58 : 60 * 6;
  for (let step = 0; step < limit; step += 1) {
    const inputs = [
      autopilot(world, 0, styles[0], random),
      autopilot(world, 1, styles[1], random),
    ];
    stepWorld(world, inputs);
    if (world.phase === PHASE.ROUND_END || world.phase === PHASE.MATCH_END) break;
  }
  if (name === 'play' && world.phase === PHASE.FIGHT) {
    // Keep playing until a hit lands, then freeze on it: the frame shows the
    // spark and the damage number, not two fighters waiting between attacks.
    for (let step = 0; step < 240 && world.phase === PHASE.FIGHT; step += 1) {
      const inputs = [
        autopilot(world, 0, styles[0], random),
        autopilot(world, 1, styles[1], random),
      ];
      stepWorld(world, inputs);
      if (world.events.some((e) => e.type === 'hit')) break;
    }
  }
  if (world.phase === PHASE.ROUND_END) {
    // Let the K.O. banner fade in and the loser fall flat before freezing.
    for (let step = 0; step < 30; step += 1) {
      stepWorld(world, [{ move: 0 }, { move: 0 }]);
    }
  }
  return { screen: world.phase };
}
