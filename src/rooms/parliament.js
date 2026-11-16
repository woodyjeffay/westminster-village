// Rooms in and around the Palace: the two chambers, Committee Corridor,
// inside Big Ben, and the pier on the Thames.

import { W, H, room, panelling, gothicWindow, pendant, chandelier, frame, bust, backOfHead, sashWindow, wallClock, tag, turning, pick } from './kit.js';
import { boat } from '../map/buildings/river.js';
import { pigeon } from '../map/sprites.js';

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * A debating chamber seen from the Bar of the House, looking down the floor
 * between the two sides towards the chair at the far end.
 * colours: floor, seat, back; `far` draws whatever stands at the far end.
 */
function chamber(p, { floor, seat, back, wall, far, centre, gallery = true, coats = [] }) {
  let s = room(p, { wall: 'woodDark', floor, floorY: 440, skirting: 'woodDark' });
  // the far wall: windows above, the press and public galleries, panelling below
  s += p.rect(330, 20, 540, 430, { fill: wall });
  for (let x = 360; x < 840; x += 80) s += gothicWindow(p, x, 70, 44, 150);
  s += panelling(p, 330, 870, 290, 440, { fill: 'wood', step: 77 });
  if (gallery) {
    for (let i = 0; i < 11; i++) s += bust(p, 360 + i * 48 + p.j(6), 300, 0.5);
    s += p.rect(330, 292, 540, 18, { fill: 'woodDark', sw: 3 });
    for (let x = 340; x < 870; x += 20) s += p.line([[x, 310], [x, 328]], { sw: 1.6, wob: 0.3 });
    s += p.line([[330, 328], [870, 328]], { sw: 3 });
  }
  // the side walls, with windows high up
  for (const [x, y, w, h] of [[150, 70, 46, 150], [236, 84, 40, 130]]) {
    s += gothicWindow(p, x, y, w, h) + gothicWindow(p, W - x - w, y, w, h);
  }
  // a beamed ceiling and lamps
  s += p.rect(-20, -20, W + 40, 52, { fill: 'woodDark', sw: 3 });
  for (const x of [80, 330, 600, 870, 1120]) s += p.line([[x, 32], [x + (x - 600) * 0.15, -20]], { sw: 2.4 });
  for (const x of [420, 780]) s += pendant(p, x, 32, 70);
  s += chandelier(p, 600, 120, 110);

  // the floor, with the two red lines you mustn't step over
  const fl = [[470, 440], [730, 440], [900, H + 20], [300, H + 20]];
  s += p.poly(fl, { fill: floor, sw: 3 });
  s += p.line([[492, 444], [372, H + 20]], { sw: 4, stroke: 'lords', wob: 1 }) + p.line([[708, 444], [828, H + 20]], { sw: 4, stroke: 'lords', wob: 1 });

  // far end: the Speaker's chair or the throne
  s += far;

  // the benches: four tiers each side, outermost first so the nearer ones overlap
  const line = (k) => ({ far: [470 - k * 34, 440 - k * 22], near: [300 - k * 128, H + 20 - k * 30] });
  const P = (k, u) => { const L = line(k); return [lerp(L.far[0], L.near[0], u), lerp(L.far[1], L.near[1], u)]; };
  const side = (coat) => {
  const sides = [];
  for (let k = 3; k >= 0; k--) {
    let t = '';
    const seatPts = [P(k, 0), P(k, 1.05), P(k + 0.62, 1.05), P(k + 0.62, 0)];
    const backPts = [P(k + 0.62, 0), P(k + 0.62, 1.05), [P(k + 1, 1.05)[0], P(k + 1, 1.05)[1] - 70], [P(k + 1, 0)[0], P(k + 1, 0)[1] - 22]];
    t += p.poly(backPts, { fill: back, sw: 3 }) + p.poly(seatPts, { fill: seat, sw: 3 });
    t += p.line([P(k + 0.62, 0), P(k + 0.62, 1.05)], { sw: 2, op: 0.5 });
    // MPs sitting along it, smaller as they get further away
    const n = 7 + k;
    for (let i = 0; i < n; i++) {
      if (p.rnd() < 0.18) continue;
      const u = 0.04 + (i / n) * 0.96 + p.j(0.02);
      const [x, y] = P(k + 0.68, u);
      t += bust(p, x, y + 4, lerp(0.42, 1.55, u * u), { paper: p.rnd() < 0.2, coat: coat?.() });
    }
    sides.push(t);
  }
  return sides.join('');
  };
  // the left side, then the right side drawn the same way but flipped over
  s += side(coats[0]);
  s += `<g transform="translate(${W} 0) scale(-1 1)">${side(coats[1])}</g>`;

  // the table of the House down the middle
  s += centre;
  return s;
}

