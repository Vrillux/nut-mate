// Controlla che ogni pezzo generato sia una mesh chiusa, orientata verso l'esterno e pronta per lo slicer.
// Uso: node tests/mesh.test.js [metric|unc|unf|tr|bearing]  (senza argomento: tutto; un gruppo alla volta per andare in parallelo)
const Gen = typeof require === 'function' ? require('../gen.js') : globalThis.Gen;
const log = typeof console !== 'undefined' ? console.log : print;

// '' se la mesh è valida, altrimenti il problema trovato
function problem({ pos: P, idx: I }) {
  const edges = new Map();
  let vol = 0;
  for (const v of P) if (!Number.isFinite(v)) return 'coordinate non valide';
  for (let f = 0; f < I.length; f += 3) {
    for (let e = 0; e < 3; e++) {
      const k = I[f + e] * 1e7 + I[f + (e + 1) % 3];
      edges.set(k, (edges.get(k) || 0) + 1);
    }
    const a = I[f] * 3, b = I[f + 1] * 3, c = I[f + 2] * 3;
    vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1])
         - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c])
         + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
  }
  // ogni spigolo deve comparire una volta per verso
  for (const [k, n] of edges) if (n !== 1 || edges.get((k % 1e7) * 1e7 + Math.floor(k / 1e7)) !== 1) return 'mesh aperta';
  return vol > 0 ? '' : 'facce rovesciate';
}

const only = typeof process !== 'undefined' ? process.argv[2] : globalThis.ONLY;
const SYSTEMS = Object.entries(Gen.SYS).filter(([sys]) => !only || only === sys);
const errors = [];
let count = 0;
function check(name, make) {
  count++;
  try { const p = problem(make()); if (p) errors.push(`${name}: ${p}`); } catch (e) { errors.push(`${name}: ${e.message}`); }
}

for (const [sys, S] of SYSTEMS) for (const row of S.rows) {
  const base = { ...row, N: 48, form: S.form, starts: row.starts || 1 };
  for (const [g, nozzle] of [[0, 0], [0.1, 0], [0.2, 0.2], [0.3, 0.4], [0.4, 0.6], [0.5, 0.8]])
    check(`${sys} ${row.name} dado, gioco ${g}`, () => Gen.nut({ ...base, g, nozzle, lh: g === 0.2 }));
  check(`${sys} ${row.name} rondella`, () => Gen.washer({ ...base, g: 0.3 }));
  for (const head of ['hex', 'cyl', 'button', 'csk', 'set', 'rod'])
    for (const drive of head === 'hex' || head === 'rod' ? ['none'] : ['hex', 'torx', 'square', 'cross', 'slot']) {
      const L = Math.max(8, row.d * 1.5 + (head === 'csk' ? row.d : 0));
      const p = { ...base, g: 0.3, nozzle: 0.4, L, b: Math.min(L, row.d), head, drive, ...Gen.headDefaults(row, head, drive, 0.3, S.form) };
      check(`${sys} ${row.name} ${head}/${drive}`, () => {
        const e = Gen.checkHead(p);
        if (e.length) throw new Error(e.join(' '));
        return Gen.bolt(p);
      });
    }
}

// Robertson: il cacciavite vero, spigoli compresi, entra con il gioco attorno; sulle viti in pollici il numero è quello d'uso
for (const x of Gen.TOOLS.square) for (const [g, nozzle] of [[0, 0], [0.1, 0], [0.25, 0.4], [0.5, 0.8]]) if (!only || only === 'metric') {
  const p = { ...Gen.SYS.metric.rows.find(r => r.name === 'M12'), N: 48, form: 'iso', starts: 1, g, nozzle, L: 30, b: 20, head: 'cyl', drive: 'square', dk: 18, k: 12, ds: x.ds, ds2: 0, dt: 6 };
  check(`Robertson #${x.id}, gioco ${g}`, () => {
    const m = Gen.bolt(p), at = [];
    for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i + 2] - p.dt) < 1e-5 && Math.abs(Math.hypot(m.pos[i], m.pos[i + 1]) - 2.6) < 2.4) /* non il centro del fondo */ at.push([m.pos[i], m.pos[i + 1]]);
    const side = Math.min(...at.map(([a, b]) => Math.max(Math.abs(a), Math.abs(b)))), tip = Math.max(...at.map(([a, b]) => Math.hypot(a, b)));
    if (at.length < 48 || side < x.ds / 2 + 0.35 * g - 1e-4 || side > x.ds / 2 + g / 2 + 1e-4) throw new Error(`lato ${(2 * side).toFixed(3)} per un cacciavite da ${x.ds}`);
    if (Math.abs(tip - x.ds / Math.SQRT2 - g / 2) > 1e-4) throw new Error(`spigolo a ${tip.toFixed(3)} mm dall'asse`);
    return m;
  });
}
for (const [sys, S] of SYSTEMS) if (sys === 'unc' || sys === 'unf') for (const [name, id] of [['#4', '0'], ['#6', '1'], ['#8', '2'], ['#10', '2'], ['1/4"', '3'], ['5/16"', '4'], ['3/8"', '4']]) {
  const row = S.rows.find(r => r.name.startsWith(name)), h = row && Gen.headDefaults(row, 'csk', 'square', 0.25, S.form);
  count++;
  if (!row || h.tool !== id) errors.push(`${sys} ${name}: Robertson ${h && h.tool} al posto di ${id}`);
}

