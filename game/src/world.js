// Rooftop Rumble: the match. Owns the two fighters, the round clock, the
// best-of-three score, hitstop freeze frames, screen shake and the event log
// the renderer and the sound player read. One fixed step at a time.
import { ARENA, FIGHTERS, GROUND_Y, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { STATE, attackIsActive, fighterIsDown, makeFighter, resolveAttack, stepFighter } from './fighter.js';

export const PHASE = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

export function makeWorld() {
  return {
    phase: PHASE.TITLE,
    time: 0,
    round: 1,
    wins: [0, 0],
    timer: ROUND_TIME,
    fighters: [
      makeFighter(FIGHTERS[0], 0, 300),
      makeFighter(FIGHTERS[1], 1, 660),
    ],
    hitstop: 0,
    shake: 0,
    banner: null, // { text, sub, time, total }
    events: [], // consumed by audio + particles each step
    roundWinner: -1,
    matchWinner: -1,
    combo: [0, 0],
    lastHitBy: -1,
  };
}

export function startMatch(world) {
  world.phase = PHASE.INTRO;
  world.time = 0;
  world.round = 1;
  world.wins = [0, 0];
  world.timer = ROUND_TIME;
  world.matchWinner = -1;
  world.combo = [0, 0];
  resetRound(world);
  showBanner(world, 'ROUND 1', 'VEX vs MARA', 1.4);
}

function resetRound(world) {
  world.fighters = [
    makeFighter(FIGHTERS[0], 0, 300),
    makeFighter(FIGHTERS[1], 1, 660),
  ];
  world.timer = ROUND_TIME;
  world.hitstop = 0;
  world.shake = 0;
  world.roundWinner = -1;
  world.combo = [0, 0];
  world.lastHitBy = -1;
}

function showBanner(world, text, sub, seconds) {
  world.banner = { text, sub, time: 0, total: seconds };
}

function endRound(world, winner) {
  world.roundWinner = winner;
  world.wins[winner] += 1;
  world.phase = PHASE.ROUND_END;
  world.time = 0;
  const loser = world.fighters[1 - winner];
  const champ = world.fighters[winner];
  champ.state = STATE.WIN;
  champ.stateTime = 0;
  if (loser.state !== STATE.DOWN) {
    loser.state = STATE.DOWN;
    loser.stateTime = 0;
  }
  world.events.push({ type: 'ko', winner });
  world.shake = 14;
  if (world.wins[winner] >= ROUNDS_TO_WIN) {
    world.matchWinner = winner;
    showBanner(world, 'K.O.!', `${champ.def.name} TAKES THE ROOF`, 2.2);
  } else {
    showBanner(world, 'K.O.!', `${champ.def.name} takes round ${world.round}`, 2.2);
  }
}

function timeUp(world) {
  const [a, b] = world.fighters;
  const winner = a.health === b.health ? (a.x < b.x ? 0 : 1) : a.health > b.health ? 0 : 1;
  endRound(world, winner);
  if (world.banner) world.banner.text = 'TIME UP';
}

function keepApart(a, b) {
  const minGap = 40;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.max(ARENA.left, a.x - dir * push);
    b.x = Math.min(ARENA.right, b.x + dir * push);
  }
}

/** One fixed step. `inputs` is [p1, p2] in the readPlayer shape. */
export function stepWorld(world, inputs) {
  world.events.length = 0;
  if (world.banner) {
    world.banner.time += STEP;
    if (world.banner.time >= world.banner.total) world.banner = null;
  }
  if (world.shake > 0) world.shake *= 0.86;
  if (world.shake < 0.3) world.shake = 0;

  if (world.phase === PHASE.TITLE || world.phase === PHASE.MATCH_END) {
    idleDance(world);
    return;
  }

  if (world.phase === PHASE.INTRO) {
    world.time += STEP;
    idleDance(world);
    if (world.time >= 1.5) {
      world.phase = PHASE.FIGHT;
      world.time = 0;
      showBanner(world, 'FIGHT!', '', 0.7);
      world.events.push({ type: 'bell' });
    }
    return;
  }

  if (world.phase === PHASE.ROUND_END) {
    world.time += STEP;
    stepFighter(world.fighters[0], { move: 0 }, STEP);
    stepFighter(world.fighters[1], { move: 0 }, STEP);
    if (world.time >= 2.6) {
      if (world.matchWinner >= 0) {
        world.phase = PHASE.MATCH_END;
        world.time = 0;
      } else {
        world.round += 1;
        world.phase = PHASE.INTRO;
        world.time = 0;
        resetRound(world);
        showBanner(world, `ROUND ${world.round}`, '', 1.4);
      }
    }
    return;
  }

  // FIGHT
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return;
  }
  world.time += STEP;
  world.timer -= STEP;
  if (world.timer <= 0) {
    world.timer = 0;
    timeUp(world);
    return;
  }

  const [a, b] = world.fighters;
  // Face each other, always.
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;

  stepFighter(a, inputs[0], STEP);
  stepFighter(b, inputs[1], STEP);
  keepApart(a, b);

  // Attacks resolve after both have moved.
  for (let i = 0; i < 2; i += 1) {
    const attacker = world.fighters[i];
    const defender = world.fighters[1 - i];
    if (!attackIsActive(attacker)) continue;
    const outcome = resolveAttack(attacker, defender);
    if (!outcome) continue;
    world.hitstop = outcome.move.hitstop;
    world.shake = outcome.result === 'hit' ? outcome.move.hitstop * 0.9 : 3;
    if (outcome.result === 'hit') {
      world.combo[i] += 1;
      world.lastHitBy = i;
      world.events.push({
        type: 'hit',
        at: { x: defender.x - defender.facing * 20, y: defender.y - 70 },
        damage: outcome.damage,
        heavy: outcome.move.key === 'heavy',
        combo: world.combo[i],
      });
    } else {
      world.combo[i] = 0;
      world.events.push({
        type: 'block',
        at: { x: defender.x - defender.facing * 26, y: defender.y - 70 },
      });
    }
    if (fighterIsDown(defender)) {
      endRound(world, i);
      return;
    }
  }
  // A combo lives only while the other fighter is still reeling: once they
  // have stood free for a moment, the count breaks.
  for (let i = 0; i < 2; i += 1) {
    const defender = world.fighters[1 - i];
    if (world.combo[i] > 0 && defender.state !== STATE.HIT && defender.stateTime > 0.3) {
      world.combo[i] = 0;
    }
  }
}

/** Title and match-end screens keep the fighters idling in place. */
function idleDance(world) {
  world.time += STEP;
  for (const fighter of world.fighters) {
    fighter.stateTime += STEP;
    fighter.walkCycle += STEP * 2;
  }
}

export function roundWins(world, index) {
  return world.wins[index];
}

export function isFightOver(world) {
  return world.phase === PHASE.MATCH_END;
}