function table(p, { boxes = true, mace = true } = {}) {
  let s = '';
  s += p.poly([[548, 470], [652, 470], [700, 640], [500, 640]], { fill: 'wood', sw: 3 });
  s += p.poly([[500, 640], [700, 640], [700, 660], [500, 660]], { fill: 'woodDark', sw: 3 });
  // clerks at the far end, in wigs
  for (const x of [574, 600, 626]) s += bust(p, x, 478, 0.5, { hair: 'paper', coat: 'iron' });
  s += p.poly([[548, 470], [652, 470], [656, 486], [544, 486]], { fill: 'woodDark', sw: 2.4 });
  // papers
  for (let i = 0; i < 6; i++) s += p.rect(556 + p.rnd() * 70, 500 + p.rnd() * 100, 20, 14, { fill: 'paper', sw: 1.6, wob: 0.4 });
  if (boxes) {
    s += `<g data-spot="despatch-gov">${p.rect(508, 590, 52, 36, { fill: 'woodDark', sw: 2.6 })}${p.rect(512, 594, 44, 10, { fill: 'gold', sw: 1.8 })}</g>`;
    s += `<g data-spot="despatch-opp">${p.rect(640, 590, 52, 36, { fill: 'woodDark', sw: 2.6 })}${p.rect(644, 594, 44, 10, { fill: 'gold', sw: 1.8 })}</g>`;
  }
  if (mace) {
    s += p.line([[560, 646], [640, 646]], { sw: 7, stroke: 'gold', wob: 0.3 }) + p.line([[560, 646], [640, 646]], { sw: 2, op: 0.4 });
    s += p.circ(644, 645, 9, { fill: 'gold', sw: 2.2 }) + p.poly([[640, 636], [644, 628], [648, 636]], { fill: 'gold', sw: 1.6 });
  }
  return s;
}

// MPs dressed in their parties' colours: the government on the Speaker's right
// (your left, looking from the Bar), everyone else opposite, in proportion
function partyCoats(p, parties) {
  if (!parties?.length) return [];
  const [gov, ...rest] = parties.filter((x) => x.short !== 'Spk');
  const total = rest.reduce((a, x) => a + x.seats, 0);
  const other = () => { let r = p.rnd() * total; for (const x of rest) { if ((r -= x.seats) < 0) return x.colour; } return rest[0].colour; };
  return [() => gov.colour, other];
}

export function commons(p, data = {}) {
  // the Speaker's chair under its carved canopy
  let far = '';
  far += p.poly([[560, 440], [640, 440], [640, 280], [628, 230], [600, 190], [572, 230], [560, 280]], { fill: 'woodDark', sw: 3 });
  far += p.line([[600, 190], [600, 170]], { sw: 3 }) + p.circ(600, 166, 6, { fill: 'gold', sw: 2 });
  far += p.rect(572, 300, 56, 90, { fill: 'commons', sw: 2.6 });
  far += bust(p, 600, 410, 0.72, { coat: 'iron', hair: 'grey' });
  far += p.rect(566, 404, 68, 36, { fill: 'wood', sw: 2.6 });
  far += tag(p, 600, 260, 'Order!', { size: 15, rot: -4 });
  return chamber(p, { floor: 'commons2', seat: 'commons', back: 'leaf2', wall: 'wood', far, centre: table(p), coats: partyCoats(p, data.parties) });
}

export function lords(p) {
  // the gilded throne, the canopy and the woolsack in front
  let far = '';
  far += p.poly([[500, 440], [700, 440], [700, 230], [600, 150], [500, 230]], { fill: 'gold', sw: 3 });
  far += p.poly([[524, 440], [676, 440], [676, 250], [600, 186], [524, 250]], { fill: 'lords', sw: 2.6 });
  for (let x = 534; x < 676; x += 22) far += p.line([[x, 256], [x, 430]], { sw: 1.6, stroke: 'gold', op: 0.8 });
  far += p.poly([[570, 440], [630, 440], [630, 330], [600, 300], [570, 330]], { fill: 'gold', sw: 2.8 });
  far += p.circ(600, 278, 13, { fill: 'gold', sw: 2.2 }) + p.poly([[588, 268], [594, 254], [600, 264], [606, 254], [612, 268]], { fill: 'gold', sw: 1.8 });
  for (const x of [512, 688]) far += chandelier(p, x, 210, 46);
  // the woolsack: a big red cushion with the Lord Speaker on it
  let centre = table(p, { boxes: false, mace: false });
  centre += p.blob([[520, 452], [680, 452], [692, 470], [680, 492], [520, 492], [508, 470]], { fill: 'lords', sw: 3 });
  centre += p.line([[540, 470], [660, 470]], { sw: 1.6, op: 0.35 });
  centre += bust(p, 600, 466, 0.62, { coat: 'iron', hair: 'paper' });
  return chamber(p, { floor: 'lords2', seat: 'lords', back: 'brick', wall: 'gold', far, centre });
}

