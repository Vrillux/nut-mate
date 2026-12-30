// Controlla il taglio dei modelli e il giunto fuso nelle due metà: solidi chiusi, volume giusto, facce del taglio senza sovrapposizioni.
// Uso: node tests/cut.test.js
const Gen = typeof require === 'function' ? require('../gen.js') : globalThis.Gen;
const Cut = typeof require === 'function' ? require('../cut.js') : globalThis.Cut;
const log = typeof console !== 'undefined' ? console.log : print;
const errors = [], TAU = 2 * Math.PI;
let count = 0;

// ---------- modelli di prova ----------
const join = (...m) => { const pos = [], idx = []; for (const g of m) { const b = pos.length / 3; for (const v of g.pos) pos.push(v); for (const i of g.idx) idx.push(i + b); } return { pos, idx }; };
const move = (g, x, y, z) => ({ pos: Array.from(g.pos, (v, i) => v + [x, y, z][i % 3]), idx: Array.from(g.idx) });
const inside = g => ({ pos: g.pos, idx: Array.from(g.idx, (_, i, I) => (i % 3 ? g.idx[i % 3 === 1 ? i + 1 : i - 1] : g.idx[i])) });
// griglia u × v chiusa su v; f(u, v) → punto. Con i poli se cap = true, altrimenti chiusa anche su u
function sheet(nu, nv, f, cap) {
  const pos = [], idx = [], at = (i, j) => (i % (cap ? nu + 1 : nu)) * nv + j % nv;
  for (let i = 0; i < (cap ? nu + 1 : nu); i++) for (let j = 0; j < nv; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
  if (cap) for (const [i, s] of [[0, 1], [nu, 0]]) { const c = pos.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < nv; j++) { x += pos[3 * at(i, j)] / nv; y += pos[3 * at(i, j) + 1] / nv; z += pos[3 * at(i, j) + 2] / nv; } pos.push(x, y, z); for (let j = 0; j < nv; j++) idx.push(c, at(i, j + s), at(i, j + 1 - s)); }
  return { pos, idx };
}
const prism = (r, h, n, k = 0, a = 0) => sheet(4, n, (u, v) => { const q = r * (1 + a * Math.cos(k * v * TAU)); return [q * Math.cos(v * TAU), q * Math.sin(v * TAU), u * h]; }, true);
const box = (x, y, z) => sheet(1, 4, (u, v) => [[-x, x, x, -x][Math.round(v * 4)] / 2, [-y, -y, y, y][Math.round(v * 4)] / 2, u * z], true);
const ball = (r, n) => sheet(n, 2 * n, (u, v) => { const t = Math.PI * (0.5 + u * (n - 1)) / n; return [r * Math.sin(Math.PI - t) * Math.cos(v * TAU), r * Math.sin(Math.PI - t) * Math.sin(v * TAU), r * Math.cos(Math.PI - t)]; }, true);
const torus = (R, r, n) => sheet(n, n, (u, v) => { const q = R + r * Math.cos(v * TAU); return [q * Math.cos(u * TAU), q * Math.sin(u * TAU), r * Math.sin(v * TAU)]; });
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const turn = (g, a, b) => ({ idx: Array.from(g.idx), pos: Array.from({ length: g.pos.length / 3 }, (_, i) => { let [x, y, z] = [g.pos[3 * i], g.pos[3 * i + 1], g.pos[3 * i + 2]]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), z * Math.cos(b) - x * Math.sin(b)]; return [x, y, z]; }).flat() });
const rows = (nx, ny, d, f) => { const m = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (f(i, j)) m.push([(i - (nx - 1) / 2) * d, (j - (ny - 1) / 2) * d]); return m; };
const MODELS = {
  cubo: box(40, 40, 60), 'cubo ruotato': turn(box(40, 44, 60), 0.4, 0.3), cilindro: prism(20, 60, 90), stella: prism(24, 60, 200, 9, 0.25), sfera: ball(32, 40),
  toro: turn(torus(40, 16, 60), Math.PI / 2, 0), 'scatola vuota': join(box(80, 80, 80), inside(move(box(20, 20, 70), 25, 25, 5))),
  'piastra con cavità': join(box(120, 90, 60), ...rows(9, 7, 13, (i, j) => Math.abs(i - 4) > 1 || Math.abs(j - 3) > 1).map(([x, y], i) => inside(move(turn(prism(3 + i % 3, 52, 9 + i % 11), 0, 0), x, y, 4)))),
  'solidi sovrapposti': join(box(40, 40, 60), move(box(40, 40, 50), 7, 5, 3)), 'due isole': join(box(40, 40, 60), move(prism(12, 55, 40), 60, 0, 0)),
  'scatola nella scatola': join(box(90, 90, 70), inside(move(box(80, 80, 60), 0, 0, 5)), move(prism(20, 58, 60), 0, 0, 6)),
  roccia: (() => { const g = ball(34, 36); for (let i = 0; i < g.pos.length; i += 3) { const [x, y, z] = [g.pos[i], g.pos[i + 1], g.pos[i + 2]], k = 1 + 0.06 * Math.sin(x / 3 + 1) + 0.06 * Math.cos(y / 4) + 0.05 * Math.sin(z / 3 + y / 5); g.pos[i] *= k; g.pos[i + 1] *= k; g.pos[i + 2] *= k; } return g; })()
};
const stl = g => Gen.stl({ pos: Float32Array.from(g.pos), idx: Uint32Array.from(g.idx) }, 'prova');