// giunto a vite: pezzi chiusi, il perno entra nel foro e, strette fino in fondo, le due metà tornano allineate
const profile = g => { // punti [z, raggio] all'angolo 0
  const q = [];
  for (let i = 0; i < g.pos.length; i += 3) if (Math.abs(g.pos[i + 1]) < 1e-4 && g.pos[i] > 0.01) q.push([g.pos[i + 2], g.pos[i]]);
  return q.sort((a, b) => a[0] - b[0]);
};
const radius = (q, z) => {
  let a = 0, b = q.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (q[m][0] <= z) a = m; else b = m; }
  const [z0, r0] = q[a], [z1, r1] = q[b];
  return z1 - z0 < 1e-9 ? Math.min(r0, r1) : r0 + (r1 - r0) * (z - z0) / (z1 - z0);
};
for (const [sys, S] of SYSTEMS) for (const row of S.rows) for (const [g, nozzle] of [[0, 0], [0.1, 0], [0.2, 0.2], [0.25, 0.4], [0.4, 0.6], [0.5, 0.8]]) for (const lh of [false, true]) {
  const p = { ...row, N: 48, form: S.form, starts: row.starts || 1, g, nozzle, lh, jl: Math.max(5, Math.ceil(4.5 * row.P), Math.round(1.2 * row.d)), je: Math.max(3, Math.round(0.7 * row.d)) };
  const name = `${sys} ${row.name} giunto, gioco ${g}${lh ? ' LH' : ''}`, G = Gen.jointGeo(p);
  check(name + ' perno', () => Gen.bolt(Gen.jointStud(p)));
  check(name + ' foro', () => Gen.joint(p));
  if (G.h - 2 * G.cr - Gen.nutTrunc(p) < 0.1 * p.P) continue; // il filetto non fa presa: la pagina avvisa
  const stud = profile(Gen.bolt(Gen.jointStud(p))), hole = profile(Gen.joint(p));
  // spazio minimo se la metà con il foro è alzata di s rispetto al contatto (s < 0: come se il filetto spingesse oltre)
  const room = s => { let m = 9; for (let z = p.P; z < p.jl - 1.2 * p.P; z += p.P / 60) m = Math.min(m, radius(hole, z - s) - radius(stud, z + p.je)); return m; };
  const lim = 0.02 * p.P * p.starts; // 0,02 giri: 7 gradi
  if (room(0) < -0.003) errors.push(`${name}: il perno tocca il foro (${room(0).toFixed(3)} mm)`);
  if (room(lim) > -0.001) errors.push(`${name}: le due metà si stringono oltre l'allineamento`);
}

