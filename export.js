// Esportazione 3MF e STEP. Aggiunge a Gen le funzioni threemf() e step().
// - 3MF: gli stessi triangoli dell'STL, un oggetto per pezzo, con unità in millimetri.
// - STEP (AP214): solidi con superfici vere (piani, cilindri, coni, eliche B-spline), non triangoli.
(function (root) {
  const Gen = typeof module !== 'undefined' ? require('./gen.js') : root.Gen;
  const TAU = Math.PI * 2;

  // ---------- 3MF ----------
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function utf8(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    const e = unescape(encodeURIComponent(s)), b = new Uint8Array(e.length);
    for (let i = 0; i < e.length; i++) b[i] = e.charCodeAt(i);
    return b;
  }
  // comprime se il browser lo permette, altrimenti lascia i dati com'erano
  async function deflate(b) {
    if (typeof CompressionStream === 'undefined') return null;
    try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch { return null; }
  }
  async function zip(files) {
    const out = [], dir = [];
    let at = 0, dirLen = 0;
    for (const [name, text] of files) {
      const raw = typeof text === 'string' ? utf8(text) : new Uint8Array(text), z = await deflate(raw), data = z || raw, nm = utf8(name);
      const common = new DataView(new ArrayBuffer(26));
      [[0, 20], [2, 0x0800], [4, z ? 8 : 0], [6, 0], [8, 0x21]].forEach(([o, v]) => common.setUint16(o, v, true)); // data fissa: 1/1/1980
      [[10, crc32(raw)], [14, data.length], [18, raw.length]].forEach(([o, v]) => common.setUint32(o, v, true));
      common.setUint16(22, nm.length, true);
      const c = new Uint8Array(common.buffer);
      out.push(Uint8Array.of(80, 75, 3, 4), c, nm, data);
      const tail = new DataView(new ArrayBuffer(14)); tail.setUint32(10, at, true);
      dir.push(Uint8Array.of(80, 75, 1, 2, 20, 0), c, new Uint8Array(tail.buffer), nm);
      at += 30 + nm.length + data.length; dirLen += 46 + nm.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, dirLen, true); end.setUint32(16, at, true);
    const all = [...out, ...dir, new Uint8Array(end.buffer)], buf = new Uint8Array(at + dirLen + 22);
    let o = 0;
    for (const x of all) { buf.set(x, o); o += x.length; }
    return buf.buffer;
  }
  const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // parts: [{ g, dx, name }]
  function threemf(parts, title) {
    const num = v => String(+v.toFixed(5)), objs = [], items = [];
    parts.forEach(({ g, dx = 0, dy = 0, name }, n) => {
      const P = g.pos, I = g.idx, v = [], t = [];
      for (let i = 0; i < P.length; i += 3) v.push(`<vertex x="${num(P[i])}" y="${num(P[i + 1])}" z="${num(P[i + 2])}"/>`);
      for (let i = 0; i < I.length; i += 3) t.push(`<triangle v1="${I[i]}" v2="${I[i + 1]}" v3="${I[i + 2]}"/>`);
      objs.push(`<object id="${n + 1}" type="model" name="${xml(name || title)}"><mesh><vertices>${v.join('')}</vertices><triangles>${t.join('')}</triangles></mesh></object>`);
      items.push(`<item objectid="${n + 1}" transform="1 0 0 0 1 0 0 0 1 ${num(dx)} ${num(dy)} 0"/>`);
    });
    const H = '<?xml version="1.0" encoding="UTF-8"?>\n', PK = 'http://schemas.openxmlformats.org/package/2006/';
    return zip([
      ['[Content_Types].xml', `${H}<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${PK}relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`],
      ['3D/3dmodel.model', `${H}<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${xml(title)}</metadata><metadata name="Application">nut-mate</metadata><resources>${objs.join('')}</resources><build>${items.join('')}</build></model>`]
    ]);
  }

  // ---------- STEP: numeri, curve e superfici ----------
  const real = v => { const s = v.toFixed(8).replace(/0+$/, ''); return s === '-0.' ? '0.' : s; };
  const triple = p => `(${real(p[0])},${real(p[1])},${real(p[2])})`;

  // Punti di controllo di una B-spline come combinazioni di valori della funzione: [[parametro, peso], …].
  // cubic: segue la curva con n tratti cubici raccordati (Hermite); poly1 e poly2 sono esatti per gradi 1 e 2.
  function cubic(a, b, n) {
    const h = (b - a) / n, e = h * 1e-3, w = 1 / 6 / 1e-3, rows = [[[a, 1]]];
    for (let i = 0; i <= n; i++) {
      const u = a + h * i;
      if (i > 0) rows.push([[u, 1], [u + e, -w], [u - e, w]]);
      if (i < n) rows.push([[u, 1], [u + e, w], [u - e, -w]]);
    }
    rows.push([[b, 1]]);
    return { deg: 3, rows, knots: Array.from({ length: n + 1 }, (_, i) => a + h * i), mult: Array.from({ length: n + 1 }, (_, i) => i && i < n ? 2 : 4) };
  }
  const poly1 = (a, b) => ({ deg: 1, rows: [[[a, 1]], [[b, 1]]], knots: [a, b], mult: [2, 2] });
  const poly2 = (a, b) => ({ deg: 2, rows: [[[a, 1]], [[(a + b) / 2, 2], [a, -0.5], [b, -0.5]], [[b, 1]]], knots: [a, b], mult: [3, 3] });
  const mix = (terms, f) => terms.reduce((s, [u, w]) => { const p = f(u); return [s[0] + w * p[0], s[1] + w * p[1], s[2] + w * p[2]]; }, [0, 0, 0]);
  // tratti necessari per restare entro 0,000004 mm da un arco di raggio r
  const spans = (dt, r) => Math.max(1, Math.ceil(Math.abs(dt) / Math.pow(384 * 4e-6 / Math.max(r, 0.1), 0.25)));

  // File STEP: elenco di entità numerate
  function writer() {
    const lines = [], cache = new Map();
    const add = s => { lines.push(s); return '#' + lines.length; };
    const once = s => { let id = cache.get(s); if (!id) cache.set(s, id = add(s)); return id; };
    const pt = p => once(`CARTESIAN_POINT('',${triple(p)})`), dir = p => once(`DIRECTION('',${triple(p)})`);
    const ax = (o, z, x) => once(`AXIS2_PLACEMENT_3D('',${pt(o)},${dir(z)},${dir(x)})`);
    const list = a => `(${a.join(',')})`;
    return { lines, add, once, pt, dir, ax, list };
  }

  // Un solido: vertici e spigoli condivisi tra le facce, controllati alla fine
  function solid(W, dx, dy = 0) {
    const at = p => [p[0] + dx, p[1] + dy, p[2]], grid = new Map(), edges = new Map(), faces = [], Q = 1e-4, TOL = 1e-5;
    function vertex(p) {
      const c = p.map(v => Math.round(v / Q));
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++)
        for (const v of grid.get(`${c[0] + i},${c[1] + j},${c[2] + k}`) || []) if (Math.hypot(v.p[0] - p[0], v.p[1] - p[1], v.p[2] - p[2]) < TOL) return v;
      const v = { p, n: grid.size + ':' + c, id: W.add(`VERTEX_POINT('',${W.pt(at(p))})`) }, key = c.join();
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(v);
      return v;
    }
    // f: punto al variare di s tra 0 e 1. kind: line, circle (verso antiorario attorno a Z), oppure una B-spline { op }
    function edge(f, kind) {
      const a = vertex(f(0)), b = vertex(f(1)), m = f(0.5);
      const key = a.id < b.id ? a.id + b.id : b.id + a.id;
      if (!edges.has(key)) edges.set(key, []);
      for (const e of edges.get(key)) if (Math.hypot(e.m[0] - m[0], e.m[1] - m[1], e.m[2] - m[2]) < 1e-3) return { e, fwd: e.a === a };
      let curve;
      if (kind === 'line') {
        const d = b.p.map((v, i) => v - a.p[i]), l = Math.hypot(...d);
        curve = W.add(`LINE('',${W.pt(at(a.p))},${W.add(`VECTOR('',${W.dir(d.map(v => v / l))},1.)`)})`);
      } else if (kind === 'circle') curve = W.add(`CIRCLE('',${W.ax([dx, dy, a.p[2]], [0, 0, 1], [1, 0, 0])},${real(Math.hypot(a.p[0], a.p[1]))})`);
      else {
        const { op } = kind, cp = op.rows.map(r => mix(r, f));
        cp[0] = a.p; cp[cp.length - 1] = b.p;
        curve = W.add(`B_SPLINE_CURVE_WITH_KNOTS('',${op.deg},${W.list(cp.map(p => W.pt(at(p))))},.UNSPECIFIED.,.F.,.F.,${W.list(op.mult)},${W.list(op.knots.map(real))},.UNSPECIFIED.)`);
      }
      const e = { a, b, m, id: W.add(`EDGE_CURVE('',${a.id},${b.id},${curve},.T.)`), use: 0, n: 0 };
      edges.get(key).push(e);
      return { e, fwd: true };
    }
    const flip = u => ({ e: u.e, fwd: !u.fwd });
    // loops: contorni antiorari visti dall'esterno del pezzo; same: la normale della superficie esce dal pezzo
    function face(surface, loops, same) {
      const b = loops.map((lp, i) => {
        const o = lp.map(({ e, fwd }) => { e.use += fwd ? 1 : -1; e.n++; return W.add(`ORIENTED_EDGE('',*,*,${e.id},${fwd ? '.T.' : '.F.'})`); });
        return W.add(`${i ? 'FACE_BOUND' : 'FACE_OUTER_BOUND'}('',${W.add(`EDGE_LOOP('',${W.list(o)})`)},.T.)`);
      });
      faces.push(W.add(`ADVANCED_FACE('',${W.list(b)},${surface},${same ? '.T.' : '.F.'})`));
    }
    const plane = (o, n, x) => W.add(`PLANE('',${W.ax(at(o), n, x)})`);
    function bsurf(f, U, V) {
      const cp = U.rows.map(ru => V.rows.map(rv => W.pt(at(mix(ru, u => mix(rv, v => f(u, v)))))));
      return W.add(`B_SPLINE_SURFACE_WITH_KNOTS('',${U.deg},${V.deg},${W.list(cp.map(W.list))},.UNSPECIFIED.,.F.,.F.,.F.,${W.list(U.mult)},${W.list(V.mult)},${W.list(U.knots.map(real))},${W.list(V.knots.map(real))},.UNSPECIFIED.)`);
    }
    // faccia piana a quota z: ogni contorno è formato dagli spigoli delle superfici vicine, percorsi al contrario
    function cap(z, up, rims) {
      const loops = rims.map(rim => {
        const left = rim.map(flip), end = u => u.fwd ? u.e.b : u.e.a, start = u => u.fwd ? u.e.a : u.e.b, out = [left.shift()];
        while (left.length) {
          const i = left.findIndex(u => start(u) === end(out[out.length - 1]));
          if (i < 0) throw new Error('STEP: contorno aperto');
          out.push(left.splice(i, 1)[0]);
        }
        return out;
      });
      face(plane([0, 0, z], [0, 0, up ? 1 : -1], [1, 0, 0]), loops, true);
    }
    function close() {
      for (const l of edges.values()) for (const e of l) if (e.n !== 2 || e.use !== 0) throw new Error('STEP: solido non chiuso');
      return W.add(`MANIFOLD_SOLID_BREP('',${W.add(`CLOSED_SHELL('',${W.list(faces)})`)})`);
    }
    return { at, edge, flip, face, plane, bsurf, cap, close, dx, dy, W };
  }

  // ---------- superfici attorno all'asse, descritte sul piano (angolo, quota) ----------
  // Ogni zona è un poligono con un raggio r(θ, z). Filetti, coni e cilindri hanno tutti confini diritti su questo piano.
  const SECT = [[0, Math.PI], [Math.PI, TAU]];
  // r = a + b·θ + c·z
  const linear = (a, b, c) => ({ a, b, c, r: (t, z) => a + b * t + c * z });
  const rect = ([t0, t1], z0, z1) => [[t0, z0], [t1, z0], [t1, z1], [t0, z1]];
  // parte del poligono dove a + b·θ + c·z >= 0
  function clip(poly, a, b, c) {
    const out = [], v = poly.map(p => { const x = a + b * p[0] + c * p[1]; return Math.abs(x) < 1e-9 ? 0 : x; });
    poly.forEach((p, i) => {
      const j = (i + 1) % poly.length, q = poly[j];
      if (v[i] >= 0) out.push(p);
      if (v[i] * v[j] < 0) { const s = v[i] / (v[i] - v[j]); out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]); }
    });
    return out;
  }
  // divide un poligono tra più funzioni: vince la più piccola (sign = 1) o la più grande (sign = -1)
  function envelope(cells, poly, fs, sign, sec) {
    fs.forEach((f, i) => {
      let p = poly;
      fs.forEach((g, j) => { if (i !== j && p.length > 2) p = clip(p, sign * (g.a - f.a), sign * (g.b - f.b), sign * (g.c - f.c)); });
      if (p.length > 2) cells.push({ poly: p, f, sec });
    });
  }
  // Zone di un filetto tra z0 e z1. o: { P, sig (pendenza dell'elica), phase, R, h, c, w (cresta e fianco in passi), top, fade }
  // top: quota del fondo (1 = profondità piena) · fade: quota da cui il filetto nasce, in un passo
  function threadCells(cells, z0, z1, o, others, sign) {
    const fw = o.f * o.top, br = [[0, o.c, 0], [o.c, o.c + fw, 1], [o.c + fw, 1 - fw, 2], [1 - fw, 1, 3]];
    SECT.forEach((S, sec) => {
      const ws = [z0 - o.sig * S[0], z0 - o.sig * S[1], z1 - o.sig * S[0], z1 - o.sig * S[1]];
      for (let j = Math.floor(Math.min(...ws) / o.P + o.phase) - 1; j <= Math.max(...ws) / o.P + o.phase + 1; j++) for (const [u0, u1, kind] of br) {
        const wa = o.P * (j + u0 - o.phase), wb = o.P * (j + u1 - o.phase);
        let poly = clip(rect(S, z0, z1), -wa, -o.sig, 1);
        if (poly.length > 2) poly = clip(poly, wb, o.sig, -1);
        if (poly.length < 3) continue;
        // profondità relativa: m0 + m1·(z − sig·θ)
        const m1 = kind === 1 ? 1 / (o.P * o.f) : kind === 3 ? -1 / (o.P * o.f) : 0;
        const m0 = kind === 0 ? 0 : kind === 2 ? o.top : kind === 1 ? -wa * m1 : -wb * m1;
        let f;
        if (o.fade === undefined) f = linear(o.R - o.h * m0, o.h * m1 * o.sig, -o.h * m1);
        else if (m1) f = { r: (t, z) => o.R - o.h * (m0 + m1 * (z - o.sig * t)) * (z - o.fade) / o.P, quad: true };
        else f = linear(o.R + o.h * m0 * o.fade / o.P, 0, -o.h * m0 / o.P);
        if (m1) { f.sig = o.sig; f.tag = `${j}.${kind}.${o.fade === undefined ? 0 : 1}`; }
        if (f.quad) cells.push({ poly, f, sec }); else envelope(cells, poly, [f, ...others], sign, sec);
      }
    });
  }
  const bandCells = (cells, z0, z1, f) => SECT.forEach((S, sec) => cells.push({ poly: rect(S, z0, z1), f, sec }));

  // Trasforma le zone in facce del solido. Restituisce gli spigoli dei bordi inferiore e superiore.
  function lateral(B, cells, inner) {
    // 1. vertici comuni
    const V = [], hash = new Map(), Q = 1e-5;
    const vert = (t, z) => {
      const i = Math.round(t / Q), j = Math.round(z / Q);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = hash.get(`${i + a},${j + b}`); if (k !== undefined && Math.abs(V[k][0] - t) < 1e-6 && Math.abs(V[k][1] - z) < 1e-6) return k; }
      V.push([t, z]); hash.set(`${i},${j}`, V.length - 1);
      return V.length - 1;
    };
    for (const c of cells) c.v = c.poly.map(([t, z]) => vert(t, z)).filter((x, i, a) => x !== a[(i + 1) % a.length]);
    for (const [t, z] of V.slice()) { if (Math.abs(t) < 1e-6) vert(TAU, z); if (Math.abs(t - TAU) < 1e-6) vert(0, z); }
    const area = v => v.reduce((s, x, i) => { const p = V[x], q = V[v[(i + 1) % v.length]]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
    cells = cells.filter(c => c.v.length > 2 && area(c.v) > 1e-9);
    // 2. ogni lato si divide dove tocca un vertice di un'altra zona
    const byZ = V.map((_, i) => i).sort((a, b) => V[a][1] - V[b][1]), zs = byZ.map(i => V[i][1]);
    const from = z => { let a = 0, b = zs.length; while (a < b) { const m = (a + b) >> 1; if (zs[m] < z) a = m + 1; else b = m; } return a; };
    const line = (a, b) => {
      const p = V[a], q = V[b], d = [q[0] - p[0], q[1] - p[1]], l2 = d[0] * d[0] + d[1] * d[1], hit = [];
      for (let i = from(Math.min(p[1], q[1]) - 1e-6); i < zs.length && zs[i] <= Math.max(p[1], q[1]) + 1e-6; i++) {
        const k = byZ[i];
        if (k === a || k === b) continue;
        const x = V[k][0] - p[0], y = V[k][1] - p[1], s = (x * d[0] + y * d[1]) / l2;
        if (s > 0 && s < 1 && Math.abs(x * d[1] - y * d[0]) / Math.sqrt(l2) < 1e-6) hit.push([s, k]);
      }
      return hit.sort((x, y) => x[0] - y[0]).map(x => x[1]);
    };
    // 3. le zone vicine con la stessa superficie diventano una faccia sola
    const groups = new Map();
    for (const c of cells) {
      const f = c.f, key = c.sec + '|' + (f.tag || `${f.a.toFixed(7)},${f.c.toFixed(7)}`);
      if (!groups.has(key)) groups.set(key, { f, next: new Map() });
      const { next } = groups.get(key);
      c.v.forEach((a, i) => {
        const b = c.v[(i + 1) % c.v.length], chain = [a, ...line(a, b), b];
        for (let k = 0; k + 1 < chain.length; k++) {
          const [p, q] = [chain[k], chain[k + 1]];
          if (next.get(q)?.delete(p)) continue;
          if (!next.has(p)) next.set(p, new Set());
          next.get(p).add(q);
        }
      });
    }
    const faces = [], ang = (a, b) => Math.atan2(V[b][1] - V[a][1], V[b][0] - V[a][0]);
    for (const { f, next } of groups.values()) {
      const loops = [];
      for (const [s, set] of next) while (set.size) {
        const lp = [];
        let a = s, prev = null;
        do {
          const o = [...next.get(a)];
          // dove due contorni si toccano in un punto, li tiene separati
          let b = o[0];
          if (o.length > 1 && prev !== null) { const back = ang(a, prev); b = o.reduce((x, y) => (((back - ang(a, y)) % TAU + TAU) % TAU) < (((back - ang(a, x)) % TAU + TAU) % TAU) ? y : x); }
          next.get(a).delete(b); lp.push(a); prev = a; a = b;
        } while (a !== s);
        loops.push(lp);
      }
      const outer = loops.filter(l => area(l) > 0), holes = loops.filter(l => area(l) < 0);
      if (holes.length && outer.length !== 1) throw new Error('STEP: facce non riconosciute');
      outer.forEach((l, i) => faces.push({ f, loops: i ? [l] : [l, ...holes] }));
    }
    // 4. toglie i vertici rimasti a metà di un lato diritto
    const near = new Map(), link = (a, b) => { if (!near.has(a)) near.set(a, new Set()); near.get(a).add(b); };
    for (const F of faces) for (const l of F.loops) l.forEach((a, i) => { const b = l[(i + 1) % l.length]; link(a, b); link(b, a); });
    const drop = new Set();
    for (const [v, s] of near) {
      if (s.size !== 2 || V[v][0] < 1e-6 || V[v][0] > TAU - 1e-6) continue;
      const [a, b] = [...s].map(x => V[x]), p = V[v], u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]];
      if (Math.abs(u[0] * w[1] - u[1] * w[0]) / Math.hypot(...u) / Math.hypot(...w) < 1e-6 && u[0] * w[0] + u[1] * w[1] > 0) drop.add(v);
    }
    // 5. facce
    const xyz = (r, t, z) => [r * Math.cos(t), r * Math.sin(t), z];
    const zMin = zs[0], zMax = zs[zs.length - 1], low = [], high = [];
    for (const { f, loops } of faces) {
      const all = [];
      const bounds = loops.map(l0 => {
        const l = l0.filter(v => !drop.has(v));
        all.push(...l);
        const es = l.map((ia, i) => {
          const ib = l[(i + 1) % l.length], sw = V[ia][0] > V[ib][0] + 1e-9 || (Math.abs(V[ia][0] - V[ib][0]) <= 1e-9 && V[ia][1] > V[ib][1]);
          const [p, q] = sw ? [V[ib], V[ia]] : [V[ia], V[ib]], dt = q[0] - p[0], dz = q[1] - p[1];
          const g = s => { const t = p[0] + dt * s, z = p[1] + dz * s; return xyz(f.r(t, z), t, z); };
          const r0 = f.r(p[0], p[1]), r1 = f.r(q[0], q[1]);
          let kind;
          if (Math.abs(dt) < 1e-9) kind = f.quad ? { op: poly2(0, 1) } : 'line';
          else if (Math.abs(dz) < 1e-9 && Math.abs(r0 - r1) < 1e-9 && !f.quad) kind = 'circle';
          else if (Math.abs(dz) < 1e-9 && Math.abs(r0 - r1) < 1e-9 && Math.abs(f.r(p[0] + dt / 2, p[1]) - r0) < 1e-9) kind = 'circle';
          else kind = { op: cubic(0, 1, spans(dt, Math.max(r0, r1))) };
          const e = B.edge(g, kind), u = sw ? B.flip(e) : e, use = inner ? B.flip(u) : u;
          if (Math.abs(dz) < 1e-6 && Math.abs(p[1] - zMin) < 1e-6) low.push(use);
          if (Math.abs(dz) < 1e-6 && Math.abs(p[1] - zMax) < 1e-6) high.push(use);
          return use;
        });
        return inner ? es.reverse() : es;
      });
      let sf;
      if (!f.tag && Math.abs(f.c) < 1e-9) sf = B.W.add(`CYLINDRICAL_SURFACE('',${B.W.ax([B.dx, B.dy, 0], [0, 0, 1], [1, 0, 0])},${real(f.a)})`);
      else if (!f.tag) {
        const z = all.map(v => V[v][1]).reduce((a, b) => f.r(0, a) < f.r(0, b) ? a : b); // quota dove il cono è più stretto
        sf = B.W.add(`CONICAL_SURFACE('',${B.W.ax([B.dx, B.dy, z], [0, 0, Math.sign(f.c)], [1, 0, 0])},${real(f.r(0, z))},${real(Math.atan(Math.abs(f.c)))})`);
      } else {
        const ts = all.map(v => V[v][0]), w = all.map(v => V[v][1] - f.sig * V[v][0]);
        const t0 = Math.min(...ts) - 0.01, t1 = Math.max(...ts) + 0.01, m = 0.02 * (Math.max(...w) - Math.min(...w)), w0 = Math.min(...w) - m, w1 = Math.max(...w) + m;
        const g = (t, x) => { const z = x + f.sig * t; return xyz(f.r(t, z), t, z); };
        sf = B.bsurf(g, cubic(t0, t1, spans(t1 - t0, Math.hypot(...g(t0, w0).slice(0, 2)))), f.quad ? poly2(w0, w1) : poly1(w0, w1));
      }
      B.face(sf, bounds, !inner);
    }
    return { low, high };
  }

  // ---------- teste, impronte ed esagoni ----------
  const arc = (r, z, t0, t1) => s => { const t = t0 + (t1 - t0) * s; return [r * Math.cos(t), r * Math.sin(t), z]; };
  const seg = (p, q) => s => p.map((v, i) => v + (q[i] - v) * s);

  // Esterno esagonale (apotema a) alto H con smussi conici: cone = [raggio sulla faccia, pendenza] oppure null
  function hexSide(B, a, H, bottom, top) {
    const S = Math.PI / 3, rc = a / Math.cos(S / 2), low = [], high = [];
    const corner = (i, z) => [rc * Math.cos(i * S), rc * Math.sin(i * S), z];
    // bordo tra faccia piana e smusso (iperbole), da uno spigolo dell'esagono al successivo
    const rim = (i, end) => {
      const c = end ? top : bottom;
      if (!c) return B.edge(seg(corner(i, end ? H : 0), corner(i + 1, end ? H : 0)), 'line');
      return B.edge(s => { const x = (s - 0.5) * S, t = (i + s) * S, r = a / Math.cos(x), d = (r - c[0]) / c[1]; return [r * Math.cos(t), r * Math.sin(t), end ? H - d : d]; }, { op: cubic(0, 1, 2 * spans(S, rc)) });
    };
    const zb = bottom ? (rc - bottom[0]) / bottom[1] : 0, zt = H - (top ? (rc - top[0]) / top[1] : 0);
    const up = i => B.edge(seg(corner(i % 6, zb), corner(i % 6, zt)), 'line');
    for (let i = 0; i < 6; i++) {
      const lo = rim(i, false), hi = rim(i, true), n = (i + 0.5) * S;
      if (!bottom) low.push(lo);
      if (!top) high.push(B.flip(hi));
      B.face(B.plane([a * Math.cos(n), a * Math.sin(n), 0], [Math.cos(n), Math.sin(n), 0], [0, 0, 1]), [[lo, up(i + 1), B.flip(hi), B.flip(up(i))]], true);
    }
    for (const [c, end] of [[bottom, false], [top, true]]) {
      if (!c) continue;
      const z0 = end ? H : 0, z1 = end ? zt : zb;
      const side = i => B.edge(seg([c[0] * Math.cos(i * S), c[0] * Math.sin(i * S), z0], corner(i, z1)), 'line');
      const sf = B.W.add(`CONICAL_SURFACE('',${B.W.ax([B.dx, B.dy, z0], [0, 0, end ? -1 : 1], [1, 0, 0])},${real(c[0])},${real(Math.atan(c[1]))})`);
      for (const i of [0, 3]) {
        const e = B.edge(arc(c[0], z0, i * S, (i + 3) * S), 'circle');
        let lp = [e, side((i + 3) % 6), ...[2, 1, 0].map(k => B.flip(rim(i + k, end))), B.flip(side(i))];
        if (end) lp = lp.map(B.flip).reverse();
        (end ? high : low).push(lp[end ? lp.length - 1 : 0]);
        B.face(sf, [lp], true);
      }
    }
    return { low, high };
  }

  // Impronta scavata da z = 0 a z = dt; c = allargamento dovuto al gioco. Restituisce il bordo sulla faccia.
  // ef: smusso a 45° all'ingresso, dove i lati si allontanano dall'asse
  // roof: fondo a cono, l'impronta si restringe verso l'asse fino alla scala s in h mm
  function pocket(B, drive, ds, ds2, dt, c0, ef, roof) {
    const walls = []; // [punto(s), curva o segmento, normale verso l'asse]
    const off = z => c0 + Math.max(0, ef - z);
    const polygon = at => at(c0).forEach((_, i, all) => {
      const f = z => { const pts = at(off(z)); return seg([...pts[i], z], [...pts[(i + 1) % all.length], z]); }, p = all[i], q = all[(i + 1) % all.length], l = Math.hypot(p[0] - q[0], p[1] - q[1]);
      walls.push({ f, n: [(p[1] - q[1]) / l, (q[0] - p[0]) / l] });
    });
    if (drive === 'hex') polygon(c => { const r = (ds / 2 + c) / Math.cos(Math.PI / 6); return [0, 1, 2, 3, 4, 5].map(i => [r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3)]); });
    if (drive === 'square') polygon(c => { const a = ds / 2 + c; return [[a, -a], [a, a], [-a, a], [-a, -a]]; });
    if (drive === 'slot') polygon(c => { const x = ds2 / 2 + c, y = ds / 2 + c; return [[x, -y], [x, y], [-x, y], [-x, -y]]; });
    if (drive === 'cross') polygon(c => { const x = ds / 2 + c, y = ds2 / 2 + c; return [[x, -y], [x, y], [y, y], [y, x], [-y, x], [-y, y], [-x, y], [-x, -y], [-y, -y], [-y, -x], [y, -x], [y, -y]]; });
    if (drive === 'torx') {
      // stessa curva dell'STL, percorsa con un parametro che resta regolare anche sulle punte
      const ro = ds / 2, ri = ds2 / 2;
      const xy = (u, c) => { // u da 0 (valle) a 1 (punta) a 2 (valle successiva)
        const f = (u - 0.5) * Math.PI, q = Math.sin(f), b = Math.acos(Math.max(-1, Math.min(1, Math.sign(q) * q * q))) / 6;
        const t = f < -Math.PI / 2 ? -Math.PI / 3 + b : f > Math.PI / 2 ? b : -b, r = ri + (ro - ri) * (1 + q) / 2 + c;
        return [r, t];
      };
      for (let i = 0; i < 6; i++) for (const h of [0, 1]) walls.push({ f: z => s => { const [r, t] = xy(h + s, off(z)), a = t + i * Math.PI / 3; return [r * Math.cos(a), r * Math.sin(a), z]; }, curve: true });
    }
    const open = [], floor = [], op = cubic(0, 1, 24), end = dt + roof.h, scale = z => z > dt ? 1 - (1 - roof.s) * (z - dt) / roof.h : 1;
    for (const w of walls) { const f = w.f; w.f = z => { const g = f(z), k = scale(z); return k === 1 ? g : s => { const q = g(s); return [q[0] * k, q[1] * k, z]; }; }; }
    for (const [z0, z1] of (ef ? [[0, ef], [ef, dt]] : [[0, dt]]).concat(roof.h ? [[dt, end]] : [])) walls.forEach((w, i) => {
      const nx = walls[(i + 1) % walls.length], kind = w.curve ? { op } : 'line', g0 = w.f(z0), g1 = w.f(z1);
      // pendenza della parete: 45° all'ingresso, sul fondo quanto serve per arrivare alla scala s
      const m = w.curve ? 0 : z1 === ef ? 1 : z0 === dt ? -(g0(0)[0] * w.n[0] + g0(0)[1] * w.n[1]) * (1 - roof.s) / roof.h : 0, l = Math.hypot(1, m);
      const lo = B.edge(g0, kind), hi = B.edge(g1, kind), va = B.edge(seg(g0(0), g1(0)), 'line'), vb = B.edge(seg(nx.f(z0)(0), nx.f(z1)(0)), 'line');
      const sf = w.curve ? B.bsurf((s, z) => w.f(z)(s), op, poly1(z0, z1))
        : m ? B.plane(g0(0), [w.n[0] / l, w.n[1] / l, -m / l], [w.n[1], -w.n[0], 0]) : B.plane(g0(0), [...w.n, 0], [0, 0, 1]);
      B.face(sf, [[B.flip(lo), va, hi, B.flip(vb)]], !w.curve);
      if (z0 === 0) open.push(B.flip(lo));
      if (z1 === end) floor.push(hi);
    });
    B.cap(end, false, [floor]);
    return open;
  }

  // ---------- pezzi ----------
  const COT30 = Math.sqrt(3);
  function threadOf(p) {
    const tr = p.form === 'tr', st = Math.max(1, Math.round(p.starts || 1)), s = p.lh ? -1 : 1;
    return { P: p.P, sig: s * p.P * st / TAU, phase: p.lh ? -st / 2 : 0, h: (tr ? 0.5 : 0.5413) * p.P, c: tr ? 0.366 : 0.125, gap: Gen.threadGap(p), f: tr ? 0.134 : 0.3125, top: 1 };
  }
  function boltSolid(W, dx, p) {
    const B = solid(W, dx), head = p.head || 'hex', headless = head === 'rod' || head === 'set', k = headless ? 0 : p.k, c = (p.g || 0) / 2;
    const drive = head === 'hex' || head === 'rod' ? 'none' : (p.drive || 'none'), R = p.d / 2, o = threadOf(p), { cr, dc } = o.gap, tip = Gen.coreTip(p) - cr;
    const L = head === 'csk' ? p.L - k : p.L, b = headless ? L : Math.min(p.b, L), top = k + L, cells = [];
    if (b < 1.6 * p.P) throw new Error('Per lo STEP il tratto filettato deve essere lungo almeno 1,6 passi.');
    // gambo: parte liscia, un passo in cui il filetto nasce, filetto pieno con la punta smussata
    let zt = top - b;
    if (zt - k < 1e-4) zt = k;
    o.R = R - cr; o.c -= dc; o.phase -= k / p.P;
    const end = linear(tip + top, 0, -1);
    if (headless) threadCells(cells, 0, top, o, [end, linear(tip, 0, 1)], 1);
    else {
      const fr = head === 'csk' ? 0 : Gen.filletOf(p, L - b);
      if (fr) bandCells(cells, k, k + fr, linear(R - cr + fr + k, 0, -1));
      if (zt > k) bandCells(cells, k + fr, zt, linear(R - cr, 0, 0));
      threadCells(cells, zt, zt + p.P, { ...o, fade: zt }, [], 1);
      threadCells(cells, zt + p.P, top, o, [end], 1);
    }
    let face; // bordo della faccia appoggiata al piano
    if (headless) { const s = lateral(B, cells, false); face = s.low; B.cap(top, true, [s.high]); }
    else {
      let rim;
      if (head === 'hex') {
        const a = p.s / 2, rc = a / Math.cos(Math.PI / 6), r0 = 0.92 * a, zc = Math.min(k * 0.45, (rc - r0) / (p.nozzle > 0 ? 1 : COT30));
        const h = hexSide(B, a, k, [r0, (rc - r0) / zc], null);
        face = h.low; rim = h.high;
      } else {
        const R0 = p.dk / 2, rb = Gen.bottomR(head, p.dk, k), hc = [];
        if (head === 'cyl') { bandCells(hc, 0, R0 - rb, linear(rb, 0, 1)); bandCells(hc, R0 - rb, k, linear(R0, 0, 0)); }
        if (head === 'csk') { const e = 0.08 * k, m = (R - R0) / (k - e), into = cr === 0 ? cells : hc, ce = Gen.cskEdge(p); if (ce) bandCells(into, 0, ce, linear(R0 - ce, 0, 1)); bandCells(into, ce, e, linear(R0, 0, 0)); bandCells(into, e, k, linear(R0 - m * e, 0, m)); }
        if (head === 'button') {
          const D = Gen.dome(p.dk, k), kd = D.kd, dome = (t, f) => { const [z, r] = D.at(f); return [r * Math.cos(t), r * Math.sin(t), z]; };
          const mer = cubic(0, 1, 12), side = t => B.edge(s => dome(t, D.f0 + s * (Math.PI / 2 - D.f0)), { op: mer }), sf = B.bsurf(dome, cubic(-0.01, Math.PI + 0.01, spans(Math.PI, R0)), cubic(D.f0, Math.PI / 2, 12));
          const sf2 = B.bsurf(dome, cubic(Math.PI - 0.01, TAU + 0.01, spans(Math.PI, R0)), cubic(D.f0, Math.PI / 2, 12));
          face = [];
          SECT.forEach(([t0, t1], i) => { const lo = B.edge(arc(rb, 0, t0, t1), 'circle'); face.push(lo); B.face(i ? sf2 : sf, [[lo, side(t1 % TAU), B.flip(B.edge(arc(R0, kd, t0, t1), 'circle')), B.flip(side(t0))]], true); });
          bandCells(hc, kd, k, linear(R0, 0, 0));
        }
        if (hc.length) { const h = lateral(B, hc, false); rim = h.high; if (!face) face = h.low; }
      }
      const s = lateral(B, cells, false);
      B.cap(top, true, [s.high]);
      if (rim) B.cap(k, true, [rim, s.low]); else face = s.low;
    }
    const rims = [face];
    if (drive !== 'none') rims.push(pocket(B, drive, p.ds, drive === 'slot' && !(p.ds2 > 0) ? Gen.slotLen(Gen.driveR(head, p.dk, k, p.dt), p.ds) : p.ds2, p.dt, c, Gen.leadIn({ ...p, head, drive }), Gen.driveRoof({ ...p, head, drive })));
    B.cap(0, false, rims);
    return B.close();
  }
  function nutSolid(W, dx, p) {
    const B = solid(W, dx), m = p.m, R = p.d / 2, a = p.s / 2, o = threadOf(p), cl = o.gap.cr, w = p.nozzle > 0 ? p.nozzle : 0;
    const rc = a / Math.cos(Math.PI / 6), r0 = 0.92 * a, slope = w ? 1 : COT30;
    const zb = Math.min(m * 0.3, (rc - r0) / slope), zt = Math.min(m * 0.3, (rc - r0) / COT30);
    const out = hexSide(B, a, m, [r0, (rc - r0) / zb], [r0, (rc - r0) / zt]);
    const csk = Math.min(R + cl + 0.15 * p.P, r0 - 0.5), cskB = Math.min(csk + (w ? 0.2 : 0), r0 - 0.5);
    o.R = R + cl; o.c += o.gap.dc; o.top = 1 - Gen.nutTrunc(p) / o.h;
    const cells = [];
    threadCells(cells, 0, m, o, [linear(cskB, 0, -1), linear(csk - m, 0, 1)], -1);
    const inn = lateral(B, cells, true);
    B.cap(0, false, [out.low, inn.low]);
    B.cap(m, true, [out.high, inn.high]);
    return B.close();
  }
  // forma per il foro del giunto (Gen.joint): imbocco e filetto pieno, poi il cono che lo chiude
  function jointSolid(W, dx, p) {
    const B = solid(W, dx), G = Gen.jointGeo(p), o = threadOf(p), cells = [], mid = G.depth / 2, cone = linear(G.C, 0, -1);
    o.R = G.R + G.cr; o.c += G.dc; o.top = 1 - Gen.nutTrunc(p) / o.h; o.phase += (p.je - G.shift) / p.P;
    threadCells(cells, 0, mid, o, [linear(G.mouth, 0, -1)], -1);
    threadCells(cells, mid, G.ze, o, [cone], 1);
    bandCells(cells, G.ze, G.H, cone);
    const s = lateral(B, cells, false);
    B.cap(0, false, [s.low]); B.cap(G.H, true, [s.high]);
    return B.close();
  }
  function washerSolid(W, dx, p) {
    const B = solid(W, dx), r1 = (p.w1 + (p.g || 0)) / 2, r2 = p.w2 / 2, h = p.wh, c = Math.min(0.15 * h, 0.2), oc = [], ic = [];
    bandCells(oc, 0, c, linear(r2 - c, 0, 1)); bandCells(oc, c, h - c, linear(r2, 0, 0)); bandCells(oc, h - c, h, linear(r2 - c + h, 0, -1));
    bandCells(ic, 0, c, linear(r1 + c, 0, -1)); bandCells(ic, c, h - c, linear(r1, 0, 0)); bandCells(ic, h - c, h, linear(r1 + c - h, 0, 1));
    const out = lateral(B, oc, false), inn = lateral(B, ic, true);
    B.cap(0, false, [out.low, inn.low]); B.cap(h, true, [out.high, inn.high]);
    return B.close();
  }

  // cuscinetto o boccola: un solido per ogni anello e per ogni rullo
  const bearingSolids = (W, dx, p) => Gen.bearingParts(p).map(({ x, y, outer, inner }) => {
    const B = solid(W, dx + x, y), side = (pts, inn) => {
      const cells = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [z0, r0] = pts[i], [z1, r1] = pts[i + 1], m = (r1 - r0) / (z1 - z0);
        bandCells(cells, z0, z1, linear(r0 - m * z0, 0, m));
      }
      return lateral(B, cells, inn);
    };
    const o = side(outer, false), i = inner && side(inner, true);
    B.cap(0, false, i ? [o.low, i.low] : [o.low]);
    B.cap(p.B, true, i ? [o.high, i.high] : [o.high]);
    return B.close();
  });

  // parts: [{ kind: 'bolt' | 'nut' | 'washer' | 'bearing' | 'stud' | 'joint', p, dx }], con gli stessi parametri delle funzioni di Gen
  function step(parts, title) {
    const W = writer(), name = String(title || 'nut-mate').replace(/[^\x20-\x7e]/g, '_').replace(/'/g, "''");
    const make = { bolt: boltSolid, nut: nutSolid, stud: (W, dx, p) => boltSolid(W, dx, Gen.jointStud(p)), joint: jointSolid, washer: washerSolid, bearing: bearingSolids };
    const solids = parts.flatMap(x => make[x.kind](W, x.dx || 0, x.p)), A = W.add;
    const app = A("APPLICATION_CONTEXT('automotive design')");
    A(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${app})`);
    const prod = A(`PRODUCT('${name}','${name}','',(${A(`PRODUCT_CONTEXT('',${app},'mechanical')`)}))`);
    A(`PRODUCT_RELATED_PRODUCT_CATEGORY('part','',(${prod}))`);
    const def = A(`PRODUCT_DEFINITION('design','',${A(`PRODUCT_DEFINITION_FORMATION('','',${prod})`)},${A(`PRODUCT_DEFINITION_CONTEXT('part definition',${app},'design')`)})`);
    const mm = A('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'), rad = A('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'), sr = A('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
    const unc = A(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),${mm},'distance_accuracy_value','confusion accuracy')`);
    const ctx = A(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${mm},${rad},${sr}))REPRESENTATION_CONTEXT('',''))`);
    const rep = A(`ADVANCED_BREP_SHAPE_REPRESENTATION('${name}',(${W.ax([0, 0, 0], [0, 0, 1], [1, 0, 0])},${solids.join(',')}),${ctx})`);
    A(`SHAPE_DEFINITION_REPRESENTATION(${A(`PRODUCT_DEFINITION_SHAPE('','',${def})`)},${rep})`);
    const date = new Date().toISOString().slice(0, 19);
    return `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('nut-mate'),'2;1');\nFILE_NAME('${name}','${date}',(''),(''),'nut-mate','nut-mate','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n`
      + W.lines.map((s, i) => `#${i + 1}=${s};`).join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n';
  }

  Gen.threemf = threemf; Gen.step = step; Gen.zip = zip;
  if (typeof module !== 'undefined') module.exports = Gen;
})(typeof window !== 'undefined' ? window : globalThis);
