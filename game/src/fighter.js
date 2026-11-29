// Rooftop Rumble: one fighter. Holds position, velocity, health and the state
// machine (idle, walk, jump, block, attack, hit, down), and answers the two
// questions combat needs: "am I hitting the other fighter right now?" and
// "what happens when I get hit?".
import { ARENA, FIGHTER, GROUND_Y, STEP } from './config.js';
import { MOVES, moveDuration } from './moves.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  DOWN: 'down',
  WIN: 'win',
};

export function makeFighter(def, side, x) {
  return {
    def,
    side, // -1 faces right from the left, 1 faces left from the right
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    health: FIGHTER.health,
    state: STATE.IDLE,
    stateTime: 0,
    attack: null, // { move, frame } while attacking
    attackHasHit: false,
    airborne: false,
    blocking: false,
    walkCycle: 0,
    flash: 0,
    koFall: 0,
  };
}

export function fighterWidth() {
  return FIGHTER.width;
}

/** Start an attack if the fighter is free to act; returns true when it starts. */
export function startAttack(fighter, moveKey) {
  if (fighter.state === STATE.HIT || fighter.state === STATE.DOWN || fighter.state === STATE.ATTACK) return false;
  if (fighter.airborne) return false;
  const move = MOVES[moveKey];
  fighter.attack = { move, frame: 0 };
  fighter.attackHasHit = false;
  fighter.state = STATE.ATTACK;
  fighter.stateTime = 0;
  fighter.vx = fighter.facing * move.lunge * 4;
  return true;
}

/** The attack's fist is out and dangerous on these frames. */
export function attackIsActive(fighter) {
  if (!fighter.attack) return false;
  const { move, frame } = fighter.attack;
  return frame >= move.startup && frame < move.startup + move.active;
}

/** Horizontal reach of the fist this frame, from the fighter's centre. */
export function attackReach(fighter) {
  if (!fighter.attack) return 0;
  const { move, frame } = fighter.attack;
  if (frame < move.startup) return FIGHTER.width / 2 + 6;
  if (frame < move.startup + move.active) return fighter.attack.move.range;
  return FIGHTER.width / 2 + 10;
}

function applyHit(fighter, move, blocked, direction) {
  const damage = blocked ? move.chip : move.damage;
  fighter.health = Math.max(0, fighter.health - damage);
  fighter.attack = null;
  fighter.state = STATE.HIT;
  fighter.stateTime = 0;
  fighter.hitstunLeft = blocked ? move.blockstun : move.hitstun;
  fighter.blockedHit = blocked;
  fighter.flash = blocked ? 2 : 5;
  fighter.vx = direction * (blocked ? move.knockback * 0.4 : move.knockback);
  if (!blocked) fighter.vy = 0;
  if (fighter.health <= 0) {
    fighter.state = STATE.DOWN;
    fighter.stateTime = 0;
    fighter.vx = direction * 260;
    fighter.vy = -260;
    fighter.airborne = true;
  }
  return damage;
}

/** Resolve one attack against its target. Returns 'hit' | 'block' | 'miss' | null. */
export function resolveAttack(attacker, defender) {
  if (!attackIsActive(attacker) || attacker.attackHasHit) return null;
  const gap = Math.abs(defender.x - attacker.x) - FIGHTER.width / 2 - FIGHTER.width / 2;
  const inRange = gap <= attacker.attack.move.range - FIGHTER.width / 2;
  const sameHeight = !defender.airborne || defender.y > GROUND_Y - 40;
  if (!inRange || !sameHeight) return null;
  attacker.attackHasHit = true;
  const direction = defender.x >= attacker.x ? 1 : -1;
  const blocked = defender.state === STATE.BLOCK && defender.facing === -direction;
  const damage = applyHit(defender, attacker.attack.move, blocked, direction);
  return { result: blocked ? 'block' : 'hit', damage, move: attacker.attack.move };
}

export function fighterIsDown(fighter) {
  return fighter.health <= 0;
}

/** One fixed step of movement and state time. Input is ignored while busy. */
export function stepFighter(fighter, input, dt) {
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash -= 1;

  if (fighter.state === STATE.WIN) {
    // Victory pose: planted, fist in the air, no input accepted.
    fighter.vx = 0;
    return;
  }

  if (fighter.state === STATE.DOWN) {
    fighter.koFall = Math.min(1, fighter.koFall + dt * 3);
    fighter.vy += 1500 * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.airborne = false;
    }
    fighter.x += fighter.vx * dt;
    fighter.vx *= 0.86;
    fighter.x = Math.max(ARENA.left, Math.min(ARENA.right, fighter.x));
    return;
  }

  if (fighter.state === STATE.HIT) {
    fighter.hitstunLeft -= 1;
    fighter.x += fighter.vx * dt;
    fighter.vx *= 0.8;
    fighter.x = Math.max(ARENA.left, Math.min(ARENA.right, fighter.x));
    if (fighter.hitstunLeft <= 0) {
      fighter.state = STATE.IDLE;
      fighter.stateTime = 0;
      fighter.vx = 0;
    }
    return;
  }

  if (fighter.state === STATE.ATTACK) {
    fighter.attack.frame += 1;
    fighter.x += fighter.vx * dt;
    fighter.vx *= 0.82;
    fighter.x = Math.max(ARENA.left, Math.min(ARENA.right, fighter.x));
    if (fighter.attack.frame >= moveDuration(fighter.attack.move)) {
      fighter.attack = null;
      fighter.state = STATE.IDLE;
      fighter.stateTime = 0;
      fighter.vx = 0;
    }
    return;
  }

  // Free to act: walk, jump, block, or start an attack.
  if (input.jab && startAttack(fighter, 'jab')) return;
  if (input.heavy && startAttack(fighter, 'heavy')) return;

  fighter.blocking = input.block && !fighter.airborne;
  fighter.state = fighter.blocking ? STATE.BLOCK : STATE.IDLE;

  if (!fighter.blocking) {
    fighter.vx = input.move * FIGHTER.walkSpeed;
    if (input.move !== 0) {
      fighter.state = STATE.WALK;
      fighter.walkCycle += dt * 11;
    }
  } else {
    fighter.vx = 0;
  }

  if (input.jump && !fighter.airborne) {
    fighter.vy = -FIGHTER.jumpSpeed;
    fighter.airborne = true;
    fighter.state = STATE.JUMP;
  }

  if (fighter.airborne) {
    fighter.vy += FIGHTER.gravity * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.airborne = false;
      fighter.state = STATE.IDLE;
    } else {
      fighter.state = STATE.JUMP;
    }
  }

  fighter.x += fighter.vx * dt;
  fighter.x = Math.max(ARENA.left, Math.min(ARENA.right, fighter.x));
}