// ---------- controlli ----------
const m = name => Gen.SYS.metric.rows.find(r => r.name === name);
const par = (row, o = {}) => ({ ...row, form: 'iso', starts: 1, N: 48, g: 0.25, nozzle: 0.4, jl: Math.max(5, Math.round(1.2 * row.d), Math.ceil(4 * row.P)), ...o });
const solid = g => ({ open: Cut.openEdges(g), v: Cut.volume(g) });
function planar(g, z) { // area delle facce sul piano z, e facce girate al contrario
  let up = 0, down = 0;
  for (let i = 0; i < g.idx.length; i += 3) {
    const [a, b, c] = [g.idx[i] * 3, g.idx[i + 1] * 3, g.idx[i + 2] * 3], P = g.pos;
    if (Math.max(Math.abs(P[a + 2] - z), Math.abs(P[b + 2] - z), Math.abs(P[c + 2] - z)) > 1e-5) continue;
    const s = ((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a])) / 2;
    if (s > 0) up += s; else down -= s;
  }
  return { up, down };
}
function check(name, g, p) {
  count++;
  try {
    const { a, b } = Cut.joint(g, p), A = solid(a), B = solid(b), q = { ...p, je: Cut.embed(p) }, stud = Cut.slice(Gen.bolt(Gen.jointStud(q)), q.je, true).up;
    if (A.open || B.open) errors.push(`${name}: spigoli aperti ${A.open} e ${B.open}`);
    for (const x of [a, b]) for (const v of x.pos) if (!Number.isFinite(v)) { errors.push(`${name}: numeri non validi`); break; }
    // dopo il salvataggio in STL il pezzo resta chiuso
    for (const x of [a, b]) { const r = Cut.load(Gen.stl(x, 'x')); if (r.open) errors.push(`${name}: STL aperto (${r.open})`); }
    const loops = Cut.chain(Cut.slice(g, p.jz).rim), w = loops.reduce((s, l) => s + (inLoop(l, p.jx, p.jy) ? Math.sign(ar(l)) : 0), 0);
    let vs = 0; { const c = { pos: stud.pos.slice(), idx: stud.idx.slice() }, l = Cut.chain(Cut.slice(Gen.bolt(Gen.jointStud(q)), q.je).rim)[0]; vs = Cut.volume({ pos: c.pos.map((v, i) => i % 3 === 2 ? v - q.je : v), idx: c.idx }); }
    const vh = Cut.volume(Gen.joint(q)), want = Cut.volume(g) + vs - w * vh, got = A.v + B.v;
    if (Math.abs(got - want) > 2e-4 * Math.abs(want)) errors.push(`${name}: volume ${got.toFixed(1)} invece di ${want.toFixed(1)}`);
    // attorno al foro e sotto il perno c'è materiale, con almeno 1 mm di parete
    const G = Gen.jointGeo(q);
    for (let k = -1; k <= 10; k++) {
      const h = k < 0 ? -1.5 : (G.H + 0.5) * (k + 0.05) / 10.1, r = k < 0 ? p.d / 2 : (h < G.ze ? G.R + G.cr : Math.max(G.tip, G.C - h)) + 1, L = Cut.chain(Cut.slice(g, p.jz + h).rim);
      for (let i = 0; i < 24; i++) {
        const x = p.jx + r * Math.cos(i / 24 * TAU), y = p.jy + r * Math.sin(i / 24 * TAU);
        if (L.reduce((n, l) => n + (inLoop(l, x, y) ? Math.sign(ar(l)) : 0), 0) < 1) { errors.push(`${name}: manca materiale a ${h.toFixed(1)} mm dal taglio`); k = 99; break; }
      }
    }
    const f = planar(b, 0), t = Math.abs(loops.reduce((s, l) => s + ar(l), 0));
    if (f.up > 1e-4 * f.down) errors.push(`${name}: facce rovesciate sul taglio (${f.up.toFixed(2)} mm²)`);
    if (Math.abs(f.down - t + w * ringArea(q)) > 1e-3 * t + 0.02) errors.push(`${name}: faccia del taglio ${f.down.toFixed(1)} invece di ${(t - w * ringArea(q)).toFixed(1)}`);
  } catch (e) { errors.push(`${name}: ${e.message}`); }
}
const ar = l => l.reduce((s, v, i) => { const u = l[(i + 1) % l.length]; return s + v[0] * u[1] - u[0] * v[1]; }, 0) / 2;
const inLoop = (l, x, y) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return (a[1] <= y) !== (b[1] <= y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) ? !s : s; }, false);
const ringArea = q => planar(Gen.joint(q), 0).down;

