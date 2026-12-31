// Controlla le esportazioni STEP e 3MF: ogni solido STEP deve essere chiuso (step() si ferma se non lo è).
// Uso: node tests/export.test.js [metric|unc|unf|tr|bearing]
const Gen = typeof require === 'function' ? require('../export.js') : globalThis.Gen;
const log = typeof console !== 'undefined' ? console.log : print;
const only = typeof process !== 'undefined' ? process.argv[2] : globalThis.ONLY;

const errors = [];
let count = 0;
function check(name, parts, solids = parts.length) {
  count++;
  try {
    const s = Gen.step(parts, name);
    if ((s.match(/MANIFOLD_SOLID_BREP/g) || []).length !== solids) throw new Error('numero di solidi errato');
    if (/NaN|Infinity|undefined/.test(s)) throw new Error('numeri non validi');
    onPlanes(s);
    if (globalThis.SAVE) globalThis.SAVE(name, s, parts);
  } catch (e) { errors.push(`${name}: ${e.message}`); }
}

// i vertici di ogni faccia piana stanno davvero sul suo piano
function onPlanes(s) {
  const E = new Map([...s.matchAll(/^#(\d+)\s*=\s*([A-Z_0-9]+)\((.*)\);$/gm)].map(m => [m[1], [m[2], m[3]]]));
  const refs = id => [...E.get(id)[1].matchAll(/#(\d+)/g)].map(m => m[1]), xyz = id => E.get(id)[1].match(/\(([^()]*)\)/)[1].split(',').map(Number);
  for (const [id, [type]] of E) if (type === 'ADVANCED_FACE') {
    const r = refs(id), sf = r[r.length - 1];
    if (E.get(sf)[0] !== 'PLANE') continue;
    const [o, n] = refs(refs(sf)[0]).map(xyz);
    for (const b of r.slice(0, -1)) for (const oe of refs(refs(b)[0])) for (const v of refs(refs(oe).pop()).slice(0, 2)) {
      const q = xyz(refs(v)[0]), d = q.reduce((t, x, i) => t + (x - o[i]) * n[i], 0);
      if (Math.abs(d) > 1e-4) throw new Error(`vertice a ${d.toFixed(4)} mm dal suo piano`);
    }
  }
}

for (const [sys, S] of Object.entries(Gen.SYS)) if (!only || only === sys) S.rows.forEach((row, n) => {
  const base = { ...row, ns: row.s, N: 48, form: S.form, starts: row.starts || 1 }, lh = n % 2 === 1;
  for (const [g, nozzle] of [[0, 0], [0.1, 0], [0.2, 0.2], [0.3, 0.4], [0.4, 0.6], [0.5, 0.8]])
    check(`${sys} ${row.name} dado ${g}`, [{ kind: 'nut', p: { ...base, g, nozzle, lh } }]);
  for (const [g, nozzle] of [[0, 0], [0.1, 0], [0.25, 0.4], [0.5, 0.8]]) {
    const p = { ...base, g, nozzle, lh, jl: Math.max(5, Math.ceil(4 * row.P), Math.round(1.2 * row.d)), je: Math.max(3, Math.round(0.7 * row.d)) };
    check(`${sys} ${row.name} giunto ${g}`, [{ kind: 'stud', p }, { kind: 'joint', p, dx: row.d + 8 }]);
  }
  check(`${sys} ${row.name} rondella`, [{ kind: 'washer', p: { ...base, g: 0.3 } }]);
  ['hex', 'cyl', 'button', 'csk', 'set', 'rod'].forEach((head, i) => {
    for (const drive of head === 'hex' || head === 'rod' ? ['none'] : ['hex', 'torx', 'square', 'cross', 'slot']) {
      const g = [0, 0.1, 0.3][(n + i) % 3], h = Gen.headDefaults(row, head, drive, g, S.form);
      const L = Math.round(Math.max(8, row.d * 2.2 + (head === 'csk' ? row.d : 0)) * 10) / 10, b = n % 3 ? row.d * 1.3 : L;
      check(`${sys} ${row.name} ${head} ${drive}`, [{ kind: 'bolt', p: { ...base, g, nozzle: g === 0.3 ? 0.4 : 0, L, b, head, drive, lh, ...h } }]);
    }
  });
});

if (!only || only === 'bearing') for (const [kind, rows] of Object.entries(Gen.BEARINGS)) for (const row of rows) for (const [g, c, nozzle] of [[0.2, 0.15, 0.2], [0.3, 0.2, 0.4], [0.3, 0.3, 0.4], [0, 0.1, 0]]) {
  const p = { ...row, kind, g, c, nozzle, N: 48 };
  if (kind === 'roller') { p.rd = Gen.rollerSize(p); p.n = Gen.maxRollers(p); }
  if (!Gen.checkBearing(p).length) check(`${kind} ${row.name} ${g}`, [{ kind: 'bearing', p }], { bush: 1, classic: 2 }[kind] || p.n + 2);
}

async function test3mf() {
  const m8 = Gen.SYS.metric.rows.find(r => r.name === 'M8'), base = { ...m8, N: 48, g: 0.3, form: 'iso', starts: 1 };
  const nut = Gen.nut(base), washer = Gen.washer(base);
  const b = new Uint8Array(await Gen.threemf([{ g: nut, dx: 0, name: 'Dado & "prova"' }, { g: washer, dx: 20, name: 'Rondella' }], 'kit'));
  const v = new DataView(b.buffer), end = b.length - 22;
  if (v.getUint32(0, true) !== 0x04034b50 || v.getUint32(end, true) !== 0x06054b50 || v.getUint16(end + 10, true) !== 3) errors.push('3MF: archivio non valido');
  if (v.getUint32(end + 16, true) + v.getUint32(end + 12, true) !== end) errors.push('3MF: indice errato');
}

test3mf().catch(e => errors.push('3MF: ' + e.message)).then(() => {
  log(`${count} STEP e 1 3MF controllati, ${errors.length} problemi`);
  if (errors.length) { log(errors.slice(0, 20).join('\n')); if (typeof process !== 'undefined') process.exit(1); throw new Error('Test non superati'); }
});