// il fondo dell'impronta si regge da solo in stampa: quasi niente soffitto piatto sospeso, tranne croce e taglio che sono ponti stretti (sotto gli 8 mm² della brugola di una M5 senza cono)
for (const [sys, S] of SYSTEMS) for (const row of S.rows.filter(r => r.d >= 5)) for (const head of ['cyl', 'button', 'csk', 'set']) for (const drive of ['hex', 'torx']) {
  const L = row.d * 2.5, p = { ...row, N: 48, form: S.form, starts: row.starts || 1, g: 0.3, nozzle: 0.4, L, b: L, head, drive, ...Gen.headDefaults(row, head, drive, 0.3, S.form) };
  const { pos: P, idx: I } = Gen.bolt(p), roof = Gen.driveRoof(p), name = `${sys} ${row.name} ${head}/${drive}`;
  let flat = 0, top = 0;
  for (let f = 0; f < I.length; f += 3) {
    const [a, b, c] = [0, 1, 2].map(k => I[f + k] * 3), u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3;
    if (z < p.dt - 1e-3 || z > p.dt + roof.h + 1e-3 || Math.max(...[a, b, c].map(q => Math.hypot(P[q], P[q + 1]))) > Math.max(p.ds, p.ds2 || 0) / Math.sqrt(3) + 0.2) continue;
    if (n[2] < -0.9 * l) { flat += l / 2; top = Math.max(top, z); }
  }
  if (!(flat > 0) || flat > 2.5) errors.push(`${name}: ${flat.toFixed(1)} mm² di soffitto piatto nell'impronta`);
}

// il filetto segue l'elica teorica a metà tra due colonne, dove si vedrebbe una seghettatura, e usa pochi triangoli
function radiusAt({ pos: P, idx: I }, t, z, inner) { // raggio del filetto sulla semiretta (angolo t, quota z)
  const cx = Math.cos(t), cy = Math.sin(t);
  let best = null;
  for (let f = 0; f < I.length; f += 3) {
    const v = [0, 1, 2].map(k => { const a = I[f + k] * 3; return [P[a + 1] * cx - P[a] * cy, P[a] * cx + P[a + 1] * cy, P[a + 2]]; }), q = [];
    if (Math.min(v[0][2], v[1][2], v[2][2]) > z || Math.max(v[0][2], v[1][2], v[2][2]) < z) continue;
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((a[0] < 0) !== (b[0] < 0)) { const s = a[0] / (a[0] - b[0]); q.push([a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])]); } }
    if (q.length < 2 || q[0][0] < 0 || (q[0][1] <= z) === (q[1][1] <= z)) continue;
    const r = q[0][0] + (z - q[0][1]) / (q[1][1] - q[0][1]) * (q[1][0] - q[0][0]);
    if (best === null || (inner ? r < best : r > best)) best = r;
  }
  return best;
}
for (const [sys, S] of SYSTEMS) for (const row of S.rows) for (const inner of [false, true]) {
  const N = 48, starts = row.starts || 1, p = { ...row, N, form: S.form, starts, g: 0.3, nozzle: 0, L: row.d * 1.5, b: row.d * 1.5, head: 'rod', drive: 'none' }, name = `${sys} ${row.name} ${inner ? 'dado' : 'barra'}`;
  const { cr, dc } = Gen.threadGap(p), th = Gen.thread(p.form, p.P, N, starts, inner ? dc : -dc), m = inner ? Gen.nut(p) : Gen.bolt(p), H = inner ? p.m : p.L;
  count++;
  let off = 0;
  for (let i = 0; i < 24; i++) {
    const j = (i * 7) % N, t = 2 * Math.PI * (j + 0.5) / N, z = H / 2 + p.P * starts * (i / 24 - 0.5);
    const want = (p.d / 2 - th.h * th.f(z / p.P - th.st * t / (2 * Math.PI)) + (inner ? cr : -cr)) * Math.cos(Math.PI / N);
    off = Math.max(off, Math.abs(radiusAt(m, t, z, inner) - want));
  }
  if (off > 0.05 * th.h * Math.max(1, starts)) errors.push(`${name}: filetto a ${off.toFixed(3)} mm dall'elica`);
  const most = N * 2 * (4 * H / p.P + 2 * N + 60); // quattro spigoli per passo, più smussi ed estremità
  if (m.idx.length / 3 > most) errors.push(`${name}: ${m.idx.length / 3} triangoli, al massimo ${Math.round(most)}`);
}
// diametri fuori elenco: proporzioni e passo dello stesso sistema
for (const [sys, S] of SYSTEMS) for (const row of S.rows) {
  const c = Gen.custom(sys, row.d), e = Gen.custom(sys, row.d * 1.04);
  if (Math.abs(c.P - row.P) > 1e-9 && row.name !== 'TR8×8') errors.push(`${sys} ${row.name}: passo ${c.P} per lo stesso diametro`);
  if (!(e.P > 0 && e.P <= e.d / 2 && e.s > e.d * 1.1 && e.m >= e.P && e.w1 >= e.d && e.w2 > e.w1 + 0.6)) errors.push(`${sys} ${row.name}: misure proposte non valide a ${e.d}`);
}

