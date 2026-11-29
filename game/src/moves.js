// Rooftop Rumble: the move table. Each attack is one row: how far it reaches,
// how long it takes to come out, how long it stays dangerous, how long the
// attacker is stuck afterwards, and what it does on hit, on block, and in
// freeze frames. Jab is quick and short; heavy is slow, long and punishing.
export const MOVES = {
  jab: {
    key: 'jab',
    label: 'Jab',
    damage: 5,
    chip: 1,
    range: 58,
    startup: 4,
    active: 4,
    recovery: 9,
    hitstun: 13,
    blockstun: 7,
    knockback: 70,
    hitstop: 4,
    lunge: 26,
  },
  heavy: {
    key: 'heavy',
    label: 'Heavy',
    damage: 11,
    chip: 2,
    range: 76,
    startup: 11,
    active: 5,
    recovery: 19,
    hitstun: 20,
    blockstun: 11,
    knockback: 190,
    hitstop: 7,
    lunge: 44,
  },
};

/** Frames are counted in 60ths of a second, the game's fixed step. */
export function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}