export function committees(p, data = {}) {
  let s = room(p, { wall: 'paper2', floor: 'commons2', floorY: 520 });
  s += panelling(p, -20, W + 20, 330, 498, { step: 96 });
  for (const x of [40, 1040]) s += sashWindow(p, x, 90, 120, 180, { curtain: 'commons' });
  // a very large painting of a very old meeting
  const painting = (() => {
    let t = p.rect(0, 0, 360, 170, { fill: 'leaf3', sw: 0 });
    t += p.poly([[0, 120], [90, 90], [200, 110], [360, 80], [360, 170], [0, 170]], { fill: 'leaf2', sw: 2 });
    for (let i = 0; i < 9; i++) t += bust(p, 30 + i * 38, 150, 0.6, { coat: pick(p, ['lords', 'woodDark', 'iron']) });
    return t;
  })();
  s += frame(p, 420, 62, 360, 170, { inner: painting });
  s += wallClock(p, 300, 140, 30);
  s += pendant(p, 220, -20, 110) + pendant(p, 980, -20, 110);

  // the members round the horseshoe, then the table in front of them
  const cx = 600, cy = 470, rx = 360, ry = 120;
  const arc = (a) => [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1.08 + (i / 10) * 0.84);
    const [x, y] = arc(a);
    s += bust(p, x, y - 4, i === 5 ? 1.05 : 0.92, { paper: p.rnd() < 0.3 });
  }
  let d = '';
  for (let i = 0; i <= 24; i++) { const [x, y] = arc(Math.PI * (1.02 + (i / 24) * 0.96)); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  s += `<path d="${d}" stroke-width="64" fill="none"/><path d="${d}" transform="translate(0 18)" stroke-width="56" style="stroke:var(--c-woodDark)" fill="none"/>`;
  s += `<path d="${d}" transform="translate(0 18)" stroke-width="50" style="stroke:var(--c-woodDark)" fill="none"/><path d="${d}" stroke-width="56" style="stroke:var(--c-wood)" fill="none"/>`;
  for (let i = 0; i <= 10; i++) {
    const [x, y] = arc(Math.PI * (1.08 + (i / 10) * 0.84));
    s += p.rect(x - 22, y + 20, 44, 14, { fill: 'paper', sw: 2 });
    if (i % 3 === 0) s += p.rect(x + 12, y - 6, 8, 18, { fill: 'pond', sw: 1.8, wob: 0.3 });
  }
  s += p.rect(588, 344, 24, 8, { fill: 'woodDark', sw: 2 }) + p.line([[600, 344], [612, 330]], { sw: 3 });
  s += tag(p, 600, 410, (data.sessions?.[0]?.committee || 'Evidence session').replace(/ \(Joint Committee\)| Committee$/, '').slice(0, 34), { size: 16, rot: 1.5 });

  // the witnesses' table, nearest to you
  s += p.rect(240, 640, 720, 40, { fill: 'wood', sw: 3 }) + p.rect(240, 680, 720, 100, { fill: 'woodDark', sw: 3 });
  s += p.poly([[880, 640], [896, 584], [918, 584], [930, 640]], { fill: 'ripple', sw: 2.4, op: 0.85 });
  for (const [x, coat, hair] of [[430, 'plum', 'iron'], [600, 'mustard', 'grey'], [770, 'teal', 'woodDark']]) {
    s += p.line([[x + 46, 640], [x + 46, 596], [x + 30, 586]], { sw: 3 }) + p.circ(x + 28, 584, 5, { fill: 'iron', sw: 2 });
    s += backOfHead(p, x, 664, 1.7, { coat, hair });
  }
  s += p.rect(300, 618, 58, 22, { fill: 'coral', sw: 2.4 }) + p.rect(306, 600, 46, 20, { fill: 'paper', sw: 2.2 });
  return s;
}

