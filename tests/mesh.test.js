// Controlla che ogni pezzo generato sia una mesh chiusa, orientata verso l'esterno e pronta per lo slicer.
// Uso: node tests/mesh.test.js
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

const errors = [];
let count = 0;
function check(name, make) {
  count++;
  try { const p = problem(make()); if (p) errors.push(`${name}: ${p}`); } catch (e) { errors.push(`${name}: ${e.message}`); }
}

for (const [sys, S] of Object.entries(Gen.SYS)) for (const row of S.rows) {
  const base = { ...row, N: 48, form: S.form, starts: row.starts || 1 };
  for (const [g, nozzle] of [[0, 0], [0.1, 0], [0.2, 0.2], [0.3, 0.4], [0.4, 0.6], [0.5, 0.8]])
    check(`${sys} ${row.name} dado, gioco ${g}`, () => Gen.nut({ ...base, g, nozzle, lh: g === 0.2 }));
  check(`${sys} ${row.name} rondella`, () => Gen.washer({ ...base, g: 0.3 }));
  for (const head of ['hex', 'cyl', 'button', 'csk', 'set', 'rod'])
    for (const drive of head === 'hex' || head === 'rod' ? ['none'] : ['hex', 'torx', 'cross', 'slot']) {
      const L = Math.max(8, row.d * 1.5 + (head === 'csk' ? row.d : 0));
      const p = { ...base, g: 0.3, L, b: Math.min(L, row.d), head, drive, ...Gen.headDefaults(row, head, drive, 0.3, S.form) };
      check(`${sys} ${row.name} ${head}/${drive}`, () => {
        const e = Gen.checkHead(p);
        if (e.length) throw new Error(e.join(' '));
        return Gen.bolt(p);
      });
    }
}

// dimensioni di un pezzo noto e formato del file
const m8 = Gen.SYS.metric.rows.find(r => r.name === 'M8');
const bolt = Gen.bolt({ ...m8, N: 48, g: 0, L: 30, b: 22, head: 'hex', drive: 'none', form: 'iso', starts: 1, ...Gen.headDefaults(m8, 'hex', 'none', 0) });
const z = bolt.pos.filter((_, i) => i % 3 === 2);
const height = z.reduce((a, b) => Math.max(a, b)) - z.reduce((a, b) => Math.min(a, b));
if (Math.abs(height - 35.3) > 0.01) errors.push(`M8 × 30: altezza ${height}, attesa 35,3`);
if (Gen.stl(bolt, 'test').byteLength !== 84 + 50 * bolt.idx.length / 3) errors.push('STL: dimensione del file errata');

log(`${count} pezzi controllati, ${errors.length} problemi`);
if (errors.length) { log(errors.join('\n')); throw new Error('Test non superati'); }
