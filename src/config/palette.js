// One palette for the whole map. Art refers to colours by name (`fill: 'stone'`),
// which become CSS variables (--c-stone). Dusk and night versions are derived
// automatically, so the day/night switch is just an attribute on <html>.

export const INK = '#2b2420';

export const PALETTE = {
  // sky & far distance
  sky: '#cfe6e1',
  skyline: '#a8c3c6',
  cloud: '#fbf9f1',
  // ground
  ground: '#b3b1cb',
  ground2: '#a6a4c1',
  path: '#e2dac8',
  lawn: '#94b08e',
  lawn2: '#7f9f7c',
  pond: '#7fb0b3',
  // stone & buildings
  stone: '#e9dfc7',
  stone2: '#d6c9a8',
  sand: '#e0cc9f',
  sand2: '#cbb383',
  brick: '#a8644f',
  no10: '#3a2d2a',
  no10b: '#4b3b36',
  roof: '#5f6a7d',
  roof2: '#7b5a52',
  wood: '#a87c55',
  woodDark: '#7b563c',
  iron: '#3d3a45',
  paper: '#fbf9f1',
  paper2: '#f1e9d6',
  // the Houses, the river, the brass
  commons: '#4f7a5a',
  commons2: '#3f6549',
  lords: '#8c2f2f',
  lords2: '#733030',
  thames: '#4b7f86',
  thames2: '#3f6f77',
  ripple: '#8fbcbd',
  gold: '#c9a24a',
  lamp: '#ffe8a3',
  // windows & interiors (these light up at night)
  win: '#6d8296',
  interior: '#5a4636',
  lampglass: '#f3eedc',
  // accents
  redbox: '#b23a3a',
  teal: '#5a9a94',
  mustard: '#d6b25a',
  coral: '#d98a6a',
  blue: '#6f8fb8',
  plum: '#8a6487',
  pink: '#dba9ab',
  grey: '#9a9aa8',
  leaf: '#6f9a6c',
  leaf2: '#5c8763',
  leaf3: '#86a875',
  skin1: '#f2cfa8',
  skin2: '#c98f62',
  skin3: '#8a5a3c',
  ink: INK,
};

const NAVY = '#1b1f4a';
const DUSK = '#6a4a7a';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

// colours that don't simply get darker
const KEEP = ['ink', 'lamp'];
const NIGHT = {
  sky: NAVY, skyline: '#2c3163', cloud: '#3a3f72',
  win: '#ffe8a3', interior: '#e3b467', lampglass: '#ffe8a3',
  paper: mix(PALETTE.paper, NAVY, 0.12), gold: mix(PALETTE.gold, NAVY, 0.2),
  ripple: '#5f8f99',
};
const DUSKY = {
  sky: '#e9b99f', skyline: '#b58a9a', cloud: '#f6d9c4',
  win: '#ffe8a3', interior: '#d9a760', lampglass: '#ffe8a3',
  paper: PALETTE.paper,
};

const OUTSIDE = ['sky', 'skyline', 'cloud'];

function vars(fn) {
  return Object.entries(PALETTE).map(([k, v]) => `--c-${k}:${fn(k, v)};`).join('');
}

export function paletteCss() {
  const day = vars((k, v) => v);
  const dusk = vars((k, v) => (KEEP.includes(k) ? v : DUSKY[k] ?? mix(v, DUSK, 0.26)));
  // indoors the lights are on whatever the hour; only the view out of the window changes
  const indoors = Object.entries(PALETTE).filter(([k]) => !OUTSIDE.includes(k)).map(([k, v]) => `--c-${k}:${v};`).join('') + '--glow:.45;';
  const night = vars((k, v) => (KEEP.includes(k) ? v : NIGHT[k] ?? mix(v, NAVY, 0.5)));
  return `:root{${day}--glow:0;--stars:0;--sun:1;--moon:0;--clouds:1;--bulb:.75}
:root[data-time="dusk"]{${dusk}--glow:.6;--stars:.25;--sun:.5;--moon:.4;--clouds:.8;--bulb:.9}
:root[data-time="night"]{${night}--glow:1;--stars:1;--sun:0;--moon:1;--clouds:.5;--bulb:1}
.indoors{${indoors}}
:root[data-time="dusk"] .indoors{--glow:.75}
:root[data-time="night"] .indoors{--glow:1}`;
}
