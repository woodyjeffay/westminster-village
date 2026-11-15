// The Palace of Westminster: Big Ben, the two chambers, and the bits between.
// Every building is drawn with its bottom-centre at (0,0); y goes up as negative.

const thin = { sw: 2.2 };

export function bigBen(p) {
  let s = '';
  s += p.rect(-46, -12, 92, 12, { fill: 'sand2' });
  s += p.rect(-34, -302, 68, 292, { fill: 'sand' });
  // pilaster lines up the shaft
  for (const x of [-17, 0, 17]) s += p.line([[x, -292], [x, -24]], { sw: 1.8, op: 0.35 });
  for (let i = 0; i < 5; i++) {
    const y = -270 + i * 52;
    s += p.win(-27, y, 8, 24, { arch: true, bar: false }) + p.win(-4, y, 8, 24, { arch: true, bar: false }) + p.win(19, y, 8, 24, { arch: true, bar: false });
  }
  s += p.win(-9, -46, 18, 36, { arch: true, fill: 'woodDark', bar: false });
  s += p.rect(-39, -316, 78, 16, { fill: 'sand2' });
  // clock stage
  s += p.rect(-43, -404, 86, 90, { fill: 'sand' });
  s += p.circ(0, -359, 35, { fill: 'gold' });
  s += p.circ(0, -359, 28.5, { fill: 'paper', sw: 2.4, wob: 0.6 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r1 = i % 3 === 0 ? 20.5 : 23, r2 = 26;
    s += `<line x1="${(Math.sin(a) * r1).toFixed(1)}" y1="${(-359 - Math.cos(a) * r1).toFixed(1)}" x2="${(Math.sin(a) * r2).toFixed(1)}" y2="${(-359 - Math.cos(a) * r2).toFixed(1)}" stroke-width="${i % 3 === 0 ? 2.4 : 1.5}"/>`;
  }
  s += `<g id="bb-hour" transform="rotate(300 0 -359)"><line x1="0" y1="-359" x2="0" y2="-374" stroke-width="4.2"/></g>`;
  s += `<g id="bb-min" transform="rotate(60 0 -359)"><line x1="0" y1="-359" x2="0" y2="-381" stroke-width="2.8"/></g>`;
  s += p.dot(0, -359, 3.2, 'ink');
  // corner pinnacles
  for (const x of [-43, 43]) {
    s += p.poly([[x - 7, -404], [x + 7, -404], [x, -436]], { fill: 'sand2', sw: 2.4 }) + p.circ(x, -438, 3, { fill: 'gold', sw: 1.6 });
  }
  // belfry
  s += p.rect(-36, -442, 72, 40, { fill: 'sand2' });
  for (const x of [-24, -6, 12]) s += p.win(x, -436, 12, 28, { arch: true, fill: 'interior', bar: false });
  // roof and spire
  s += p.poly([[-42, -442], [42, -442], [27, -494], [-27, -494]], { fill: 'roof' });
  s += p.line([[-36, -462], [36, -462]], { sw: 2.6, stroke: 'gold' });
  s += p.rect(-22, -514, 44, 22, { fill: 'sand' });
  for (const x of [-15, -3, 9]) s += p.win(x, -509, 7, 12, { bar: false, fill: 'lampglass' });
  s += p.poly([[-27, -514], [27, -514], [0, -590]], { fill: 'roof' });
  s += p.line([[-14, -550], [14, -550]], { sw: 2.6, stroke: 'gold' });
  s += p.line([[0, -590], [0, -606]], { sw: 3 }) + p.circ(0, -609, 5, { fill: 'gold', sw: 2.2 });
  s += `<circle class="glow" cx="0" cy="-359" r="70" fill="url(#lampGlow)" stroke="none"/>`;
  return s;
}

// A gothic hall with a cutaway arch so you can see the benches inside.
function hall(p, kind) {
  const c = kind, c2 = kind + '2';
  let s = '';
  s += p.rect(-157, -13, 314, 13, { fill: 'sand2' });
  s += p.rect(-150, -152, 300, 142, { fill: 'sand' });
  // roof
  s += p.poly([[-158, -150], [158, -150], [141, -207], [-141, -207]], { fill: c });
  for (let x = -120; x <= 120; x += 30) s += p.line([[x - 5, -200], [x - 12, -158]], { sw: 1.8, op: 0.3 });
  for (let x = -126; x <= 126; x += 28) if (Math.abs(x) > 40) s += p.circ(x, -210, 3.4, { fill: 'gold', sw: 1.6, wob: 0.3 });
  // gable over the arch, with a rose window
  s += p.poly([[-56, -148], [56, -148], [0, -226]], { fill: 'sand' });
  s += p.circ(0, -176, 14, { fill: 'win', sw: 2.4, cls: 'win' });
  s += p.line([[-9, -176], [9, -176]], { sw: 1.5, op: 0.55 }) + p.line([[0, -185], [0, -167]], { sw: 1.5, op: 0.55 });
  s += p.line([[0, -226], [0, -240]], { sw: 2.6 }) + p.circ(0, -243, 4, { fill: 'gold', sw: 1.8 });
  // buttresses with pinnacles
  for (const x of [-150, -100, -50, 50, 100, 150]) {
    s += p.rect(x - 7, -166, 14, 156, { fill: 'sand2', sw: 2.6 });
    s += p.poly([[x - 8, -166], [x + 8, -166], [x, -197]], { fill: 'sand', sw: 2.4 }) + p.circ(x, -199, 2.8, { fill: 'gold', sw: 1.5, wob: 0.2 });
  }
  // tall windows
  for (const x of [-125, -75, 75, 125]) {
    s += p.win(x - 14, -132, 28, 76, { arch: true });
    s += p.line([[x - 14, -92], [x + 14, -92]], { sw: 1.5, op: 0.55 });
    s += p.rect(x - 13, -44, 26, 9, { fill: 'sand2', sw: 1.8 });
  }
  // cutaway arch
  const arch = [[-41, -12], [-41, -86], [-29, -114], [0, -134], [29, -114], [41, -86], [41, -12]];
  s += p.poly(arch, { fill: 'interior', wob: 0.8, cls: 'win' });
  s += `<g id="${kind}-chamber">`;
  s += p.rect(-9, -108, 18, 30, { fill: c, sw: 2 }) + p.line([[-9, -108], [0, -116], [9, -108]], { sw: 2, stroke: 'gold' });
  if (kind === 'lords') s += p.circ(0, -96, 4, { fill: 'gold', sw: 1.4 });
  s += p.rect(-7, -60, 14, 24, { fill: 'wood', sw: 2 });
  for (let i = 0; i < 4; i++) {
    const y = -34 - i * 15, w = 23 - i * 2;
    s += p.rect(-37, y, w, 9, { fill: i % 2 ? c2 : c, sw: 1.8, wob: 0.5 });
    s += p.rect(37 - w, y, w, 9, { fill: i % 2 ? c2 : c, sw: 1.8, wob: 0.5 });
  }
  s += `<g id="${kind}-benches"></g></g>`;
  s += p.poly(arch, { sw: 4.2, wob: 0.8 });
  s += p.poly([[-6, -138], [6, -138], [4, -126], [-4, -126]], { fill: 'gold', sw: 2 });
  s += p.rect(-52, -9, 104, 9, { fill: 'stone', sw: 2.6 });
  // pennants on the roof ends
  for (const [x, d] of [[-141, 1], [141, -1]]) {
    s += p.line([[x, -207], [x, -246]], { sw: 2.6 });
    s += `<g class="flag">${p.poly([[x, -246], [x + d * 26, -239], [x, -231]], { fill: c, sw: 2 })}</g>`;
  }
  return s;
}

export const commons = (p) => hall(p, 'commons');
export const lords = (p) => hall(p, 'lords');

export function victoriaTower(p) {
  let s = '';
  s += p.rect(-50, -12, 100, 12, { fill: 'sand2' });
  s += p.rect(-40, -322, 80, 312, { fill: 'sand' });
  for (const y of [-290, -215, -140]) {
    for (const x of [-27, -7, 13]) s += p.win(x, y, 14, 52, { arch: true });
    s += p.line([[-40, y + 62], [40, y + 62]], { sw: 1.8, op: 0.4 });
  }
  s += p.win(-17, -62, 34, 52, { arch: true, fill: 'lords2', bar: true });
  for (const x of [-50, 34]) {
    s += p.rect(x, -340, 16, 330, { fill: 'sand2', sw: 2.8 });
    s += p.poly([[x - 2, -340], [x + 18, -340], [x + 8, -378]], { fill: 'roof', sw: 2.6 }) + p.circ(x + 8, -381, 3, { fill: 'gold', sw: 1.5 });
  }
  for (let x = -30; x <= 22; x += 13) s += p.rect(x, -332, 8, 11, { fill: 'sand', sw: 2 });
  s += p.line([[0, -330], [0, -424]], { sw: 3 });
  s += `<g class="flag">${p.poly([[0, -424], [44, -418], [42, -396], [0, -400]], { fill: 'lords', sw: 2.4 })}${p.line([[2, -412], [42, -407]], { sw: 2.4, stroke: 'gold' })}</g>`;
  return s;
}

export function centralLobby(p) {
  let s = '';
  // low ranges joining everything up
  s += p.rect(-66, -112, 132, 102, { fill: 'sand2' });
  s += p.poly([[-70, -112], [70, -112], [60, -138], [-60, -138]], { fill: 'roof' });
  s += p.rect(-70, -12, 140, 12, { fill: 'sand2' });
  // octagonal tower
  s += p.poly([[-34, -10], [-34, -190], [-22, -200], [22, -200], [34, -190], [34, -10]], { fill: 'sand' });
  for (const x of [-22, -5, 12]) s += p.win(x, -176, 10, 36, { arch: true, bar: false });
  for (const x of [-22, -5, 12]) s += p.win(x, -118, 10, 30, { arch: true, bar: false });
  s += p.win(-13, -52, 26, 42, { arch: true, fill: 'woodDark' });
  s += p.poly([[-36, -198], [36, -198], [20, -236], [-20, -236]], { fill: 'roof' });
  s += p.rect(-12, -254, 24, 18, { fill: 'sand', sw: 2.6 });
  s += p.poly([[-16, -254], [16, -254], [0, -338]], { fill: 'roof' });
  s += p.line([[-8, -296], [8, -296]], { sw: 2.4, stroke: 'gold' });
  s += p.line([[0, -338], [0, -352]], { sw: 2.6 }) + p.circ(0, -355, 4, { fill: 'gold', sw: 1.8 });
  return s;
}

// low cloister between the Commons and the clock tower
export function cloister(p) {
  let s = p.rect(-34, -84, 68, 74, { fill: 'sand2' });
  s += p.poly([[-38, -84], [38, -84], [30, -106], [-30, -106]], { fill: 'roof' });
  for (const x of [-24, -5, 14]) s += p.win(x, -66, 11, 34, { arch: true, bar: false });
  s += p.rect(-38, -12, 76, 12, { fill: 'sand2' });
  return s;
}