export function bigBen(p, data = {}) {
  let s = room(p, { wall: 'stone2', floor: 'woodDark', floorY: 690 });
  // brickwork
  for (let y = 30; y < 680; y += 34) for (let x = (y / 34) % 2 ? -40 : 0; x < W; x += 80) s += p.line([[x, y], [x + 60, y]], { sw: 1.6, op: 0.25, wob: 0.6 });
  // the back of the clock face: glass lit from behind, numbers reversed
  const cx = 600, cy = 320, r = 250;
  s += `<circle class="glow" cx="${cx}" cy="${cy}" r="${r + 120}" fill="url(#roomGlow)" stroke="none" style="opacity:calc(.35 + var(--glow) * .6)"/>`;
  s += p.circ(cx, cy, r + 26, { fill: 'iron', sw: 4 });
  s += p.circ(cx, cy, r, { fill: 'lampglass', sw: 3 });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, r0 = i % 5 ? r * 0.88 : r * 0.82;
    s += p.line([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95]], { sw: i % 5 ? 1.6 : 3, wob: 0.2 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    s += p.line([[cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2], [cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8]], { sw: 2.4, op: 0.45 });
  }
  const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  NUM.forEach((n, i) => {
    const a = -Math.PI / 2 - (i / 12) * Math.PI * 2; // anticlockwise: we're looking from behind
    const x = cx + Math.cos(a) * r * 0.7, y = cy + Math.sin(a) * r * 0.7 + 10;
    s += `<text x="0" y="0" class="hand" font-size="34" text-anchor="middle" style="fill:var(--c-iron);opacity:.55" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(-1 1)">${n}</text>`;
  });
  s += p.circ(cx, cy, r * 0.2, { sw: 2.4, op: 0.5 });
  // the hands' shadows: the long one creeps round
  s += p.line([[cx, cy], [cx - 120, cy - 70]], { sw: 12, stroke: 'iron' });
  s += turning(p.line([[cx, cy], [cx, cy - r * 0.86]], { sw: 8, stroke: 'iron' }), cx, cy, 240, true);
  s += p.circ(cx, cy, 14, { fill: 'iron', sw: 3 });
  // gears, turning
  const gear = (x, y, rr, n, secs, rev) => {
    let g = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g += p.rect(x + Math.cos(a) * rr - 7, y + Math.sin(a) * rr - 7, 14, 14, { fill: 'gold', sw: 2, wob: 0.3 });
    }
    g += p.circ(x, y, rr, { fill: 'gold', sw: 3 }) + p.circ(x, y, rr * 0.35, { fill: 'stone2', sw: 2.4 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; g += p.line([[x + Math.cos(a) * rr * 0.35, y + Math.sin(a) * rr * 0.35], [x + Math.cos(a) * rr * 0.9, y + Math.sin(a) * rr * 0.9]], { sw: 3 }); }
    return turning(g, x, y, secs, rev);
  };
  s += gear(170, 560, 90, 14, 40) + gear(292, 470, 52, 9, 23, true) + gear(1030, 560, 96, 15, 44, true) + gear(910, 640, 48, 8, 22);
  // the departures board for the parliamentary year
  s += `<g data-spot="departures">`;
  s += p.rect(380, 560, 440, 170, { fill: 'iron', sw: 4 });
  s += p.text(600, 596, 'COMING UP', { size: 26, fill: 'lamp' });
  const rows = (data.events || []).slice(0, 3).map((e) => (e.board || e.what).toUpperCase().slice(0, 12));
  for (let i = 0; i < 3; i++) {
    const y = 616 + i * 34, word = rows[i] || '';
    for (let j = 0; j < 12; j++) {
      s += p.rect(400 + j * 34, y, 28, 26, { fill: 'no10', sw: 1.8, wob: 0.3 });
      if (word[j] && word[j] !== ' ') s += `<g class="flap" style="animation-delay:${(i * 12 + j) * 0.05}s">${p.text(414 + j * 34, y + 21, word[j], { size: 21, fill: 'lamp' })}</g>`;
    }
    if (!word) s += `<g class="flicker">${p.text(412, y + 20, '·  ·  ·', { size: 20, fill: 'lamp', anchor: 'start' })}</g>`;
  }
  s += `</g>`;
  s += p.line([[420, 560], [420, 520], [780, 520], [780, 560]], { sw: 3 });
  return s;
}