// viti in due metà: ogni metà chiusa, sdraiata sul taglio, senza triangoli sovrapposti sulla faccia piana e con metà del volume
const volume = ({ pos: P, idx: I }) => { let v = 0; for (let f = 0; f < I.length; f += 3) { const [a, b, c] = [I[f] * 3, I[f + 1] * 3, I[f + 2] * 3]; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); } return v / 6; };
let pinned = 0, folded = 0;
for (const [sys, S] of SYSTEMS) S.rows.forEach((row, n) => {
  for (const head of ['hex', 'cyl', 'button', 'csk', 'set', 'rod'])
    for (const drive of head === 'hex' || head === 'rod' ? ['none'] : ['hex', 'torx', 'square', 'cross', 'slot', 'none']) {
      const [g, nozzle] = [[0, 0], [0.1, 0], [0.2, 0.2], [0.3, 0.4], [0.5, 0.8]][n % 5], L = Math.max(8, row.d * (n % 2 ? 1.5 : 3) + (head === 'csk' ? row.d : 0));
      const p = { ...row, N: n % 3 ? 48 : 96, form: S.form, starts: row.starts || 1, g, nozzle, L, b: Math.min(L, row.d), lh: n % 2 === 1, head, drive, ...Gen.headDefaults(row, head, drive, g, S.form) };
      if (Gen.checkHead(p).length) continue;
      const name = `${sys} ${row.name} ${head}/${drive} in due metà`;
      let s;
      try { s = Gen.splitBolt(p); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
      if (s.pins) pinned++;
      s.parts.forEach((m, i) => check(`${name} (${i + 1})`, () => {
        let low = 1, over = 0;
        for (let k = 2; k < m.pos.length; k += 3) low = Math.min(low, m.pos[k]);
        for (let f = 0; f < m.idx.length; f += 3) {
          const [a, b, c] = [m.idx[f] * 3, m.idx[f + 1] * 3, m.idx[f + 2] * 3], P = m.pos;
          if (!P[a + 2] && !P[b + 2] && !P[c + 2]) over = Math.max(over, (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]));
        }
        if (low !== 0) throw new Error(`non appoggia sul piano (${low})`);
        if (over > 1e-4) throw new Error(`triangoli sovrapposti sul taglio (${over})`);
        return m;
      }));
      const whole = volume(Gen.bolt({ ...p, flat: true })), sum = volume(s.parts[0]) + volume(s.parts[1]), hole = s.pins ? 2 * s.pins.z.length * (Math.PI * s.pins.r ** 2 * s.pins.depth) : 0;
      if (sum > whole + 1e-3 || sum < (whole - hole) * 0.9 - 1) errors.push(`${name}: volume ${sum.toFixed(1)}, intera ${whole.toFixed(1)}`);
      // pieghevole: un pezzo solo, metà staccate oltre il primo strato, impronta libera, stesso volume più la cerniera
      let q;
      try { q = Gen.splitBolt({ ...p, fold: true }); } catch (e) { errors.push(`${name}, pieghevole: ${e.message}`); continue; }
      if (!q.hinge) { if (q.parts.length !== 2) errors.push(`${name}: senza cerniera servono due metà`); if (row.d >= 8 && nozzle <= 0.4 && head !== 'set') errors.push(`${name}: manca la cerniera`); continue; }
      folded++;
      check(`${name}, pieghevole`, () => {
        const m = q.parts[0], P = m.pos, I = m.idx, { t, gap, spans } = q.hinge;
        let low = 1, near = Infinity;
        for (let k = 0; k < P.length; k += 3) { low = Math.min(low, P[k + 2]); near = Math.min(near, Math.abs(P[k + 1])); }
        for (let f = 0; f < I.length; f += 3) { // tra le due metà passa solo la striscia
          const v = [0, 1, 2].map(k => I[f + k] * 3), y = v.map(a => P[a + 1]);
          if (Math.min(...y) < 0 && Math.max(...y) > 0 && v.some(a => P[a + 2] > t + 1e-6)) throw new Error('le metà si toccano sopra il primo strato');
        }
        const root = Array.from({ length: P.length / 3 }, (_, k) => k), find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; };
        for (let f = 0; f < I.length; f += 3) { root[find(I[f])] = find(I[f + 1]); root[find(I[f + 1])] = find(I[f + 2]); }
        if (new Set(Array.from(I, find)).size !== 1) throw new Error('la superficie non è una sola');
        if (low !== 0) throw new Error(`non appoggia sul piano (${low})`);
        if (Math.abs(near - gap / 2) > 1e-4) throw new Error(`metà distanti ${2 * near} invece di ${gap}`);
        if (q.parts.length !== 1) throw new Error('non è un pezzo solo');
        if (head !== 'hex' && head !== 'rod' && drive !== 'none' && !(spans.length === 2 && spans[1][0] > 0.2)) throw new Error('la cerniera copre l\'impronta');
        const strip = spans.reduce((v, [a, b]) => v + (b - a) * t * gap, 0), v = volume(m);
        if (v > (whole + strip) * (1 + 1e-6) + 1e-3 || v < whole * 0.9 - 1) throw new Error(`volume ${v.toFixed(1)}, intera ${whole.toFixed(1)}`);
        return m;
      });
    }
});
if (!only && pinned < 200) errors.push(`solo ${pinned} viti con gli spinotti`);
if (!only && folded < 300) errors.push(`solo ${folded} viti pieghevoli`);

