// Taglia un modello STL e unisce le due metà con un giunto a vite (vedi "giunto a vite" in gen.js).
// Il perno e il foro diventano parte del modello: le due metà sono solidi chiusi, buoni per qualsiasi slicer.
(function (root) {
  const Gen = typeof module !== 'undefined' && module.exports ? require('./gen.js') : root.Gen;
  const WALL = 1.2, FOOT = 2, SNAP = 1e4; // parete minima attorno al foro (mm), spessore minimo sotto il perno (mm), 1 / precisione del taglio

  // ---------- lettura ----------
  // Restituisce { pos, idx } con i vertici uguali unificati e le facce nulle scartate.
  function readSTL(buf) {
    const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    let raw;
    if (n && buf.byteLength >= 84 + 50 * n) {
      raw = new Float32Array(n * 9);
      for (let f = 0, o = 96, k = 0; f < n; f++, o += 50) for (let i = 0; i < 36; i += 4) raw[k++] = dv.getFloat32(o + i, true);
    } else {
      const s = new TextDecoder().decode(buf), out = [], re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
      for (let m; (m = re.exec(s));) out.push(+m[1], +m[2], +m[3]);
      raw = Float32Array.from(out.slice(0, out.length - out.length % 9));
    }
    if (!raw.length || raw.some(v => !Number.isFinite(v))) throw new Error('STL');
    return weld(raw);
  }
  function weld(raw) {
    const nv = raw.length / 3, size = 1 << Math.ceil(Math.log2(nv * 2)), slot = new Int32Array(size).fill(-1), b = bounds(raw);
    const q = 1 / Math.max(1e-5, Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * 1e-7);
    const pos = [], idx = new Uint32Array(nv), key = [];
    for (let v = 0; v < nv; v++) {
      const x = Math.round((raw[3 * v] - b[0]) * q), y = Math.round((raw[3 * v + 1] - b[1]) * q), z = Math.round((raw[3 * v + 2] - b[2]) * q);
      let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = (h ^ (h >>> 15)) & (size - 1);
      for (; ; h = (h + 1) & (size - 1)) {
        const i = slot[h];
        if (i < 0) { slot[h] = idx[v] = pos.length / 3; pos.push(raw[3 * v], raw[3 * v + 1], raw[3 * v + 2]); key.push(x, y, z); break; }
        if (key[3 * i] === x && key[3 * i + 1] === y && key[3 * i + 2] === z) { idx[v] = i; break; }
      }
    }
    let k = 0;
    for (let i = 0; i < nv; i += 3) {
      const a = idx[i], c = idx[i + 1], d = idx[i + 2];
      if (a !== c && c !== d && d !== a) { idx[k++] = a; idx[k++] = c; idx[k++] = d; }
    }
    return { pos: Float64Array.from(pos), idx: idx.slice(0, k) };
  }
  function bounds(P) {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const v = P[i + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }
    return b;
  }
  // spigoli rimasti senza la faccia accanto: 0 se il modello è chiuso
  function openEdges(g) {
    const I = g.idx, n = g.pos.length / 3, keys = new Float64Array(I.length);
    for (let i = 0; i < I.length; i++) {
      const a = I[i], b = I[i % 3 === 2 ? i - 2 : i + 1];
      keys[i] = a < b ? (a * n + b) * 2 : (b * n + a) * 2 + 1;
    }
    keys.sort();
    let open = 0;
    for (let i = 0; i < keys.length;) {
      const e = Math.floor(keys[i] / 2);
      let d = 0;
      for (; i < keys.length && Math.floor(keys[i] / 2) === e; i++) d += keys[i] % 2 ? -1 : 1;
      open += Math.abs(d);
    }
    return open;
  }
  function volume(g) {
    const P = g.pos, I = g.idx;
    let v = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
    }
    return v / 6;
  }
  const flip = g => { const I = g.idx; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } return g; };
  // Modello pronto da tagliare: appoggiato sul piano e centrato. open: spigoli aperti (0 = chiuso)
  function load(buf) {
    const g = readSTL(buf);
    if (!g.idx.length) throw new Error('STL');
    const b = bounds(g.pos), P = g.pos, cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2;
    for (let i = 0; i < P.length; i += 3) { P[i] -= cx; P[i + 1] -= cy; P[i + 2] -= b[2]; }
    if (volume(g) < 0) flip(g);
    g.size = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
    g.open = openEdges(g);
    return g;
  }

  // Facce divise per quota in fasce, così ogni controllo guarda solo quelle vicine
  const BANDS = 128;
  function bands(g) {
    if (g.bands) return g.bands;
    const P = g.pos, I = g.idx, h = g.size[2] / BANDS || 1, at = z => Math.max(0, Math.min(BANDS - 1, Math.floor(z / h))), start = new Uint32Array(BANDS + 1);
    const lo = i => at(Math.min(P[3 * I[i] + 2], P[3 * I[i + 1] + 2], P[3 * I[i + 2] + 2])), hi = i => at(Math.max(P[3 * I[i] + 2], P[3 * I[i + 1] + 2], P[3 * I[i + 2] + 2]));
    for (let i = 0; i < I.length; i += 3) for (let k = lo(i), e = hi(i); k <= e; k++) start[k + 1]++;
    for (let k = 0; k < BANDS; k++) start[k + 1] += start[k];
    const list = new Uint32Array(start[BANDS]), cur = start.slice();
    for (let i = 0; i < I.length; i += 3) for (let k = lo(i), e = hi(i); k <= e; k++) list[cur[k]++] = i;
    return g.bands = { list, start, at };
  }

  // ---------- taglio ----------
  // Divide la mesh al piano z = c. rim: segmenti del bordo [x0, y0, x1, y1, …], con il materiale a sinistra visto dall'alto.
  // I vertici sul piano contano come sopra: ogni faccia attraversata dà un solo segmento e i bordi restano sempre chiusi.
  function slice(g, c, want) {
    const P = g.pos, I = g.idx, nv = P.length / 3, side = v => P[3 * v + 2] >= c ? 1 : 0, rim = [], B = !want && g.size ? bands(g) : null, F = B ? B.start[B.at(c)] : 0;
    const parts = want ? [part(P, c), part(P, c)] : null, cache = new Map();
    const cross = (a, b) => { // punto dello spigolo sul piano, sempre calcolato dal basso verso l'alto
      if (side(a)) { const t = a; a = b; b = t; }
      const k = a * nv + b;
      let p = cache.get(k);
      if (!p) {
        const t = (c - P[3 * a + 2]) / (P[3 * b + 2] - P[3 * a + 2]);
        cache.set(k, p = [0, 1].map(i => Math.round((P[3 * a + i] + t * (P[3 * b + i] - P[3 * a + i])) * SNAP) / SNAP));
      }
      return p;
    };
    for (let n = F, end = B ? B.start[B.at(c) + 1] : I.length / 3; n < end; n++) {
      const i = B ? B.list[n] : 3 * n, sa = side(I[i]), sb = side(I[i + 1]), s = sa + sb + side(I[i + 2]);
      if (s === 0 || s === 3) { if (want) parts[s ? 1 : 0].tri(I[i], I[i + 1], I[i + 2]); continue; }
      const lone = s === 1 ? 1 : 0, k = sa === lone ? 0 : sb === lone ? 1 : 2;
      const a = I[i + k], b = I[i + (k + 1) % 3], d = I[i + (k + 2) % 3], p = cross(a, b), q = cross(a, d);
      if (p[0] !== q[0] || p[1] !== q[1]) { if (lone) rim.push(p[0], p[1], q[0], q[1]); else rim.push(q[0], q[1], p[0], p[1]); }
      if (!want) continue;
      parts[lone].tri(a, p, q);
      parts[1 - lone].tri(p, b, d); parts[1 - lone].tri(p, d, q);
    }
    return { rim, low: want && parts[0], up: want && parts[1] };
  }
  // Raccoglie facce: gli indici sono vertici di P, le coppie [x, y] punti alla quota z
  function part(P, z) {
    const pos = [], idx = [], old = P ? new Int32Array(P.length / 3).fill(-1) : null, flat = new Map();
    const id = v => {
      if (typeof v === 'number') {
        if (old[v] >= 0) return old[v];
        if (P[3 * v + 2] === z) return old[v] = id([Math.round(P[3 * v] * SNAP) / SNAP, Math.round(P[3 * v + 1] * SNAP) / SNAP]); // stesso punto del bordo
        pos.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]);
        return old[v] = pos.length / 3 - 1;
      }
      const k = v[0] + ',' + v[1];
      let n = flat.get(k);
      if (n === undefined) { flat.set(k, n = pos.length / 3); pos.push(v[0], v[1], z); }
      return n;
    };
    return {
      pos, idx,
      tri(a, b, c) { const i = id(a), j = id(b), k = id(c); if (i !== j && j !== k && k !== i) idx.push(i, j, k); },
      // aggiunge un'altra mesh, spostata e se serve rovesciata; i suoi vertici a quota z si saldano al bordo
      add(g, dx, dy, dz, rev) {
        const m = new Int32Array(g.pos.length / 3);
        for (let v = 0; v < m.length; v++) {
          const x = g.pos[3 * v] + dx, y = g.pos[3 * v + 1] + dy, h = g.pos[3 * v + 2] + dz;
          if (Math.abs(h - z) < 1e-9) m[v] = id([Math.round(x * SNAP) / SNAP, Math.round(y * SNAP) / SNAP]);
          else { pos.push(x, y, h); m[v] = pos.length / 3 - 1; }
        }
        for (let i = 0; i < g.idx.length; i += 3) {
          const a = m[g.idx[i]], b = m[g.idx[i + (rev ? 2 : 1)]], c = m[g.idx[i + (rev ? 1 : 2)]];
          if (a !== b && b !== c && c !== a) idx.push(a, b, c);
        }
      }
    };
  }

  // ---------- contorni ----------
  // Segmenti → anelli semplici [[x, y], …]. Se il modello ha dei buchi, chiude i tratti aperti con il pezzo più vicino.
  function chain(rim) {
    const pts = [], ids = new Map(), next = new Map();
    const id = (x, y) => { const k = x + ',' + y; let n = ids.get(k); if (n === undefined) { ids.set(k, n = pts.length); pts.push([x, y]); } return n; };
    for (let i = 0; i < rim.length; i += 4) {
      const a = id(rim[i], rim[i + 1]), b = id(rim[i + 2], rim[i + 3]), back = next.get(b), k = back ? back.indexOf(a) : -1;
      if (k >= 0) { back.splice(k, 1); if (!back.length) next.delete(b); continue; } // due bordi opposti si annullano
      if (next.has(a)) next.get(a).push(b); else next.set(a, [b]);
    }
    const loops = [], open = [];
    const take = (a, from) => { // agli incroci gira il più possibile a sinistra: gli anelli restano separati
      const o = next.get(a);
      if (!o) return -1;
      let k = 0;
      if (o.length > 1 && from >= 0) {
        const ux = pts[a][0] - pts[from][0], uy = pts[a][1] - pts[from][1];
        let best = -9;
        o.forEach((b, i) => { const vx = pts[b][0] - pts[a][0], vy = pts[b][1] - pts[a][1], t = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); if (t > best) { best = t; k = i; } });
      }
      const b = o.splice(k, 1)[0];
      if (!o.length) next.delete(a);
      return b;
    };
    // prima gli estremi aperti, che hanno più uscite che entrate
    const deg = new Map();
    for (const [a, o] of next) { deg.set(a, (deg.get(a) || 0) + o.length); for (const b of o) deg.set(b, (deg.get(b) || 0) - 1); }
    const starts = [];
    for (const [a, d] of deg) for (let i = 0; i < d; i++) starts.push(a);
    const walk = first => {
      const path = [first], at = new Map([[first, 0]]);
      for (let from = -1, a = first; ;) {
        const b = take(a, from);
        if (b < 0) return path;
        if (at.has(b)) { // un giro si è chiuso: lo stacca
          const k = at.get(b), loop = path.splice(k + 1);
          loop.forEach(x => at.delete(x));
          loops.push([b, ...loop]);
          from = path.length > 1 ? path[path.length - 2] : -1; a = b;
          if (path.length === 1 && !next.has(b)) return path;
          continue;
        }
        at.set(b, path.length); path.push(b); from = a; a = b;
      }
    };
    for (const s of starts) { const p = walk(s); if (p.length > 1) open.push(p); }
    while (next.size) walk(next.keys().next().value);
    const D = (a, b) => (pts[a][0] - pts[b][0]) ** 2 + (pts[a][1] - pts[b][1]) ** 2;
    while (open.length) {
      const p = open.pop();
      for (; ;) {
        let k = -1, d = D(p[p.length - 1], p[0]);
        open.forEach((q, i) => { const e = D(p[p.length - 1], q[0]); if (e < d) { d = e; k = i; } });
        if (k < 0) break;
        p.push(...open.splice(k, 1)[0]);
      }
      loops.push(p);
    }
    return loops.map(l => l.map(i => pts[i]).filter((v, i, L) => v !== L[(i + 1) % L.length])).filter(l => l.length > 2);
  }
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const area = l => { let s = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) s += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return s / 2; };
  // quante volte gli anelli girano attorno al punto: 0 = fuori dal materiale
  function winding(loops, x, y) {
    let w = 0;
    for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      const a = l[j], b = l[i];
      if ((a[1] <= y) !== (b[1] <= y)) { const s = (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]); if (a[1] <= y ? s > 0 : s < 0) w += a[1] <= y ? 1 : -1; }
    }
    return w;
  }
  // Isole di materiale: un contorno esterno con i suoi fori
  function islands(loops) {
    const outs = [], holes = [], stray = [];
    for (const l of loops) { const s = area(l); if (s > 0) outs.push({ l, s, holes: [] }); else if (s < 0) holes.push(l); else stray.push(l); }
    outs.sort((a, b) => a.s - b.s);
    for (const h of holes) {
      const s = -area(h), o = outs.find(o => o.s >= s && h.filter((_, i) => i % Math.ceil(h.length / 7) === 0).every(v => winding([o.l], v[0], v[1]) || o.l.includes(v)));
      if (o) o.holes.push(h); else stray.push(h);
    }
    return { outs, stray };
  }
  // Triangoli che riempiono un'isola usando tutti e soli i suoi vertici, così combaciano con le pareti. null se il contorno si incrocia.
  function fill(outer, holes) {
    let poly = outer.slice();
    const total = area(outer) + holes.reduce((s, h) => s + area(h), 0);
    if (poly.length + holes.reduce((s, h) => s + h.length, 0) > 12000) return null;
    // ogni foro si collega al contorno con un taglio doppio, partendo da quello più a destra
    const H = holes.map(h => { let k = 0; h.forEach((v, i) => { if (v[0] > h[k][0]) k = i; }); return { h, k, x: h[k][0] }; }).sort((a, b) => b.x - a.x);
    for (const { h, k } of H) {
      const M = h[k];
      let bx = Infinity, e = -1;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        if (a[1] <= M[1] && b[1] >= M[1] && a[1] !== b[1]) { const x = a[0] + (M[1] - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); if (x >= M[0] && x < bx) { bx = x; e = i; } }
      }
      if (e < 0) return null;
      const I = [bx, M[1]], a = poly[e], b = poly[(e + 1) % poly.length];
      let at = a[0] > b[0] ? e : (e + 1) % poly.length;
      if (a[1] === M[1]) at = e; else if (b[1] === M[1]) at = (e + 1) % poly.length;
      // se un vertice rientrante copre la vista, si usa quello con l'angolo più piccolo
      const V = poly[at], up = V[1] > M[1];
      if (V[1] !== M[1]) {
        let best = Math.abs(V[1] - M[1]) / Math.max(1e-12, V[0] - M[0]), bd = Infinity;
        poly.forEach((v, i) => {
          if (v[0] <= M[0] || (v[0] === V[0] && v[1] === V[1])) return;
          const t = up ? [M, I, V] : [M, V, I];
          if (cr(t[0], t[1], v) < 0 || cr(t[1], t[2], v) < 0 || cr(t[2], t[0], v) < 0) return;
          const g = Math.abs(v[1] - M[1]) / (v[0] - M[0]), d = v[0] - M[0];
          if (cr(poly[(i + poly.length - 1) % poly.length], v, poly[(i + 1) % poly.length]) > 0) return;
          if (g < best || (g === best && d < bd)) { best = g; bd = d; at = i; }
        });
      }
      // lo stesso punto può comparire più volte: serve quello che vede il foro
      const W = poly[at], n = poly.length, sees = i => {
        const p = poly[(i + n - 1) % n], q = poly[(i + 1) % n];
        return cr(p, W, q) >= 0 ? cr(W, q, M) >= 0 && cr(p, W, M) >= 0 : !(cr(W, q, M) < 0 && cr(p, W, M) < 0);
      };
      if (!sees(at)) { const o = poly.findIndex((v, i) => v[0] === W[0] && v[1] === W[1] && sees(i)); if (o >= 0) at = o; }
      poly = [...poly.slice(0, at + 1), ...h.slice(k), ...h.slice(0, k + 1), ...poly.slice(at)];
    }
    // orecchie
    const n = poly.length, prev = new Int32Array(n), next = new Int32Array(n), out = [];
    for (let i = 0; i < n; i++) { prev[i] = (i + n - 1) % n; next[i] = (i + 1) % n; }
    const bend = i => cr(poly[prev[i]], poly[i], poly[next[i]]);
    let refl = new Set();
    for (let i = 0; i < n; i++) if (bend(i) <= 0) refl.add(i);
    const same = (u, v) => u[0] === v[0] && u[1] === v[1];
    const ear = i => {
      const a = poly[prev[i]], b = poly[i], c = poly[next[i]];
      if (cr(a, b, c) <= 0) return false;
      const x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]), y0 = Math.min(a[1], b[1], c[1]), y1 = Math.max(a[1], b[1], c[1]);
      for (const j of refl) {
        const v = poly[j];
        if (j === prev[i] || j === next[i] || v[0] < x0 || v[0] > x1 || v[1] < y0 || v[1] > y1 || same(v, a) || same(v, b) || same(v, c)) continue;
        if (cr(a, b, v) >= 0 && cr(b, c, v) >= 0 && cr(c, a, v) >= 0) return false;
      }
      return true;
    };
    let left = n, i = 0, miss = 0, got = 0;
    while (left > 2) {
      if (ear(i)) {
        const a = prev[i], c = next[i];
        got += bend(i) / 2;
        out.push([poly[a], poly[i], poly[c]]);
        next[a] = c; prev[c] = a; refl.delete(i);
        for (const j of [a, c]) if (bend(j) <= 0) refl.add(j); else refl.delete(j);
        left--; miss = 0; i = next[c]; // salta un vertice: triangoli meno allungati
      } else { i = next[i]; if (++miss > left) return null; }
    }
    return Math.abs(got - total) <= 1e-6 * Math.max(1, total) ? out : null;
  }
  // Chiude la faccia del taglio. hole: anello della vite (antiorario), da lasciare aperto in ogni solido che lo contiene fino a max volte.
  // Restituisce quante volte l'ha lasciato aperto.
  function cap(P, loops, down, hole, max) {
    const { outs, stray } = islands(loops), fan = [...stray];
    let n = 0;
    const put = (a, b, c) => down ? P.tri(a, c, b) : P.tri(a, b, c);
    for (const o of outs) {
      const holes = o.holes.slice();
      if (n < max && winding([o.l, ...o.holes], hole.c[0], hole.c[1]) > 0) { holes.push(hole.l.slice().reverse()); n++; }
      const T = fill(o.l, holes);
      if (T) for (const t of T) put(...t); else fan.push(o.l, ...holes);
    }
    // contorno che si incrocia (modello difettoso): ventaglio da un punto, chiuso comunque
    if (fan.length) { const v = fan[0][0]; for (const l of fan) for (let i = 0; i < l.length; i++) put(v, l[i], l[(i + 1) % l.length]); }
    return n;
  }

  // ---------- giunto ----------
  // p: parametri del giunto più jx, jy (posizione della vite) e jz (altezza del taglio)
  const embed = p => 3 * p.P;
  // Restituisce le due metà già appoggiate sul piano: a con il perno, b con il foro
  function joint(g, p) {
    const q = { ...p, je: embed(p) }, S = slice(g, p.jz, true), loops = chain(S.rim), c = [p.jx, p.jy];
    const ring = h => { // solo la parte che spunta dal taglio, con il suo bordo
      const s = slice(h.g, h.z, true), l = chain(s.rim)[0].map(v => [Math.round((v[0] + c[0]) * SNAP) / SNAP, Math.round((v[1] + c[1]) * SNAP) / SNAP]);
      return { g: s.up, l, c, dz: p.jz - h.z };
    };
    const stud = ring({ g: Gen.bolt(Gen.jointStud(q)), z: q.je }), J = Gen.joint(q);
    // la forma del foro comincia esattamente a z = 0: la si allunga di un passo sotto il taglio
    const low = J.pos.length / 3, pos = Array.from(J.pos), idx = [], n0 = new Map();
    for (let i = 0; i < J.idx.length; i += 3) {
      const t = [J.idx[i], J.idx[i + 1], J.idx[i + 2]];
      if (!t.every(v => J.pos[3 * v + 2] === 0)) { idx.push(...t); continue; }
      for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], r = b + ',' + a; if (n0.has(r)) n0.delete(r); else n0.set(a + ',' + b, [a, b]); }
      idx.push(...t.map(v => v + low));
    }
    for (let i = 0; i < 3 * low; i += 3) pos.push(J.pos[i], J.pos[i + 1], -1);
    for (const [a, b] of n0.values()) idx.push(b + low, a + low, a, b + low, a, b);
    const hole = ring({ g: { pos, idx }, z: 0 });

    const A = S.low, B = S.up, w = Math.max(1, winding(loops, c[0], c[1]));
    if (cap(A, loops, false, stud, 1)) A.add(stud.g, c[0], c[1], stud.dz, false);
    for (let k = cap(B, loops, true, hole, w); k > 0; k--) B.add(hole.g, c[0], c[1], hole.dz, true); // solidi sovrapposti: il foro va scavato in ognuno
    for (const x of [A, B]) { const z = bounds(x.pos)[2]; for (let i = 2; i < x.pos.length; i += 3) x.pos[i] -= z; }
    const out = x => ({ pos: Float32Array.from(x.pos), idx: Uint32Array.from(x.idx) });
    return { a: out(A), b: out(B) };
  }

  // ---------- spazio attorno alla vite ----------
  // Fasce [z0, z1, raggio] di materiale che servono attorno all'asse, dal taglio in giù e in su. Il cono in cima è a gradini.
  function needs(p) {
    const G = Gen.jointGeo({ ...p, je: embed(p) }), R = G.R + G.cr, N = [[p.jz - FOOT, p.jz, p.d / 2 + 0.4], [p.jz, p.jz + G.ze, Math.max(R + WALL, G.mouth + 0.4)]];
    const top = G.H + WALL, n = 6;
    for (let i = 0; i < n; i++) { const a = G.ze + (top - G.ze) * i / n; N.push([p.jz + a, p.jz + G.ze + (top - G.ze) * (i + 1) / n, Math.max(G.tip, G.C - a) + WALL]); }
    return N;
  }
  // distanza orizzontale dall'asse (x, y) alla superficie del modello tra z0 e z1, al massimo stop
  function clear(g, x, y, z0, z1, stop) {
    const P = g.pos, I = g.idx, B = bands(g);
    let best = stop;
    for (let n = B.start[B.at(z0)], end = B.start[B.at(z1) + 1]; n < end; n++) {
      const i = B.list[n];
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, za = P[a + 2], zb = P[b + 2], zc = P[c + 2];
      if ((za < z0 && zb < z0 && zc < z0) || (za > z1 && zb > z1 && zc > z1)) continue;
      const ex = Math.max(0, Math.min(P[a], P[b], P[c]) - x, x - Math.max(P[a], P[b], P[c])), ey = Math.max(0, Math.min(P[a + 1], P[b + 1], P[c + 1]) - y, y - Math.max(P[a + 1], P[b + 1], P[c + 1]));
      if (ex * ex + ey * ey >= best * best) continue; // più lontana di una già vista
      let q = [[P[a] - x, P[a + 1] - y, za], [P[b] - x, P[b + 1] - y, zb], [P[c] - x, P[c + 1] - y, zc]];
      for (const [z, s] of [[z0, 1], [z1, -1]]) q = q.flatMap((u, k) => { // ritaglia la faccia nella fascia
        const v = q[(k + 1) % q.length], du = s * (u[2] - z), dv = s * (v[2] - z), r = du >= 0 ? [u] : [];
        if ((du >= 0) !== (dv >= 0)) { const t = du / (du - dv); r.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1]), z]); }
        return r;
      });
      let inP = 0, inN = 0;
      for (let k = 0; k < q.length; k++) {
        const u = q[k], v = q[(k + 1) % q.length], dx = v[0] - u[0], dy = v[1] - u[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(u[0] * dx + u[1] * dy) / l)) : 0;
        best = Math.min(best, Math.hypot(u[0] + t * dx, u[1] + t * dy));
        const s = u[0] * v[1] - u[1] * v[0]; if (s > 0) inP++; else if (s < 0) inN++;
      }
      if (q.length > 2 && !(inP && inN) && inP + inN > 0) best = 0; // l'asse passa dentro la faccia
      if (best === 0) return 0;
    }
    return best;
  }
  // Quanto avanza (mm) attorno alla vite nel punto scelto: negativo se non ci sta
  function room(g, p, loops) {
    if (p.jz < FOOT || p.jz >= g.size[2]) return -Infinity;
    if (!winding(loops || chain(slice(g, p.jz).rim), p.jx, p.jy)) return -Infinity;
    let r = Infinity;
    for (const [a, b, need] of needs(p)) r = Math.min(r, clear(g, p.jx, p.jy, a + 1e-6, b, Math.min(r, 100) + need) - need);
    return r;
  }
  // Prepara la ricerca del punto migliore a una certa altezza: distanza dal bordo, livello per livello, su una griglia
  function finder(g, jz) {
    const M = 25, [W, D, T] = g.size, base = chain(slice(g, jz).rim);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const l of base) for (const [x, y] of l) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const grid = [];
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const x = x0 + (x1 - x0) * (i + 0.5) / M, y = y0 + (y1 - y0) * (j + 0.5) / M; if (winding(base, x, y)) grid.push([x, y]); }
    const cache = new Map(), step = 1.5;
    const field = k => { // distanza dal bordo alla quota jz + k passi, 0 fuori
      if (cache.has(k)) return cache.get(k);
      const z = Math.min(jz + k * step + 0.01, T + 1), full = chain(z < T && z > 0 ? slice(g, z).rim : []);
      // per scegliere bastano contorni semplificati: il punto trovato si ricontrolla con quelli esatti
      const thin = Math.max(1, Math.ceil(full.reduce((s, l) => s + l.length, 0) / 400)), loops = full.map(l => l.length > 12 * thin ? l.filter((_, i) => i % thin === 0) : l);
      const f = grid.map(([x, y]) => {
        if (!winding(loops, x, y)) return 0;
        let d = Infinity;
        for (const o of loops) for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
          const ax = o[j][0] - x, ay = o[j][1] - y, dx = o[i][0] - o[j][0], dy = o[i][1] - o[j][1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0;
          d = Math.min(d, (ax + t * dx) ** 2 + (ay + t * dy) ** 2);
        }
        return Math.sqrt(d);
      });
      cache.set(k, f);
      return f;
    };
    // miglior punto per una misura: { x, y, r } con r = spazio che avanza
    return p => {
      if (!grid.length || jz < FOOT) return null;
      const N = needs({ ...p, jz }), top = N[N.length - 1][1];
      if (top > T) return null;
      const score = new Float64Array(grid.length).fill(Infinity);
      for (let k = -Math.ceil(FOOT / step); jz + k * step <= top; k++) {
        const z = jz + k * step, need = N.reduce((m, [a, b, r]) => z >= a - 1e-9 && z <= b ? Math.max(m, r) : m, 0), f = field(k);
        let top = -Infinity;
        for (let i = 0; i < grid.length; i++) { score[i] = Math.min(score[i], f[i] - need); if (score[i] > top) top = score[i]; }
        if (top + Math.max(x1 - x0, y1 - y0) / M < 0) return null; // nemmeno tra un punto e l'altro della griglia c'è posto
      }
      // poi rifinisce i punti migliori con il calcolo esatto; a parità di spazio vince quello più vicino al centro
      const order = [...grid.keys()].sort((a, b) => Math.min(score[b], 6) - Math.min(score[a], 6) || Math.hypot(...grid[a]) - Math.hypot(...grid[b])).slice(0, 4);
      let best = null;
      const R = (x, y) => { x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10; const r = room(g, { ...p, jz, jx: x, jy: y }, base); if (!best || Math.min(r, 6) > Math.min(best.r, 6) + 1e-6) { best = { x, y, r }; return true; } return false; };
      if (Math.hypot((x0 + x1) / 2, (y0 + y1) / 2) < 1e-3) R(0, 0);
      R((x0 + x1) / 2, (y0 + y1) / 2);
      for (const i of order) if (score[i] > -3) R(...grid[i]);
      if (!best || best.r < -4) return null; // troppo lontano: inutile rifinire
      for (let s = Math.max(x1 - x0, y1 - y0) / M; s >= 0.1 && best.r < 6; s /= 2) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) R(best.x + i * s, best.y + j * s);
      return best;
    };
  }

  root.Cut = { load, joint, room, finder, slice, chain, islands, fill, openEdges, volume, bounds, embed, needs, WALL, FOOT };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Cut;
})(typeof window !== 'undefined' ? window : globalThis);