export function thames(p, data = {}) {
  let s = `<rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" style="fill:var(--c-sky)" stroke="none"/>`;
  for (const [x, y, k] of [[180, 80, 1.3], [700, 50, 1], [1050, 110, 1.2]]) {
    s += `<g transform="translate(${x} ${y}) scale(${k})">${p.blob([[-60, 8], [-64, -10], [-40, -22], [-22, -18], [-6, -36], [22, -34], [34, -18], [58, -16], [66, 2], [50, 12], [0, 14]], { fill: 'cloud', sw: 3 })}</g>`;
  }
  // the far bank: the Palace in silhouette
  let far = '';
  far += p.rect(-20, 250, W + 40, 80, { fill: 'skyline', sw: 0 });
  far += p.rect(160, 190, 520, 90, { fill: 'skyline', sw: 2.4 });
  for (let x = 170; x < 680; x += 26) far += p.poly([[x, 190], [x + 6, 172], [x + 12, 190]], { fill: 'skyline', sw: 2 });
  far += p.rect(110, 110, 70, 170, { fill: 'skyline', sw: 2.4 }); // Victoria Tower
  far += p.rect(760, 80, 54, 200, { fill: 'skyline', sw: 2.4 }) + p.poly([[752, 80], [822, 80], [787, 20]], { fill: 'skyline', sw: 2.4 }); // the clock tower
  far += p.circ(787, 120, 18, { fill: 'lampglass', sw: 2.2 });
  s += far;
  s += p.rect(-20, 300, W + 40, 34, { fill: 'stone2', sw: 3 });
  // the water
  s += p.rect(-20, 330, W + 40, 320, { fill: 'thames', sw: 3 });
  for (let i = 0; i < 40; i++) {
    const x = p.rnd() * W, y = 350 + p.rnd() * 270, w = 18 + p.rnd() * 30;
    s += `<path class="ripple" d="M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 2).toFixed(0)} -7 ${w.toFixed(0)} 0" style="stroke:var(--c-ripple);animation-delay:-${(p.rnd() * 5).toFixed(1)}s" stroke-width="3" fill="none"/>`;
  }
  // boats sailing past, big and close
  const lanes = [['big', 'lords', 400, 2.2, 46, 0.1, false], ['bill', 'commons', 470, 2.4, 38, 0.6, true], ['si', null, 540, 2.5, 30, 0.3, false], ['petition', null, 600, 2.6, 34, 0.8, true]];
  for (const [kind, colour, y, k, dur, at, back] of lanes) {
    const flip = back ? ' scale(-1 1)' : '';
    s += `<g class="${back ? 'drift-back' : 'drift'}" style="animation-duration:${dur}s;animation-delay:-${(dur * at).toFixed(1)}s">` +
      `<g transform="translate(0 ${y}) scale(${k})${flip}"><g class="bob">${boat(p, kind, colour || undefined)}</g></g></g>`;
  }
  // the pier you're standing on
  s += p.rect(-20, 640, W + 40, 140, { fill: 'wood', sw: 3 });
  for (let y = 664; y < H; y += 26) s += p.line([[-20, y], [W + 20, y]], { sw: 1.8, op: 0.45 });
  for (let x = 30; x < W; x += 110) s += p.rect(x, 600, 14, 60, { fill: 'woodDark', sw: 2.6 });
  s += p.line([[-20, 606], [W + 20, 606]], { sw: 5 }) + p.line([[-20, 628], [W + 20, 628]], { sw: 3 });
  s += `<g transform="translate(260 606) scale(2.2)"><g class="hop">${pigeon(p)}</g></g>`;
  // the arrivals board
  s += p.rect(680, 540, 12, 110, { fill: 'woodDark', sw: 2.6 }) + p.rect(888, 540, 12, 110, { fill: 'woodDark', sw: 2.6 });
  s += `<g data-spot="arrivals">${p.rect(660, 430, 260, 130, { fill: 'paper', sw: 3.4 })}${p.text(790, 470, 'Arriving today', { size: 28 })}`;
  const cut = (t) => (t.length > 26 ? t.slice(0, 25) + '…' : t);
  const items = (data.arrivals || []).slice(0, 3);
  if (items.length) items.forEach((a, i) => { s += p.text(678, 502 + i * 22, cut(a.title), { size: 15, anchor: 'start' }); });
  else for (let i = 0; i < 3; i++) s += p.line([[690, 500 + i * 20], [890 - i * 40, 500 + i * 20]], { sw: 6, op: 0.14 });
  s += `</g>`;
  s += p.circ(140, 700, 26, { fill: 'iron', sw: 3 }) + p.ell(140, 680, 30, 10, { fill: 'iron', sw: 3 });
  return s;
}