// cuscinetti e boccole: ogni solido chiuso, pezzi separati, rulli prigionieri
const PRINT = [[0.2, 0.15, 0.2], [0.3, 0.2, 0.4], [0.3, 0.25, 0.4], [0.3, 0.3, 0.4], [0.4, 0.35, 0.6], [0.5, 0.45, 0.8], [0.1, 0.2, 0], [0, 0.1, 0]];
let made = 0;
for (const [kind, rows] of only && only !== 'bearing' ? [] : Object.entries(Gen.BEARINGS)) for (const row of rows) for (const [g, c, nozzle] of PRINT) {
  const p = { ...row, kind, g, c, nozzle, N: 48 }, name = `${kind} ${row.name}, ugello ${nozzle}, gioco ${g}`;
  if (kind === 'roller') { p.rd = Gen.rollerSize(p); p.n = Gen.maxRollers(p); }
  if (Gen.checkBearing(p).length) { if (nozzle <= 0.4 && row.D > 16 && (kind !== 'roller' || (row.D - row.b > 11 && c <= 0.25))) errors.push(`${name}: misura rifiutata`); continue; }
  made++;
  check(name, () => Gen.bearing(p));
  if (kind === 'bush') continue;
  if (kind === 'classic') { // distanza minima tra i due profili = gioco, e costola più alta del gioco
    const [out, inn] = Gen.bearingParts(p);
    const far = (q, pts) => Math.min(...pts.slice(1).map((b, i) => { const a = pts[i], d = [b[0] - a[0], b[1] - a[1]], s = Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a[0] + s * d[0] - q[0], a[1] + s * d[1] - q[1]); }));
    const gap = Math.min(...out.inner.map(q => far(q, inn.outer)), ...inn.outer.map(q => far(q, out.inner)));
    if (Math.abs(gap - c) > 1e-6) errors.push(`${name}: gioco ${gap}, atteso ${c}`);
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], flank = far(mid(out.inner[2], out.inner[3]), inn.outer);
    if (Math.abs(flank - c) > 1e-6) errors.push(`${name}: gioco sui fianchi ${flank}, atteso ${c}`);
    if (Math.max(...inn.outer.map(q => q[1])) <= Math.min(...out.inner.map(q => q[1])) + c) errors.push(`${name}: gli anelli possono separarsi`);
    continue;
  }
  const [out, inn, ...rol] = Gen.bearingParts(p), R = Math.hypot(rol[0].x, rol[0].y), roll = rol[0].outer;
  const dist = (P, Q) => { // distanza minima tra due profili
    const one = (A, C) => Math.min(...A.map(q => Math.min(...C.slice(1).map((b, i) => { const a = C[i], d = [b[0] - a[0], b[1] - a[1]], s = Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(a[0] + s * d[0] - q[0], a[1] + s * d[1] - q[1]); }))));
    return Math.min(one(P, Q), one(Q, P));
  };
  const toOut = out.inner.map(([z, r]) => [z, r - R]), toInn = inn.outer.map(([z, r]) => [z, R - r]), gr = 0.8 * c;
  for (const race of [toOut, toInn]) {
    if (Math.abs(dist(roll, race) - gr) > 1e-6) errors.push(`${name}: gioco ${dist(roll, race)}, atteso ${gr}`);
    const mid = [(roll[2][0] + roll[3][0]) / 2, (roll[2][1] + roll[3][1]) / 2], fl = dist([mid, mid], race);
    if (Math.abs(fl - c) > 1e-6) errors.push(`${name}: gioco sui fianchi ${fl}, atteso ${c}`);
  }
  const free = 2 * R * Math.sin(Math.PI / p.n) - p.rd;
  if (free < c - 1e-9) errors.push(`${name}: rulli troppo vicini`);
  if (free > c + 0.03) errors.push(`${name}: ${free.toFixed(2)} mm tra i rulli, possono inclinarsi`); // nel 608 con 0,65 mm si sdraiavano
  // anche con l'anello interno spostato tutto da un lato (4 volte il gioco), le costole restano dentro la gola del rullo
  if (p.rd / 2 - Math.min(...roll.map(q => q[1])) < 4 * gr + 0.05) errors.push(`${name}: i rulli possono uscire`);
}
// il raccordo sotto la testa deve entrare nel foro della rondella
for (const S of Object.values(Gen.SYS)) for (const r of S.rows) for (const g of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) {
  if (!r.w1) continue;
  const p = { ...r, form: S.form, g }, f = Gen.filletOf(p, 99), hole = (r.w1 + g) / 2 + Math.min(0.15 * r.wh, 0.2);
  if (r.d / 2 + f - Gen.threadGap(p).cr > hole + 1e-9) errors.push(`${r.name} g${g}: il raccordo tocca la rondella`);
}
// il classico 6803 deve restare uguale a bearing_6803_improved.scad (profili [z, r])
const ref = [[[0, 11.62], [0.5, 11.12], [0.94, 11.12], [2, 10.06], [3, 10.06], [4.06, 11.12], [4.5, 11.12], [5, 11.62]], [[0, 10.32], [0.5, 10.82], [0.816, 10.82], [1.876, 9.76], [3.124, 9.76], [4.184, 10.82], [4.5, 10.82], [5, 10.32]]];
const c6803 = Gen.bearingParts({ kind: 'classic', b: 17, D: 26, B: 5, g: 0, o: 0.1, c: 0.3, nozzle: 0.4, N: 48 });
[c6803[0].inner, c6803[1].outer].forEach((pts, i) => pts.forEach((q, j) => { const d = Math.hypot(q[0] - ref[i][j][0], q[1] - ref[i][j][1]); if (d > 0.005) errors.push(`6803 classico: punto ${i}.${j} diverso di ${d.toFixed(3)} mm`); }));
if (Math.abs(c6803[0].outer[1][1] - 13.05) > 1e-9 || Math.abs(c6803[1].inner[1][1] - 8.5) > 1e-9) errors.push('6803 classico: foro o esterno errati');
if ((!only || only === 'bearing') && made < 220) errors.push(`solo ${made} cuscinetti generati`);

// dimensioni di un pezzo noto e formato del file
const m8 = Gen.SYS.metric.rows.find(r => r.name === 'M8');
const bolt = Gen.bolt({ ...m8, N: 48, g: 0, L: 30, b: 22, head: 'hex', drive: 'none', form: 'iso', starts: 1, ...Gen.headDefaults(m8, 'hex', 'none', 0) });
const z = bolt.pos.filter((_, i) => i % 3 === 2);
const height = z.reduce((a, b) => Math.max(a, b)) - z.reduce((a, b) => Math.min(a, b));
if (Math.abs(height - 35.3) > 0.01) errors.push(`M8 × 30: altezza ${height}, attesa 35,3`);
if (Gen.stl(bolt, 'test').byteLength !== 84 + 50 * bolt.idx.length / 3) errors.push('STL: dimensione del file errata');

log(`${count} pezzi controllati, ${errors.length} problemi`);
if (errors.length) { log(errors.join('\n')); throw new Error('Test non superati'); }
