// Rooftop Rumble: the numbers that tune the whole fight. One place for every
// constant, so a balance pass touches this file and nothing else.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const ARENA = { left: 56, right: 904 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

export const FIGHTER = {
  width: 44,
  height: 108,
  walkSpeed: 235,
  jumpSpeed: 560,
  gravity: 1500,
  health: 100,
};

export const COLOURS = {
  skyTop: '#0b1026',
  skyMid: '#1b2350',
  skyLow: '#3a2b5e',
  moon: '#ffe9a8',
  roof: '#241d33',
  roofEdge: '#171224',
  p1: '#ff4d3d',
  p1Dark: '#a11f16',
  p1Skin: '#f2c19b',
  p2: '#19c8c2',
  p2Dark: '#0b6e6a',
  p2Skin: '#8a5a3b',
  spark: '#ffd94d',
  hudBack: '#10101c',
};

/** The two fighters: name, colours, and the little silhouette differences. */
export const FIGHTERS = [
  {
    id: 'vex',
    name: 'VEX',
    title: 'Rooftop Runner',
    body: COLOURS.p1,
    dark: COLOURS.p1Dark,
    skin: COLOURS.p1Skin,
    hair: '#2b1a12',
    accent: '#ffd94d',
    tall: 0,
    jabDamage: 5,
    heavyDamage: 10,
  },
  {
    id: 'mara',
    name: 'MARA',
    title: 'Neon Brawler',
    body: COLOURS.p2,
    dark: COLOURS.p2Dark,
    skin: COLOURS.p2Skin,
    hair: '#101418',
    accent: '#ff7ad9',
    tall: 6,
    jabDamage: 5,
    heavyDamage: 12,
  },
];