for (const [name, raw] of Object.entries(MODELS)) {
  const g = Cut.load(stl(raw));
  if (g.open) { errors.push(`${name}: il modello di prova non è chiuso (${g.open})`); continue; }
  let found = 0;
  for (const h of [0.3, 0.5, 0.62]) {
    const jz = Math.round(g.size[2] * h * 5) / 5, find = Cut.finder(g, jz);
    for (const [size, o] of [['M6', {}], ['M8', { lh: true }], ['M12', {}], ['M16', { N: 96, g: 0.4, nozzle: 0.6 }]]) {
      const p = par(m(size), { ...o, jz }), at = find(p);
      if (!at || at.r < 0) continue;
      found++;
      check(`${name}, taglio a ${jz}, ${size}`, g, { ...p, jx: at.x, jy: at.y });
    }
  }
  if (found < 2) errors.push(`${name}: la vite entra solo ${found} volte`);
}
// tagli in punti a caso, anche esattamente sui vertici e sulle facce
{
  const g = Cut.load(stl(MODELS.cubo)), p = par(m('M8'));
  for (let i = 0; i < 60; i++) { const q = { ...p, jz: 2 + rnd() * 30, jx: Math.round((rnd() - 0.5) * 200) / 10, jy: Math.round((rnd() - 0.5) * 200) / 10 }; if (Cut.room(g, q) >= 0) check(`cubo a caso ${i}`, g, q); }
  const s = Cut.load(stl(prism(20, 60, 90)));
  for (const jz of [15, 30, 45, 20]) check(`cilindro tagliato sui vertici a ${jz}`, s, { ...p, jl: 6, jz, jx: 0, jy: 0 });
  // la vite non deve entrare dove non c'è materiale
  if (Cut.room(g, { ...p, jz: 30, jx: 17, jy: 0 }) >= 0) errors.push('la vite vicino al bordo doveva essere rifiutata');
  if (Cut.room(g, { ...p, jz: 50, jx: 0, jy: 0 }) >= 0) errors.push('la vite troppo vicina alla cima doveva essere rifiutata');
  if (Cut.room(g, { ...p, jz: 30, jx: 40, jy: 0 }) >= 0) errors.push('la vite fuori dal modello doveva essere rifiutata');
  const v = Cut.load(stl(MODELS['scatola vuota']));
  if (Cut.room(v, { ...p, jz: 30, jx: 25, jy: 25 }) >= 0) errors.push('la vite nella cavità doveva essere rifiutata');
}
// modelli difettosi: nessun blocco, il risultato esiste e le metà sono grandi come devono
{
  const p = par(m('M8'), { jz: 30, jx: 0, jy: 0 });
  const holed = { pos: MODELS.stella.pos, idx: Array.from(MODELS.stella.idx).filter((_, i) => Math.floor(i / 3) % 97 !== 5) };
  const flipped = inside(MODELS.cubo);
  for (const [name, raw, open] of [['stella bucata', holed, true], ['cubo rovesciato', flipped, false]]) {
    count++;
    const g = Cut.load(stl(raw)), { a, b } = Cut.joint(g, p);
    if ((g.open > 0) !== open) errors.push(`${name}: buchi non riconosciuti`);
    if (!open && (Cut.openEdges(a) || Cut.openEdges(b))) errors.push(`${name}: metà aperte`);
    const v = Cut.volume(a) + Cut.volume(b), w = Cut.volume(g);
    if (!(Math.abs(v - w) < 0.05 * w)) errors.push(`${name}: volume ${v.toFixed(0)} invece di ${w.toFixed(0)}`);
  }
  for (const bad of [new ArrayBuffer(10), new ArrayBuffer(84)]) { let ok = false; try { Cut.load(bad); } catch { ok = true; } if (!ok) errors.push('un file vuoto doveva essere rifiutato'); }
}
log(`${count} modelli tagliati, ${errors.length} problemi`);
if (errors.length) { log(errors.slice(0, 20).join('\n')); if (typeof process !== 'undefined') process.exit(1); throw new Error('Test non superati'); }
