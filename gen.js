// Generatore di geometria per viti, barre, dadi, rondelle e cuscinetti (metrici ISO, UNC, UNF e trapezoidali).
// Ogni pezzo è una sequenza di "anelli" (N punti a quota z, raggio variabile con l'angolo)
// cuciti tra loro: la mesh risultante è chiusa (watertight) e pronta per la stampa.
(function (root) {
  const TAU = Math.PI * 2;
  const r1 = v => Math.round(v * 10) / 10;

  // Tabella ISO.
  // P passo grosso, fine passi fini | s, k, m: vite/dado esagonali (ISO 4014, 4032)
  // dkc, kc: testa cilindrica (ISO 4762) | key: brugola cilindrica | keyS: brugola bombata/svasata (ISO 7380, 10642)
  // w1, w2, wh: rondella (ISO 7089) foro, esterno, spessore
  const COLS = ['name', 'd', 'P', 'fine', 's', 'k', 'm', 'dkc', 'kc', 'key', 'keyS', 'w1', 'w2', 'wh'];
  const ISO = [
    ['M2', 2, 0.4, [0.25], 4, 1.4, 1.6, 3.8, 2, 1.5, 1.25, 2.2, 5, 0.3],
    ['M2.5', 2.5, 0.45, [0.35], 5, 1.7, 2, 4.5, 2.5, 2, 1.5, 2.7, 6, 0.5],
    ['M3', 3, 0.5, [0.35], 5.5, 2, 2.4, 5.5, 3, 2.5, 2, 3.2, 7, 0.5],
    ['M4', 4, 0.7, [0.5], 7, 2.8, 3.2, 7, 4, 3, 2.5, 4.3, 9, 0.8],
    ['M5', 5, 0.8, [0.5], 8, 3.5, 4.7, 8.5, 5, 4, 3, 5.3, 10, 1],
    ['M6', 6, 1, [0.75], 10, 4, 5.2, 10, 6, 5, 4, 6.4, 12, 1.6],
    ['M8', 8, 1.25, [1, 0.75], 13, 5.3, 6.8, 13, 8, 6, 5, 8.4, 16, 1.6],
    ['M10', 10, 1.5, [1.25, 1], 16, 6.4, 8.4, 16, 10, 8, 6, 10.5, 20, 2],
    ['M12', 12, 1.75, [1.5, 1.25], 18, 7.5, 10.8, 18, 12, 10, 8, 13, 24, 2.5],
    ['M14', 14, 2, [1.5], 21, 8.8, 12.8, 21, 14, 12, 10, 15, 28, 2.5],
    ['M16', 16, 2, [1.5], 24, 10, 14.8, 24, 16, 14, 10, 17, 30, 3],
    ['M20', 20, 2.5, [2, 1.5], 30, 12.5, 18, 30, 20, 17, 12, 21, 37, 3],
    ['M24', 24, 3, [2], 36, 15, 21.5, 36, 24, 19, 14, 25, 44, 4],
    ['M30', 30, 3.5, [2], 46, 18.7, 25.6, 45, 30, 22, 17, 31, 56, 4]
  ].map(row => Object.fromEntries(COLS.map((c, i) => [c, row[i]])));

  // Valori della tabella; per un diametro fuori tabella scala la riga più vicina
  function defaults(d) {
    const iso = ISO.find(x => Math.abs(x.d - d) < 1e-6);
    if (iso) return iso;
    let near = ISO[0];
    for (const x of ISO) if (Math.abs(x.d - d) < Math.abs(near.d - d)) near = x;
    const f = d / near.d, o = { name: 'M' + d, d, fine: [] };
    for (const c of COLS.slice(4)) o[c] = r1(near[c] * f);
    o.P = Math.max(0.1, Math.round(near.P * f * 20) / 20);
    o.w1 = r1(d + (near.w1 - near.d) * f);
    return o;
  }

  // Pollici (ASME B1.1): nome, diametro ", TPI UNC, TPI UNF, chiave s ", testa k ", dado m ",
  // rondella SAE foro/esterno/spessore ", brugola testa cilindrica "
  const INCH = [
    ['#4', 0.112, 40, 48, 0.25, 0.08, 0.094, 0.125, 0.312, 0.032, 0.09375],
    ['#6', 0.138, 32, 40, 0.3125, 0.09, 0.109, 0.156, 0.375, 0.049, 0.109375],
    ['#8', 0.164, 32, 36, 0.344, 0.11, 0.125, 0.188, 0.438, 0.049, 0.140625],
    ['#10', 0.19, 24, 32, 0.375, 0.12, 0.125, 0.219, 0.5, 0.049, 0.15625],
    ['1/4"', 0.25, 20, 28, 0.4375, 0.171875, 0.21875, 0.281, 0.625, 0.065, 0.1875],
    ['5/16"', 0.3125, 18, 24, 0.5, 0.21875, 0.265625, 0.344, 0.688, 0.065, 0.25],
    ['3/8"', 0.375, 16, 24, 0.5625, 0.25, 0.328125, 0.406, 0.812, 0.065, 0.3125],
    ['7/16"', 0.4375, 14, 20, 0.625, 0.296875, 0.375, 0.469, 0.922, 0.065, 0.375],
    ['1/2"', 0.5, 13, 20, 0.75, 0.34375, 0.4375, 0.531, 1.062, 0.095, 0.375],
    ['5/8"', 0.625, 11, 18, 0.9375, 0.421875, 0.546875, 0.656, 1.312, 0.095, 0.5],
    ['3/4"', 0.75, 10, 16, 1.125, 0.5, 0.640625, 0.812, 1.469, 0.134, 0.625],
    ['7/8"', 0.875, 9, 14, 1.3125, 0.578125, 0.75, 0.938, 1.75, 0.134, 0.75],
    ['1"', 1, 8, 12, 1.5, 0.671875, 0.859375, 1.062, 2, 0.134, 0.75]
  ];
  const mm = v => Math.round(v * 25.4 * 100) / 100;
  const inchRows = col => INCH.map(([name, din, unc, unf, s, k, m, w1, w2, wh, key]) => {
    const d = mm(din), b = defaults(d);
    return { ...b, name, d, P: 25.4 / (col === 'unc' ? unc : unf), tpi: col === 'unc' ? unc : unf, fine: [],
      s: mm(s), k: mm(k), m: mm(m), w1: mm(w1), w2: mm(w2), wh: mm(wh), key: mm(key), dkc: r1(1.5 * d), kc: r1(d) };
  });

  // Trapezoidale ISO 2904: diametro, passo preferito, altri passi. TR8×8 = passo 2 a 4 principi (viti delle stampanti 3D)
  const TRS = [[8, 1.5, [2]], [10, 2, [1.5, 3]], [12, 3, [2]], [14, 3, [2, 4]], [16, 4, [2]], [18, 4, [2]], [20, 4, [2]],
    [22, 5, [3, 8]], [24, 5, [3, 8]], [26, 5, [3, 8]], [28, 5, [3, 8]], [30, 6, [3, 10]], [32, 6, [3, 10]], [36, 6, [3, 10]], [40, 7, [3, 10]]];
  const trRows = () => {
    const rows = TRS.map(([d, P, fine]) => ({ ...defaults(d), name: 'TR' + d, d, P, fine, m: r1(1.5 * d), starts: 1 }));
    rows.splice(1, 0, { ...defaults(8), name: 'TR8×8', d: 8, P: 2, fine: [], m: 12, starts: 4 });
    return rows;
  };

  const SYS = {
    metric: { label: 'Metrica ISO', form: 'iso', rows: ISO },
    unc: { label: 'UNC (pollici, grosso)', form: 'iso', rows: inchRows('unc') },
    unf: { label: 'UNF (pollici, fine)', form: 'iso', rows: inchRows('unf') },
    tr: { label: 'Trapezoidale TR', form: 'tr', rows: trRows() }
  };

  // Valori di partenza per un diametro fuori elenco: la riga più vicina dello stesso sistema, in proporzione.
  // In pollici e nel trapezoidale il passo resta quello della riga vicina, che esiste davvero; si riduce solo per diametri molto più piccoli.
  function custom(sys, d) {
    if (sys === 'metric') { const r = defaults(d); return { ...r, name: ISO.includes(r) ? r.name : '', starts: 1 }; }
    const rows = SYS[sys].rows, near = rows.reduce((a, x) => Math.abs(x.d - d) < Math.abs(a.d - d) ? x : a), f = d / near.d, o = { name: '', d, fine: [], starts: 1 };
    for (const c of COLS.slice(4)) o[c] = r1(near[c] * f);
    o.w1 = r1(d + (near.w1 - near.d) * f);
    o.P = f < 0.8 ? Math.max(0.1, Math.round(near.P * f * 20) / 20) : near.P;
    return o;
  }

  // Profilo del filetto. ISO/UNC/UNF: 60°, cresta P/8, fondo P/4, profondità 0,5413 P.
  // Trapezoidale: 30°, cresta e fondo 0,366 P, profondità 0,5 P.
  // I punti d'angolo cadono su multipli del campionamento, così il filetto resta netto.
  // Gioco uniforme attorno al filetto: 2/3 di g tra vite e dado, misurati ad angolo retto su creste, fondi e fianchi.
  // Allargare solo il raggio lascerebbe sui fianchi metà del gioco (un quarto nel trapezoidale), proprio dove gli strati formano la scaletta.
  // cr: gioco radiale di ciascun pezzo · dc: quanto si assottiglia la cresta della vite e si allarga la gola del dado, in passi
  function threadGap(p) {
    const tr = p.form === 'tr', cr = (p.g || 0) / 3, a = (tr ? 15 : 30) * Math.PI / 180;
    return { cr, dc: Math.min(2 * cr * (1 - Math.sin(a)) / Math.cos(a) / p.P, tr ? 0.2 : 0.1) };
  }
  function thread(form, P, N, starts, dc = 0) {
    const st = Math.max(1, Math.round(starts || 1)), q = N / st, rq = v => Math.max(1, Math.round(v * q)) / q;
    const c = rq((form === 'tr' ? 0.366 : 0.125) + dc), f = rq(form === 'tr' ? 0.134 : 0.3125), r0 = 1 - c - 2 * f;
    const fn = u => {
      u -= Math.floor(u);
      if (u < c) return 0;
      if (u < c + f) return (u - c) / f;
      if (u < c + f + r0) return 1;
      return 1 - (u - c - f - r0) / f;
    };
    return { f: fn, h: (form === 'tr' ? 0.5 : 0.5413) * P, lead: P * st, st, fl: f };
  }
  // Raggio dell'estremità smussata (punta della vite, faccia del grano)
  function coreTip(p) {
    const R = p.d / 2, h = (p.form === 'tr' ? 0.5 : 0.5413) * p.P;
    return Math.max(R - h - 0.05 * p.P, R * 0.2);
  }

  // Misure della testa per tipo di testa e impronta (dk diametro, k altezza, ds misura impronta, dt profondità).
  // row: riga della tabella (o diametro in mm), form: profilo del filetto
  const SETKEY = { 2: 0.9, 2.5: 1.3, 3: 1.5, 4: 2, 5: 2.5, 6: 3, 8: 4, 10: 5, 12: 6, 16: 8, 20: 10, 24: 12, 30: 16 };
  function headDefaults(row, head, drive, g = 0, form = 'iso') {
    const t = typeof row === 'object' ? row : defaults(row), d = t.d;
    if (head === 'hex') return { s: t.s, k: t.k };
    if (head === 'rod') return { k: 0 };
    let dk, k, key, dt;
    if (head === 'set') { dk = 2 * coreTip({ d, P: t.P, form }); k = 0; key = pick(SETKEY, d); dt = r1((drive === 'slot' ? 0.3 : 0.45) * d); } // taglio: profondità ISO 4766
    if (head === 'cyl') { dk = t.dkc; k = t.kc; key = t.key; dt = r1(0.5 * d); }
    if (head === 'button') { dk = r1(1.75 * d); k = r1(0.55 * d); key = t.keyS; dt = r1(0.33 * d); }
    if (head === 'csk') { dk = r1(2.24 * d); k = r1((dk - d) / 2); key = t.keyS; dt = r1(0.36 * d); }
    if (drive === 'none') return { dk, k, ds: 0, ds2: 0, dt: 0, tool: '' };
    // l'impronta si allarga di g/2 (nel grano anche il filetto si stringe di g/2)
    const rb = driveR(head, dk, k, dt) - (head === 'set' ? g : g / 2), list = TOOLS[drive];
    // misura indicata dalle norme; se non entra, la più grande che entra
    let i;
    if (drive === 'hex') { i = 0; list.forEach((x, j) => { if (Math.abs(x.ds - key) < Math.abs(list[i].ds - key)) i = j; }); }
    else if (head === 'set' && drive !== 'slot') i = list.length - 1;
    else i = Math.max(0, list.findIndex(x => x.id === pick(PREF[drive === 'torx' && head === 'cyl' ? 'torxCyl' : head === 'set' ? 'slotSet' : drive], d)));
    const fit = x => driveShape(drive, x.ds, drive === 'slot' ? slotLen(rb, x.ds) : x.ds2, rb).rmax <= rb - 0.3;
    while (i > 0 && !fit(list[i])) i--;
    const best = list[i];
    let ds = best.ds, ds2 = drive === 'slot' ? slotLen(rb, ds) : best.ds2, tool = best.id;
    if (!fit(best)) { // testa troppo piccola anche per l'utensile più piccolo: riduce in scala
      const f = Math.max(0, rb - 0.35) / driveShape(drive, ds, ds2, rb).rmax;
      ds = Math.floor(ds * f * 100) / 100; ds2 = drive === 'slot' ? slotLen(rb, ds) : Math.floor(ds2 * f * 100) / 100; tool = 'custom';
    }
    return { dk, k, ds, ds2, dt, tool };
  }

  // Utensile indicato dalle norme per ogni diametro (ISO 14579/14583/14581 Torx, ISO 7045/7046 croce, ISO 1207/2009 taglio).
  // Robertson: il numero usato sulle viti in pollici di diametro vicino (n. 4 → #0, n. 6 → #1, n. 8 e 10 → #2, 1/4" → #3, 5/16" → #4)
  const PREF = {
    torxCyl: { 2: 'T6', 2.5: 'T8', 3: 'T10', 4: 'T20', 5: 'T25', 6: 'T30', 8: 'T45', 10: 'T50', 12: 'T55' },
    torx: { 2: 'T6', 2.5: 'T8', 3: 'T10', 4: 'T20', 5: 'T25', 6: 'T30', 8: 'T40', 10: 'T50', 12: 'T55' },
    cross: { 2: 'PH0', 2.5: 'PH1', 3: 'PH1', 4: 'PH2', 5: 'PH2', 6: 'PH3', 8: 'PH4', 10: 'PH4' },
    square: { 2: '00', 2.5: '0', 3: '0', 3.2: '1', 3.5: '1', 4: '2', 5: '2', 5.5: '3', 6: '3', 8: '4' },
    slot: { 2: '0.5', 2.5: '0.6', 3: '0.8', 4: '1.2', 5: '1.2', 6: '1.6', 8: '2', 10: '2.5', 12: '3' },
    slotSet: { 2: '0.4', 3: '0.4', 4: '0.6', 5: '0.8', 6: '1', 8: '1.2', 10: '1.6', 12: '2', 16: '2.5', 20: '3' } // grano con taglio, ISO 4766
  };
  function pick(map, d) {
    let best = null;
    for (const k of Object.keys(map)) if (best === null || Math.abs(k - d) < Math.abs(best - d)) best = k;
    return map[best];
  }

  // Misure standard degli utensili.
  // brugola: chiave (ISO 2936) · Torx: A esterno, B interno (ISO 10664)
  // croce Phillips (semplificata): apertura, larghezza braccio · taglio: spessore lama
  // Robertson: lato del quadrato, il massimo della tolleranza (0,050 · 0,071 · 0,091 · 0,1126 · 0,133 · 0,191 pollici); fianchi dritti, senza la leggera conicità
  const TOOLS = {
    hex: [0.7, 0.9, 1.3, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 14, 17, 19, 22, 24, 27].map(v => ({ id: String(v), ds: v, ds2: 0 }))
      .concat([['1/16"', 1.5875], ['5/64"', 1.984], ['3/32"', 2.381], ['7/64"', 2.778], ['1/8"', 3.175], ['9/64"', 3.572],
        ['5/32"', 3.969], ['3/16"', 4.763], ['7/32"', 5.556], ['1/4"', 6.35], ['5/16"', 7.938], ['3/8"', 9.525],
        ['1/2"', 12.7], ['5/8"', 15.875], ['3/4"', 19.05]].map(([id, ds]) => ({ id, ds, ds2: 0 })))
      .sort((a, b) => a.ds - b.ds),
    torx: [['T5', 1.42, 1.02], ['T6', 1.75, 1.27], ['T8', 2.4, 1.75], ['T10', 2.8, 2.05], ['T15', 3.35, 2.4],
      ['T20', 3.95, 2.85], ['T25', 4.5, 3.25], ['T27', 5.1, 3.65], ['T30', 5.6, 4.05], ['T40', 6.75, 4.85],
      ['T45', 7.93, 5.64], ['T50', 8.95, 6.45], ['T55', 11.35, 8.05]].map(([id, ds, ds2]) => ({ id, ds, ds2 })),
    cross: [['PH0', 1.9, 0.6], ['PH1', 3.1, 0.9], ['PH2', 4.7, 1.3], ['PH3', 6.8, 1.8], ['PH4', 9, 2.4]]
      .map(([id, ds, ds2]) => ({ id, ds, ds2 })),
    square: [['00', 1.27], ['0', 1.8], ['1', 2.31], ['2', 2.86], ['3', 3.38], ['4', 4.85]].map(([id, ds]) => ({ id, ds, ds2: 0 })),
    slot: [0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.6, 2, 2.5, 3].map(v => ({ id: String(v), ds: v, ds2: 0 }))
  };

  // Lunghezza del taglio che arriva vicino al bordo della testa
  function slotLen(rb, w) {
    return Math.floor(2 * Math.sqrt(Math.max((rb - 0.3) ** 2 - (w / 2) ** 2, w * w / 4)) * 10) / 10;
  }

  // Raggio di un esagono (apotema a) all'angolo t, con uno spigolo a t = 0
  function hexR(a, t) {
    const s = Math.PI / 3;
    const x = ((t % s) + s) % s - s / 2;
    return a / Math.cos(x);
  }

  const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

  function grid(z0, z1, dz) {
    const out = [z0];
    for (let i = Math.floor(z0 / dz) + 1; i * dz < z1 - 1e-9; i++) if (i * dz > z0 + 1e-9) out.push(i * dz);
    out.push(z1);
    return out;
  }

  // Cuce gli anelli. loop=true chiude l'ultimo anello sul primo (pezzo forato);
  // altrimenti chiude le estremità con un ventaglio verso l'asse.
  function build(rings, N, loop) {
    const M = rings.length;
    const pos = new Float32Array((M * N + (loop ? 0 : 2)) * 3);
    let p = 0;
    for (const g of rings) for (let j = 0; j < N; j++) {
      const t = g.t ? g.t[j] : TAU * j / N;
      pos[p++] = g.r[j] * Math.cos(t); pos[p++] = g.r[j] * Math.sin(t); pos[p++] = g.z;
    }
    const idx = [], last = loop ? M : M - 1, [s, e] = threadZone(rings);
    for (let i = 0; i < last; i++) {
      if (i >= s && i < e) continue;
      const a0 = i * N, b0 = ((i + 1) % M) * N;
      for (let j = 0; j < N; j++) {
        const j1 = (j + 1) % N, a = a0 + j, b = a0 + j1, c = b0 + j1, d = b0 + j;
        idx.push(a, b, c, a, c, d);
      }
    }
    if (e > s) {
      const cols = Array.from({ length: N }, (_, j) => corners(rings, s, e, i => rings[i].r[j]));
      for (let j = 0; j < N; j++) zip(rings, cols[j], cols[(j + 1) % N], j, (j + 1) % N, N, (a, b, c) => idx.push(a, b, c));
    }
    if (!loop) {
      const c0 = M * N, c1 = c0 + 1, o = (M - 1) * N;
      pos[p++] = 0; pos[p++] = 0; pos[p++] = rings[0].z;
      pos[p++] = 0; pos[p++] = 0; pos[p++] = rings[M - 1].z;
      for (let j = 0; j < N; j++) {
        const j1 = (j + 1) % N;
        idx.push(c0, j1, j);
        idx.push(o + j, o + j1, c1);
      }
    }
    return compact(pos, idx);
  }

  // ---------- filetto: solo i punti che servono ----------
  // Gli anelli del filetto (quelli con dz) sono fittissimi: a ogni anello l'elica avanza di un campione. Tra uno spigolo e l'altro
  // però i punti di una colonna sono allineati: si tengono solo gli spigoli e la superficie non cambia, ma i triangoli sono 10-20 volte meno.
  function threadZone(rings) {
    const s = rings.findIndex(g => g.dz);
    if (s < 0) return [0, 0];
    let e = s;
    while (e + 1 < rings.length && rings[e + 1].dz) e++;
    return [s, e];
  }
  // anelli da tenere in una colonna, tra s ed e: gli estremi e i punti in cui il raggio r(i) cambia pendenza
  function corners(rings, s, e, r) {
    const out = [s];
    for (let i = s + 1; i < e; i++) {
      const z0 = rings[i - 1].z, z1 = rings[i].z, z2 = rings[i + 1].z, r0 = r(i - 1);
      if (Math.abs(r0 + (r(i + 1) - r0) * (z1 - z0) / (z2 - z0) - r(i)) > 1e-8) out.push(i);
    }
    out.push(e);
    return out;
  }
  // Cuce due colonne vicine (a, b: elenchi di anelli). Unisce i punti sulla stessa elica, che da una colonna all'altra sale di dz: così il filetto resta netto.
  function zip(rings, a, b, ja, jb, W, tri) {
    const dz = rings[a[0]].dz, up = rings[a[a.length - 1]].z > rings[a[0]].z ? 1 : -1, key = (l, i, k) => i < l.length ? up * (rings[l[i]].z / dz - k) : Infinity;
    for (let i = 0, j = 0; i + 1 < a.length || j + 1 < b.length;) {
      const A = a[i] * W + ja, B = b[j] * W + jb;
      if (key(b, j + 1, 1) <= key(a, i + 1, 0) + 1e-6) tri(A, B, b[++j] * W + jb); else tri(A, B, a[++i] * W + ja);
    }
  }
  // toglie i vertici che nessun triangolo usa
  function compact(pos, idx) {
    const map = new Int32Array(pos.length / 3).fill(-1), I = new Uint32Array(idx.length);
    let n = 0;
    for (let k = 0; k < idx.length; k++) { const v = idx[k]; if (map[v] < 0) map[v] = n++; I[k] = map[v]; }
    const P = new Float32Array(3 * n);
    map.forEach((m, v) => { if (m >= 0) for (let k = 0; k < 3; k++) P[3 * m + k] = pos[3 * v + k]; });
    return { pos: P, idx: I };
  }

  function ringOf(N, z, f, th) {
    const r = new Float64Array(N);
    for (let j = 0; j < N; j++) r[j] = f(th ? th[j] : TAU * j / N);
    return th ? { z, r, t: th } : { z, r };
  }

  // Angoli per un anello di smusso dell'esagono: i vertici cadono sul bordo curvo (±phi).
  function chamferTheta(N, a, rc) {
    if (rc <= a || rc >= a / Math.cos(Math.PI / 6)) return null;
    const deg = Math.PI / 180, sec = Math.PI / 3, q = N / 6, c = Math.floor(q * 3 / 8);
    const phi = Math.min(Math.max(Math.acos(a / rc), deg), 29 * deg);
    const th = new Float64Array(N);
    for (let i = 0; i < 6; i++) for (let k = 0; k < q; k++) {
      let x;
      if (k <= c) x = -sec / 2 + (sec / 2 - phi) * k / c;
      else if (k <= q - c) x = -phi + 2 * phi * (k - c) / (q - 2 * c);
      else x = phi + (sec / 2 - phi) * (k - q + c) / c;
      th[i * q + k] = i * sec + sec / 2 + x;
    }
    return th;
  }

  // Angoli uniformi con il campione più vicino spostato su ogni spigolo dell'impronta
  function snapTheta(N, corners) {
    const step = TAU / N, th = Float64Array.from({ length: N }, (_, j) => j * step), used = new Set();
    for (let c of corners) {
      c = ((c % TAU) + TAU) % TAU;
      let j = Math.round(c / step) % N;
      if (used.has(j)) continue;
      used.add(j);
      th[j] = j === 0 && c > Math.PI ? c - TAU : c;
    }
    return th;
  }

  const COT30 = Math.sqrt(3);

  // Calotta della testa bombata: un arco che parte a 45° dal piano, così il bordo non resta sospeso sul primo strato.
  // Punto dell'arco per f da f0 a 90°: r = R0 - A (1 - sin f), z = C (cos f0 - cos f)
  function dome(dk, k) {
    const R0 = dk / 2, kd = 0.85 * k, f0 = Math.PI / 4, C = kd / Math.cos(f0), A = Math.min(C, 0.4 * R0 / (1 - Math.sin(f0)));
    return { R0, kd, f0, A, C, rb: R0 - A * (1 - Math.sin(f0)), at: f => [C * (Math.cos(f0) - Math.cos(f)), R0 - A * (1 - Math.sin(f))] };
  }
  // Smusso contro il piede d'elefante sul bordo della svasata, che altrimenti non resta a filo (solo FDM)
  const cskEdge = p => p.nozzle > 0 ? Math.min(0.3, 0.05 * p.k) : 0;
  // Invito all'ingresso dell'impronta: il primo strato schiacciato la stringerebbe (solo FDM, se attorno resta parete)
  function leadIn(p) {
    if (!(p.nozzle > 0) || p.drive === 'none' || p.head === 'hex' || p.head === 'rod') return 0;
    const set = p.head === 'set', rb = set ? coreTip(p) - threadGap(p).cr : bottomR(p.head, p.dk, p.k) - (p.head === 'csk' ? cskEdge(p) : 0);
    const sh = driveShape(p.drive, p.ds, p.ds2, set ? rb : driveR(p.head, p.dk, p.k, p.dt));
    return Math.max(0, Math.min(0.25, rb - sh.rmax - (p.g || 0) / 2 - 0.5, p.dt / 2));
  }
  // Fondo dell'impronta a cono, come la punta di un trapano: la vite si stampa con l'impronta verso il piano e un fondo piatto
  // sarebbe sospeso nel vuoto, con i fili che cadono nel foro. A 45° ogni strato poggia sul precedente (solo FDM).
  // h: altezza oltre dt · s: scala dell'impronta in cima, dove resta un piccolo tetto largo due ugelli. p.flat: fondo piatto (metà sdraiate)
  function driveRoof(p) {
    const none = { h: 0, s: 1 }, set = p.head === 'set', c = (p.g || 0) / 2;
    if (p.flat || !(p.nozzle > 0) || !p.drive || p.drive === 'none' || p.head === 'hex' || p.head === 'rod') return none;
    const w = p.drive === 'hex' || p.drive === 'square' || p.drive === 'slot' ? p.ds : p.drive === 'torx' ? (p.ds2 > 0 ? p.ds2 : 0.72 * p.ds) : p.ds2 > 0 ? p.ds2 : 0.2 * p.ds;
    const half = w / 2 + c, top = set || p.head === 'csk' ? p.L : p.k + p.L; // half: distanza dall'asse dei lati più vicini
    let h = Math.min(half - p.nozzle, top - 1 - p.dt);
    if (!set) { // sotto la testa il cono non deve svuotare il gambo
      const core = p.d / 2 - (p.form === 'tr' ? 0.5 : 0.5413) * p.P - threadGap(p).cr, r = driveShape(p.drive, p.ds, p.ds2, driveR(p.head, p.dk, p.k, p.dt)).rmax + c;
      if (r * (1 - (p.k - p.dt) / half) > 0.6 * core) h = Math.min(h, p.k - p.dt - 0.4);
    }
    return h > 0.1 ? { h, s: 1 - h / half } : none;
  }
  // Raccordo a 45° sotto la testa, nel punto in cui le viti stampate si spezzano. Resta dentro il foro della rondella.
  const filletOf = (p, plain) => { const f = Math.min(0.025 * p.d, 0.6) + (p.g || 0) / 2; return plain > f + 0.05 ? f : 0; };

  // Raggio della faccia esterna della testa (quella appoggiata sul piano, z = 0)
  function bottomR(head, dk, k) {
    const R0 = dk / 2;
    if (head === 'cyl') return R0 - Math.min(0.08 * R0, 0.15 * k);
    if (head === 'button') return dome(dk, k).rb;
    return R0;
  }

  // Raggio massimo disponibile per l'impronta (nella svasata il cono restringe la testa in profondità)
  function driveR(head, dk, k, dt) {
    return head === 'csk' ? dk / 2 - dt : bottomR(head, dk, k);
  }

  // Profilo esterno [z, r] delle teste rotonde, da z = 0 (faccia esterna) a z = k (sottotesta)
  function headProfile(head, dk, k, R, ce = 0) {
    const R0 = dk / 2;
    if (head === 'cyl') { const c = R0 - bottomR(head, dk, k); return [[0, R0 - c], [c, R0], [k, R0]]; }
    if (head === 'button') {
      const D = dome(dk, k);
      return lin(D.f0, Math.PI / 2, 12).map(D.at).concat([[k, R0]]);
    }
    const e = 0.08 * k; // svasata: piccolo bordo cilindrico poi cono fino al gambo
    return [[0, R0 - ce]].concat(ce ? [[ce, R0]] : [], [[e, R0], [k, R]]);
  }

  // Impronta: funzione raggio(θ) a forma di stella e spigoli da rispettare
  function driveShape(drive, ds, ds2, rb) {
    if (drive === 'hex') return { f: t => hexR(ds / 2, t), corners: lin(0, TAU, 6).slice(0, 6), rmax: ds / Math.sqrt(3) };
    if (drive === 'torx') {
      const ro = ds / 2, ri = ds2 > 0 ? ds2 / 2 : 0.72 * ro;
      return { f: t => { const c = Math.cos(6 * t); return ri + (ro - ri) * (1 + Math.sign(c) * Math.sqrt(Math.abs(c))) / 2; }, corners: [], rmax: ro };
    }
    const rect = (hw, hl) => t => Math.min(hw / Math.abs(Math.sin(t) || 1e-12), hl / Math.abs(Math.cos(t) || 1e-12));
    if (drive === 'square') return { f: rect(ds / 2, ds / 2), corners: [1, 3, 5, 7].map(i => i * Math.PI / 4), rmax: ds / Math.SQRT2 };
    if (drive === 'slot') {
      const hw = ds / 2, hl = (ds2 > 0 ? ds2 : slotLen(rb, ds)) / 2, a = Math.atan2(hw, hl);
      return { f: rect(hw, hl), corners: [a, -a, Math.PI - a, Math.PI + a], rmax: Math.hypot(hw, hl) };
    }
    // croce: due bracci rettangolari, apertura ds, larghezza ds2
    const hl = ds / 2, hw = (ds2 > 0 ? ds2 : 0.2 * ds) / 2, a = Math.atan2(hw, hl), f1 = rect(hw, hl);
    const corners = [];
    for (let i = 0; i < 4; i++) corners.push(i * Math.PI / 2 - a, i * Math.PI / 2 + a, i * Math.PI / 2 + Math.PI / 4);
    return { f: t => Math.max(f1(t), f1(t + Math.PI / 2)), corners, rmax: Math.hypot(hw, hl) };
  }

  // Controlli sulla testa: restituisce un elenco di problemi (vuoto se va tutto bene)
  function checkHead(p) {
    const errs = [];
    const R = p.d / 2;
    if (p.head === 'hex' || p.head === 'rod') return errs;
    if (p.head === 'set') {
      if (p.drive === 'none') return errs;
      const c = (p.g || 0) / 2, rb = coreTip(p) - threadGap(p).cr, sh = driveShape(p.drive, p.ds, p.ds2, rb);
      if (rb - c < 0.4) { errs.push('Il grano è troppo piccolo per avere un\'impronta con questo gioco: scegli una misura più grande, un ugello più fine o nessuna impronta.'); return errs; }
      if (!(p.ds > 0)) errs.push('Misura impronta non valida.');
      if (!(p.dt > 0)) errs.push('Profondità impronta non valida.');
      else if (p.dt > p.L - 1) errs.push('L\'impronta è più profonda del grano.');
      if (sh.rmax + c > rb - 0.25) errs.push('L\'impronta è troppo grande per il grano.');
      return errs;
    }
    if (!(p.dk > p.d * 1.05)) errs.push('Il diametro della testa deve superare quello della vite.');
    if (p.head === 'csk' && !(p.L > p.k + 2 * p.P)) errs.push('La lunghezza totale deve superare l\'altezza della testa svasata.');
    if (p.drive !== 'none') {
      const rb = driveR(p.head, p.dk, p.k, p.dt), sh = driveShape(p.drive, p.ds, p.ds2, rb);
      if (!(p.ds > 0)) errs.push('Misura impronta non valida.');
      if (p.drive === 'torx' && !(p.ds2 > 0 && p.ds2 < p.ds)) errs.push('Nel Torx il diametro interno B deve essere minore di A.');
      if (p.drive === 'cross' && !(p.ds2 > 0 && p.ds2 < p.ds * 0.6)) errs.push('La larghezza del braccio deve essere minore di 0,6 × apertura.');
      if (p.drive === 'slot' && !(p.ds2 > p.ds)) errs.push('Il taglio deve essere più lungo che largo.');
      if (!(p.dt > 0)) errs.push('Profondità impronta non valida.');
      else if (p.dt > p.k - 0.4) errs.push('L\'impronta è più profonda della testa.');
      else if (!(rb > 0.5) || sh.rmax + (p.g || 0) / 2 > rb - 0.25) errs.push(p.head === 'csk' ? 'L\'impronta è troppo grande o troppo profonda per la testa svasata.' : 'L\'impronta è troppo grande per la testa.');
    }
    return errs;
  }

  // Vite. Testa appoggiata sul piano (z = 0), gambo verso l'alto.
  // p: d, P, L, b, N, head (hex|cyl|button|csk), drive (none|hex|torx|square|cross|slot)
  //    esagonale: s, k · rotonde: dk, k, ds, dt. Per la svasata L è la lunghezza totale.
  function bolt(p) {
    const g = build(boltRings(p).rings, p.N, false);
    return p.lh ? mirror(g) : g;
  }
  // Anelli della vite dal basso all'alto; i primi np formano l'impronta, dal fondo verso l'esterno.
  function boltRings(p) {
    const { d, P, N } = p, head = p.head || 'hex', drive = head === 'hex' || head === 'rod' ? 'none' : (p.drive || 'none');
    const { cr, dc } = threadGap(p), th = thread(p.form, P, N, p.starts, -dc), h = th.h, R = d / 2, rings = [], ef = leadIn({ ...p, head, drive }), roof = driveRoof({ ...p, head, drive });
    const headless = head === 'rod' || head === 'set', k = headless ? 0 : p.k, c = (p.g || 0) / 2;
    const rTip = coreTip({ d, P, form: p.form });
    let L = p.L;
    if (headless) {
      if (drive !== 'none') { // grano: impronta sulla faccia appoggiata al piano
        const sh = driveShape(drive, p.ds, p.ds2, rTip - cr), tt = snapTheta(N, sh.corners), f = t => sh.f(t) + c;
        if (roof.h) rings.push(ringOf(N, p.dt + roof.h, t => f(t) * roof.s, tt));
        rings.push(ringOf(N, p.dt, f, tt), ringOf(N, ef, f, tt));
        if (ef) rings.push(ringOf(N, 0, t => f(t) + ef, tt));
      }
    } else if (head === 'hex') {
      const a = p.s / 2;
      // smusso della faccia sul piano: 45° per la stampa FDM, 30° secondo la norma negli altri casi
      const sl = p.nozzle > 0 ? 1 : COT30, rc0 = 0.92 * a, zc = Math.min(k * 0.45, (a / Math.cos(Math.PI / 6) - rc0) / sl);
      for (const z of lin(0, zc, 10)) rings.push(ringOf(N, z, t => Math.min(hexR(a, t), rc0 + z * sl), chamferTheta(N, a, rc0 + z * sl)));
      rings.push(ringOf(N, k, t => hexR(a, t)));
    } else {
      if (drive !== 'none') {
        const sh = driveShape(drive, p.ds, p.ds2, driveR(head, p.dk, k, p.dt)), tt = snapTheta(N, sh.corners);
        const f = t => sh.f(t) + c; // impronta allargata del gioco
        if (roof.h) rings.push(ringOf(N, p.dt + roof.h, t => f(t) * roof.s, tt));
        rings.push(ringOf(N, p.dt, f, tt), ringOf(N, ef, f, tt));
        if (ef) rings.push(ringOf(N, 0, t => f(t) + ef, tt));
      }
      for (const [z, r] of headProfile(head, p.dk, k, R, head === 'csk' ? cskEdge(p) : 0)) rings.push(ringOf(N, z, () => r));
      if (head === 'csk') L -= k;
    }
    const b = headless ? L : Math.min(p.b, L);
    const zt = L - b, dz = th.lead / N, fr = headless || head === 'csk' ? 0 : filletOf(p, zt);
    const shaft = (zs, t) => {
      let r = R;
      if (zs > zt) r = R - h * th.f(zs / P - th.st * t / TAU) * (headless ? 1 : Math.min(1, (zs - zt) / P));
      r = Math.min(r, rTip + (L - zs));
      if (headless) r = Math.min(r, rTip + zs); // smusso anche sull'estremità appoggiata
      if (zs < fr) r += fr - zs; // raccordo sotto la testa
      return r - cr;
    };
    let zl = zt > 1e-9 ? (fr ? [0, fr] : [0]).concat(grid(zt, L, dz)) : grid(0, L, dz);
    if (head === 'csk' && cr === 0) zl = zl.slice(1); // il cono finisce già sul diametro del gambo
    for (const zs of zl) rings.push({ ...ringOf(N, k + zs, t => shaft(zs, t)), dz: zs < zt - 1e-9 ? 0 : dz });
    return { rings, np: drive === 'none' ? 0 : 2 + (ef ? 1 : 0) + (roof.h ? 1 : 0) };
  }

  // ---------- vite in due metà ----------
  // Tagliata lungo l'asse e stampata sdraiata: gli strati corrono lungo la vite, che non si spezza più tra uno e l'altro.
  // Fori per gli spinotti che allineano le metà: spezzoni di filamento da 1,75 mm. null se nel nocciolo non c'è posto.
  function splitPins(p) {
    const headless = p.head === 'rod' || p.head === 'set', dt = p.drive && p.drive !== 'none' && p.head !== 'hex' && p.head !== 'rod' ? p.dt : 0;
    const H = headless || p.head === 'csk' ? p.L : p.k + p.L, core = p.d / 2 - (p.form === 'tr' ? 0.5 : 0.5413) * p.P - threadGap(p).cr;
    const r = 1, mouth = r + (p.nozzle > 0 ? 0.3 : 0.1), depth = Math.min(3, core - 0.8); // sul fondo restano 0,8 mm
    const a = dt + mouth + 1.2, b = H - mouth - 1.2 - 0.6 * p.P;
    if (depth < 1.5 || core - mouth < 0.8 || b < a) return null;
    const n = b - a < 2 * mouth + 2 ? 1 : Math.max(2, Math.ceil((b - a) / 30) + 1);
    return { r, mouth, depth, z: n === 1 ? [(a + b) / 2] : lin(a, b, n - 1), len: Math.floor((2 * depth - 0.4) * 2) / 2 };
  }
  // Triangoli di un poligono monotono in quota: out ed inn sono i due bordi [raggio, quota, indice] dal basso all'alto.
  // A parità di quota viene prima il punto più lontano dall'asse.
  function monotone(out, inn, tri) {
    const V = [];
    for (let i = 0, j = 0; i < out.length || j < inn.length;) {
      const a = out[i], b = inn[j], first = !b || (a && (a[1] < b[1] || (a[1] === b[1] && a[0] >= b[0])));
      V.push(first ? { q: a, o: true } : { q: b, o: false });
      if (first) i++; else j++;
    }
    const put = (a, b, c, o) => o ? tri(a.q[2], b.q[2], c.q[2]) : tri(b.q[2], a.q[2], c.q[2]);
    let st = [V[0], V[1]];
    for (let i = 2; i < V.length; i++) {
      const v = V[i], top = st[st.length - 1];
      if (v.o !== top.o || i === V.length - 1) {
        for (let k = 0; k + 1 < st.length; k++) put(st[k], st[k + 1], v, top.o);
        st = [top, v];
      } else {
        let last = st.pop();
        while (st.length) {
          const a = st[st.length - 1].q, b = last.q, c = v.q, x = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if ((v.o ? x : -x) < 1e-9) break;
          put(st[st.length - 1], last, v, v.o);
          last = st.pop();
        }
        st.push(last, v);
      }
    }
  }
  // Cerniera della vite pieghevole: le metà stanno testa contro testa e le unisce solo il primo strato (spessore t, lunghezza gap).
  // Spazi provati in stampa (M8, ugello 0,4): 0,6 mm con la striscia larga quanto la testa, 0,8 mm con le due strisce ai lati dell'impronta.
  // Con la striscia larga, 0,8 e 1,2 mm non si chiudono abbastanza da avvitare il dado. Gli altri ugelli sono in proporzione.
  const foldSize = (p, sides) => ({ t: Math.max(0.2, (p.nozzle || 0) / 2), gap: p.foldGap || Math.max(0.6, (sides ? 20 : 15) * (p.nozzle || 0.4) / 10) });
  // Le due metà già sdraiate sul piano di taglio (z = 0), con l'asse della vite lungo Y. w: larghezza massima.
  // p.fold: un pezzo solo da piegare, invece di due da incollare. Se attorno all'impronta non c'è posto per la cerniera restano due metà da incollare (hinge null).
  function splitBolt(p) {
    const { rings, np } = boltRings({ ...p, flat: true }), N = p.N, M = rings.length, n = N / 2, H = rings[M - 1].z, pins = p.fold ? null : splitPins(p);
    const { t: ht, gap } = foldSize(p, np > 0);
    const at = (g, j) => g.t ? g.t[j % N] : TAU * (j % N) / N, exact = j => rings.every(g => Math.abs(at(g, j) - TAU * j / N) < 1e-9);
    // il taglio passa dove ogni anello ha un punto: a 0°, oppure a 45° o 90° se lì ci sono gli spigoli dell'impronta
    let j0 = [0, N / 8, N / 4].find(j => exact(j) && exact(j + n));
    if (j0 === undefined) throw new Error('taglio non allineato');
    // Bordo del taglio rientrato: è il primo strato, e schiacciandosi sporgerebbe dal filetto (solo FDM)
    const e = p.nozzle > 0 ? Math.min(0.2, 0.04 * p.d) : 0;
    const inset = (h, k, from = j0) => {
      const j = from + h * n + k; // campione sul taglio
      if (!np) return () => e;
      const wall = Math.min(...rings.slice(np).filter(g => g.z <= p.dt + 1e-9).map(g => g.r[j % N])) - Math.max(...rings.slice(0, np).map(g => g.r[j % N]));
      const thin = Math.max(0, Math.min(e, (wall - 0.4) / 2)); // attorno all'impronta non assottiglia la parete
      return i => i < np ? -thin : rings[i].z <= p.dt + 1e-9 ? thin : e;
    };
    // Posto per la cerniera con il taglio in j: dall'impronta al bordo, senza coprire il foro per l'utensile. null se è troppo poco.
    const hinge = j => {
      let out = Infinity, inn = 0;
      for (const h of [0, 1]) for (const k of [0, n]) {
        const s = j + h * n + k, dir = k ? -1 : 1;
        let last;
        out = Math.min(out, rings[np].r[s % N] - inset(h, k, j)(np) - 0.1);
        if (np) for (let q = 0; q < N / 4; q++) {
          const g = rings[np - 1], i = (s + dir * q + N) % N, a = q * TAU / N;
          const y = g.r[i] * Math.sin(a), x = g.r[i] * Math.cos(a) + (q ? 0 : e), top = !q || y <= ht ? 1 : (ht - last[1]) / (y - last[1]); // fino allo spessore della striscia
          inn = Math.max(inn, (q ? last[0] + (x - last[0]) * top : x) + 0.1);
          if (top < 1) break;
          last = [x, y];
        }
      }
      return out - inn >= Math.max(0.8, 2 * (p.nozzle || 0)) / (np ? 1 : 2) ? [inn, out] : null;
    };
    let room = null;
    if (p.fold) for (let j = 0; j < n; j++) { // il taglio che lascia la cerniera più larga
      const q = exact(j) && exact(j + n) && hinge(j);
      if (q && (!room || q[1] - q[0] > room[1] - room[0] + 1e-6)) { room = q; j0 = j; }
    }
    if (p.fold && !room) return { ...splitBolt({ ...p, fold: false }), hinge: null };
    let w = 0;
    const half = h => {
      const s = j0 + h * n, pos = [], idx = [], W = n + 1, cut = [inset(h, 0), inset(h, n)], y0 = p.fold ? -gap / 2 : H / 2;
      const add = (x, z, up) => { pos.push(x, y0 - z, up); w = Math.max(w, Math.abs(x)); return pos.length / 3 - 1; };
      const tri = (a, b, c) => idx.push(a, b, c);
      rings.forEach((g, i) => {
        for (let j = 0; j <= n; j++) {
          const r = g.r[(s + j) % N];
          if (j === 0) add(r - cut[0](i), g.z, 0);
          else if (j === n) add(cut[1](i) - r, g.z, 0);
          else { const a = at(g, s + j) - TAU * s / N; add(r * Math.cos(a), g.z, r * Math.sin(a)); }
        }
      });
      const [zs, ze] = threadZone(rings), cols = ze > zs ? Array.from({ length: W }, (_, j) => corners(rings, zs, ze, i => rings[i].r[(s + j) % N] - (j === 0 ? cut[0](i) : j === n ? cut[1](i) : 0))) : [];
      for (let j = 0; j + 1 < cols.length; j++) zip(rings, cols[j], cols[j + 1], j, j + 1, W, tri);
      for (let i = 0; i + 1 < M; i++) if ((i < zs || i >= ze) && (!room || i !== np - 1)) for (let j = 0; j < n; j++) {
        const a = i * W + j, b = a + 1, d = a + W, c = d + 1;
        tri(a, b, c); tri(a, c, d);
      }
      const c0 = add(0, rings[0].z, 0), c1 = add(0, H, 0), o = (M - 1) * W;
      for (let j = 0; j < n; j++) { if (!room || np) tri(c0, j + 1, j); tri(o + j, o + j + 1, c1); }
      // faccia del taglio: bordo esterno da una parte, impronta, asse e fori dall'altra
      const K = 24, holes = (pins ? pins.z : []).map(z => {
        const ring = (r, up) => Array.from({ length: K }, (_, k) => { const a = TAU * k / K - Math.PI / 2; return add(k % (K / 2) ? r * Math.cos(a) : 0, z + r * Math.sin(a), up); });
        const m = ring(pins.mouth, 0), v = ring(pins.r, pins.mouth - pins.r), f = ring(pins.r, pins.depth), c = add(0, z, pins.depth);
        for (let k = 0; k < K; k++) {
          const q = (k + 1) % K;
          tri(m[k], m[q], v[q]); tri(m[k], v[q], v[k]);
          tri(v[k], v[q], f[q]); tri(v[k], f[q], f[k]);
          tri(f[k], f[q], c);
        }
        return m;
      });
      for (const side of [0, 1]) {
        const pt = i => [Math.abs(pos[3 * i]), y0 - pos[3 * i + 1], i], col = side ? n : 0, kept = new Set(cols[col]), out = [], inn = [];
        for (let i = np; i < M; i++) if (!cols.length || i < zs || i > ze || kept.has(i)) out.push(pt(i * W + col));
        for (let i = np - 1; i >= 0; i--) inn.push(pt(i * W + col));
        inn.push(pt(c0));
        for (const m of holes) for (let k = 0; k <= K / 2; k++) inn.push(pt(m[side ? (K - k) % K : k]));
        inn.push(pt(c1));
        monotone(out, inn, side ? (a, b, c) => tri(b, a, c) : tri);
      }
      if (room) {
        // incastro della cerniera nella faccia della testa: estremi della striscia sul piano (quota 0) e al suo spessore
        const [inn, out] = room, at = (i, j) => { const v = i * W + j; return [pos[3 * v], pos[3 * v + 2], v]; };
        const notch = (np ? [-out, -inn, inn, out] : [-out, out]).map(x => [add(x, 0, 0), add(x, 0, ht)]);
        const face = Array.from({ length: n + 1 }, (_, j) => at(np, j)), put = (v, up) => face.push([pos[3 * v[up]], up * ht, v[up]]);
        const strip = (a, b) => { put(a, 0); put(a, 1); put(b, 1); put(b, 0); };
        strip(notch[0], notch[1]);
        if (np) { for (let j = n; j >= 0; j--) face.push(at(np - 1, j)); strip(notch[2], notch[3]); }
        earclip(face, (a, b, c) => tri(a, c, b));
        // lo stesso bordo, visto dal piano di taglio: il triangolo che lo tocca si divide sui punti nuovi
        for (const side of [0, 1]) {
          const col = side ? n : 0, a = np * W + col, b = np ? (np - 1) * W + col : c0;
          const mid = (side ? (np ? [notch[0], notch[1]] : [notch[0]]) : (np ? [notch[3], notch[2]] : [notch[1]])).map(v => v[0]);
          for (let f = 0; ; f += 3) {
            if (f >= idx.length) throw new Error('bordo della cerniera non trovato');
            const T = idx.slice(f, f + 3), k = [0, 1, 2].find(k => (T[k] === a && T[(k + 1) % 3] === b) || (T[k] === b && T[(k + 1) % 3] === a));
            if (k === undefined) continue;
            const line = [a, ...mid, b], top = T[(k + 2) % 3];
            if (T[k] === b) line.reverse();
            idx.splice(f, 3);
            for (let q = 0; q + 1 < line.length; q++) tri(line[q], line[q + 1], top);
            break;
          }
        }
        if (h) for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; pos[i + 1] = -pos[i + 1]; } // girata: testa contro testa
        return { pos, idx, notch, axis: c0 };
      }
      const g = compact(pos, idx);
      return p.lh ? mirror(g) : g;
    };
    const parts = [half(0), half(1)];
    if (!p.fold) return { parts, w: 2 * w, pins };
    // striscia tra i due incastri: usa gli stessi vertici delle metà, così la vite resta una superficie sola anche per lo slicer
    const [A, B] = parts, shift = A.pos.length / 3, idx = [...A.idx, ...Array.from(B.idx, v => v + shift)], tri = (a, b, c) => idx.push(a, b, c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    // notch: [quota 0, quota t] per ogni estremo della striscia, da -x a +x; nella seconda metà, girata, l'ordine è opposto
    const a = A.notch, b = B.notch.map(v => v.map(q => q + shift)).reverse(), ca = A.axis, cb = B.axis + shift;
    for (let k = 0; k < a.length; k += 2) {
      const [l0, l1] = a[k], [r0, r1] = a[k + 1], [L0, L1] = b[k], [R0, R1] = b[k + 1];
      quad(l1, r1, R1, L1); quad(l0, l1, L1, L0); quad(r0, R0, R1, r1);
      if (np) quad(l0, L0, R0, r0); else { quad(l0, L0, cb, ca); quad(ca, cb, R0, r0); }
    }
    const g = compact(A.pos.concat(B.pos), idx), [inn, out] = room;
    return { parts: [p.lh ? mirror(g) : g], w: 2 * w, pins, hinge: { t: ht, gap, spans: np ? [[-out, -inn], [inn, out]] : [[-out, out]] } };
  }
  // Triangoli di un poligono semplice in senso antiorario, un'orecchia alla volta. V: [x, y, indice]
  function earclip(V, tri) {
    const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    V = V.slice();
    while (V.length > 3) {
      let best = -1, score = -1;
      for (let i = 0; i < V.length; i++) {
        const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length], k = area(a, b, c);
        if (k < 1e-9 || V.some(q => q !== a && q !== b && q !== c && area(a, b, q) >= -1e-12 && area(b, c, q) >= -1e-12 && area(c, a, q) >= -1e-12)) continue;
        const long = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(a[0] - c[0], a[1] - c[1]));
        if (k / long ** 2 > score) { score = k / long ** 2; best = i; } // prima i triangoli meno sottili
      }
      if (best < 0) throw new Error('faccia della cerniera non valida');
      tri(V[(best + V.length - 1) % V.length][2], V[best][2], V[(best + 1) % V.length][2]);
      V.splice(best, 1);
    }
    tri(V[0][2], V[1][2], V[2][2]);
  }

  // Dado esagonale (ISO 4032): smussi a 30° su entrambe le facce, svasatura a 90° del foro.
  // Troncatura delle creste del filetto del dado: sullo spessore (verticale) conta l'altezza dello strato, circa mezzo ugello.
  // Toglie al massimo il 30% del filetto e il 40% della presa che resta con il gioco
  function nutTrunc(p) {
    const w = p.nozzle > 0 ? p.nozzle / 2 : 0, { cr, dc } = threadGap(p);
    if (!w) return 0;
    const tr = p.form === 'tr', h = (tr ? 0.5 : 0.5413) * p.P, crest = ((tr ? 0.366 : 0.25) - dc) * p.P, grow = 2 * Math.tan((tr ? 15 : 30) * Math.PI / 180);
    return Math.max(0, Math.min(0.3 * h, 0.4 * (h - 2 * cr), (w - crest) / grow));
  }
  function nut(p) {
    const { d, P, s, m, N } = p;
    const { cr: cl, dc } = threadGap(p), th = thread(p.form, P, N, p.starts, dc), R = d / 2, h = th.h, a = s / 2;
    const rings = [];
    // Ottimizzazione per la stampa FDM (p.nozzle = diametro dell'ugello), il dado si stampa appoggiato su una faccia:
    // - smusso inferiore a 45° invece di 30°: niente sbalzo critico e meno "piede d'elefante" sul primo strato
    // - ingresso del foro inferiore più largo di 0,2 mm, per compensare lo schiacciamento del primo strato
    // - creste del filetto interno troncate finché sono spesse almeno uno strato: niente punte che lo slicer perderebbe
    const w = p.nozzle > 0 ? p.nozzle : 0, slopeB = w ? 1 : COT30;
    const rc0 = 0.92 * a, rCorner = a / Math.cos(Math.PI / 6);
    const zcB = Math.min(m * 0.3, (rCorner - rc0) / slopeB), zcT = Math.min(m * 0.3, (rCorner - rc0) / COT30);
    const rOut = z => z < m / 2 ? rc0 + z * slopeB : rc0 + (m - z) * COT30;
    for (const z of lin(0, zcB, 10).concat(lin(m - zcT, m, 10)))
      rings.push(ringOf(N, z, (rz => t => Math.min(hexR(a, t), rz))(rOut(z)), chamferTheta(N, a, rOut(z))));
    const csk = Math.min(R + cl + 0.15 * P, rc0 - 0.5), cskB = Math.min(csk + (w ? 0.2 : 0), rc0 - 0.5);
    const rMin = R - h + cl + nutTrunc(p);
    const inner = z => t => Math.max(R - h * th.f(z / P - th.st * t / TAU) + cl, rMin, z < m / 2 ? cskB - z : csk - (m - z));
    for (const z of grid(0, m, th.lead / N).reverse()) rings.push({ ...ringOf(N, z, inner(z)), dz: th.lead / N });
    const g = build(rings, N, true);
    return p.lh ? mirror(g) : g;
  }

  // ---------- giunto a vite ----------
  // Unisce due metà di un modello tagliato: un perno da fondere in una e una forma da sottrarre all'altra, che lascia il foro filettato.
  // p: come per il dado, più jl (quanto sporge il perno) e je (quanto entra nella sua metà).
  // Quote della forma, dal piano del taglio (z = 0): imbocco, creste, fondo a cono a 45° che si stampa senza supporti.
  function jointGeo(p) {
    const { cr, dc } = threadGap(p), tr = p.form === 'tr', R = p.d / 2, h = (tr ? 0.5 : 0.5413) * p.P;
    const rMin = R - h + cr + nutTrunc(p), depth = p.jl + 1, C = depth + R + cr; // il perno si ferma 1 mm prima; il cono ha raggio C - z
    const ze = C - rMin + 0.1 * p.P, tip = Math.min(0.6, 0.5 * (C - ze));
    // Strette fino in fondo, le due metà devono tornare allineate: quando si toccano, i fianchi del perno tirano su quelli del foro.
    // Il filetto del foro va quindi spostato del gioco che c'è su quel fianco, lungo l'asse (i due profili hanno in comune lo spigolo u = 0).
    const shift = 2 * cr * Math.tan((tr ? 15 : 30) * Math.PI / 180);
    return { cr, dc, R, h, rMin, depth, C, ze, tip, H: C - tip, mouth: R + cr + 0.15 * p.P + (p.nozzle > 0 ? 0.2 : 0), shift };
  }
  const jointStud = p => ({ ...p, head: 'rod', drive: 'none', L: p.je + p.jl, b: p.je + p.jl });
  function joint(p) {
    const G = jointGeo(p), { P, N } = p, th = thread(p.form, P, N, p.starts, G.dc), dz = th.lead / N, off = p.je - 2 * G.cr * th.fl * P / G.h; // come G.shift, con il fianco arrotondato al campionamento
    const f = z => t => Math.min(Math.max(G.R - G.h * th.f((z + off) / P - th.st * t / TAU) + G.cr, G.rMin, G.mouth - z), G.C - z);
    const rings = grid(off, G.ze + off, dz).map(v => v - off).map(z => ({ ...ringOf(N, z, f(z)), dz }));
    rings.push(ringOf(N, G.H, () => G.tip));
    const g = build(rings, N, false);
    return p.lh ? mirror(g) : g;
  }

  // Filetto sinistrorso: specchia il pezzo in X e inverte l'ordine dei vertici (le normali restano verso l'esterno)
  function mirror(g) {
    for (let i = 0; i < g.pos.length; i += 3) g.pos[i] = -g.pos[i];
    for (let i = 0; i < g.idx.length; i += 3) { const t = g.idx[i + 1]; g.idx[i + 1] = g.idx[i + 2]; g.idx[i + 2] = t; }
    return g;
  }

  // Rondella piana (ISO 7089): foro w1, esterno w2, spessore wh, piccolo smusso su foro ed esterno
  function washer(p) {
    const N = Math.max(p.N, 96), r1_ = (p.w1 + (p.g || 0)) / 2, r2 = p.w2 / 2, h = p.wh, c = Math.min(0.15 * h, 0.2);
    const pts = [[0, r1_ + c], [0, r2 - c], [c, r2], [h - c, r2], [h, r2 - c], [h, r1_ + c], [h - c, r1_], [c, r1_]];
    return build(pts.map(([z, r]) => ringOf(N, z, () => r)), N, true);
  }

  // ---------- cuscinetti ----------
  // Misure ISO 15 dei cuscinetti radiali: foro b, esterno D, larghezza B. Boccole: misure comuni in commercio.
  const bear = (name, b, D, B) => ({ name, b, D, B });
  const BEARINGS = {
    roller: [bear('623', 3, 10, 4), bear('624', 4, 13, 5), bear('625', 5, 16, 5), bear('626', 6, 19, 6), bear('608', 8, 22, 7),
      bear('6000', 10, 26, 8), bear('6001', 12, 28, 8), bear('6002', 15, 32, 9), bear('6003', 17, 35, 10), bear('6004', 20, 42, 12),
      bear('6200', 10, 30, 9), bear('6201', 12, 32, 10), bear('6202', 15, 35, 11), bear('6800', 10, 19, 5), bear('6801', 12, 21, 5), bear('6802', 15, 24, 5), bear('6803', 17, 26, 5), bear('6804', 20, 32, 7), bear('6805', 25, 37, 7), bear('6806', 30, 42, 7)],
    bush: [[3, 6, 4], [4, 8, 6], [5, 9, 5], [6, 10, 8], [8, 12, 10], [10, 14, 10], [12, 16, 12], [15, 21, 15], [16, 22, 16], [20, 26, 20], [25, 32, 25], [30, 38, 30]]
      .map(([b, D, B]) => bear(`${b}×${D}×${B}`, b, D, B))
  };
  BEARINGS.classic = BEARINGS.roller;
  // p: kind, b, D, B, g (foro allargato), o (esterno maggiorato), c (gioco tra le parti), nozzle, rd e n (rulli)
  // Raggi e quote del cuscinetto a rulli
  const bearW = p => p.nozzle > 0 ? p.nozzle : 0.25; // particolare più sottile da stampare
  // Il rullo è un cilindro che rotola sulle fasce lisce; al centro ha una gola, dove entra la costola a 45° di ciascun anello.
  // Così i rulli vicini si appoggiano per quasi tutta l'altezza e si tengono dritti a vicenda.
  // Con l'anello interno spinto tutto da un lato, dall'altro si apre uno spazio di 4 volte il gioco: la costola dev'essere più alta.
  function bearingGeo(p) {
    const B = p.B, rb = (p.b + (p.g || 0)) / 2, ro = (p.D + (p.o || 0)) / 2, Rp = (rb + ro) / 2, Rm = p.rd / 2, gr = 0.8 * p.c;
    const h = Math.max(4 * gr + 0.1, 0.17 * p.rd), Re = Rm - h; // altezza della costola e raggio del rullo in fondo alla gola
    const ef = Math.min(0.3, Math.max(0.1, 0.15 * Rm)), foot = h + 0.08 * B, k = p.c * Math.SQRT2 - gr;
    return { rb, ro, Rp, Rm, gr, h, Re, ef, foot, k, land: B / 2 - ef - foot - k, wall: (ro - rb - p.rd) / 2 - gr };
  }
  // Classico: due anelli incastrati, una costola a 45° dell'anello esterno scorre nella gola di quello interno.
  // Proporzioni del 6803 (17 × 26 × 5) di cuscinetto-6803-openscad: costola 1,06 mm, parete interna 1,30 mm.
  // Il gioco c è uguale ovunque: con le pareti verticali all'80% (0,20 mm) gli anelli stampati si sono saldati.
  function classicGeo(p) {
    const B = p.B, rb = (p.b + (p.g || 0)) / 2, ro = (p.D + (p.o || 0)) / 2, gr = p.c;
    const ch = Math.min(0.5, 0.1 * B), foot = B / 2 - ch - 0.088 * B; // smusso tra gli anelli, mezza base della costola
    const h = Math.min(0.212 * B, 0.2356 * (p.D - p.b) / 2), wall = 0.395 * (ro - rb - h - gr), Ri = rb + wall + h;
    return {
      rb, ro, ch, foot, h, wall, Ri, Ro: Ri + gr, k: p.c * Math.SQRT2 - gr, // k: allarga la gola perché sui fianchi resti il gioco c
      edge: Math.min(0.4, 0.08 * B, 0.3 * wall), // smusso su foro ed esterno, contro il piede d'elefante
      notch: p.nozzle > 0 ? Math.min(0.5, 0.35 * wall) : 0 // tacca a V dove lo slicer mette la cucitura (solo FDM)
    };
  }
  // quanti rulli entrano lasciando tra l'uno e l'altro almeno il gioco
  function maxRollers(p) {
    const x = (p.rd + p.c) / 2 / bearingGeo(p).Rp;
    return x > 0 && x < 1 ? Math.floor(Math.PI / Math.asin(x) + 1e-9) : 0;
  }
  // Diametro dei rulli: il più grande che lascia pareti robuste e insieme riempie il giro, con il solo gioco tra un rullo e l'altro.
  // Lo spazio che avanza li farebbe inclinare fino a sdraiarsi.
  function rollerSize(p) {
    const sec = (p.D + (p.o || 0) - p.b - (p.g || 0)) / 2, w = bearW(p), t = Math.max(2 * w, Math.min(3.1 * w, 0.2 * sec), 0.16 * sec); // tre linee piene, se c'è posto
    const max = Math.min(sec - 2 * t - 1.6 * p.c, 1.1 * p.B), Rp = bearingGeo({ ...p, rd: 1 }).Rp;
    if (!(max > 0)) return 0;
    const n = Math.max(3, Math.ceil(Math.PI / Math.asin(Math.min(1, (max + p.c) / 2 / Rp)) - 1e-9));
    return Math.max(0, Math.floor(Math.min(max, 2 * Rp * Math.sin(Math.PI / n) - p.c) * 100 + 1e-9) / 100);
  }
  function checkBearing(p) {
    const errs = [];
    if (!(p.b > 0 && p.B > 0)) { errs.push('Foro e larghezza devono essere maggiori di 0.'); return errs; }
    if (p.kind === 'bush') {
      if (!(p.D + (p.o || 0) - p.b - (p.g || 0) >= 1)) errs.push('La parete della boccola deve essere spessa almeno 0,5 mm.');
      return errs;
    }
    if (!(p.c >= 0.05)) { errs.push('Il gioco tra le parti deve essere almeno 0,05 mm: senza gioco i pezzi si saldano.'); return errs; }
    if (p.kind === 'classic') {
      const G = classicGeo(p);
      if (!(G.wall >= 1.5 * bearW(p) - 1e-9 && G.ro - G.Ro - G.ch - G.edge >= 1.5 * bearW(p))) errs.push('Le pareti degli anelli sono troppo sottili: serve un cuscinetto più grande o un ugello più fine.');
      else if (!(G.h >= 2.2 * p.c)) errs.push('L\'incastro è troppo piccolo e gli anelli potrebbero separarsi: serve un cuscinetto più grande o meno gioco.');
      return errs;
    }
    const G = bearingGeo(p);
    if (!(p.rd > 0) || !(G.Re >= Math.max(0.45, 1.25 * bearW(p)))) errs.push('Non c\'è spazio per i rulli: scegli il tipo Classico, un cuscinetto più grande o un ugello più fine.');
    else if (!(G.wall >= 1.5 * bearW(p) - 1e-9)) errs.push('Le pareti degli anelli sono troppo sottili: riduci il diametro dei rulli.');
    else if (!(G.land >= 0.3)) errs.push('Il cuscinetto è troppo stretto per questi rulli: aumenta la larghezza o riduci il gioco.');
    else if (!(p.n >= 3) || p.n % 1) errs.push('Servono almeno 3 rulli.');
    else if (p.n > maxRollers(p)) errs.push('I rulli sono troppi e si toccano: riduci il numero o il diametro.');
    return errs;
  }
  // Solidi di rotazione che formano il pezzo: profili [z, r] esterno e interno, e posizione dell'asse.
  // La costola centrale tiene i rulli prigionieri tra gli anelli e si stampano senza supporti.
  function bearingParts(p) {
    const B = p.B;
    if (p.kind === 'bush') {
      const rb = (p.b + (p.g || 0)) / 2, ro = (p.D + (p.o || 0)) / 2, e = Math.min(0.5, 0.25 * (ro - rb), 0.2 * B);
      // la tacca nel foro nasconde la cucitura e trattiene un po' di grasso
      return [{ x: 0, y: 0, outer: [[0, ro - e], [e, ro], [B - e, ro], [B, ro - e]], inner: [[0, rb + e], [e, rb], [B - e, rb], [B, rb + e]], notch: { inner: p.nozzle > 0 ? Math.min(0.5, 0.25 * (ro - rb)) : 0, w: Math.min(1.2, 0.4 * rb) } }];
    }
    if (p.kind === 'classic') {
      const { rb, ro, ch, foot, h, k, Ri, Ro, edge: e, notch } = classicGeo(p), m = B / 2;
      // f: mezza base della costola (o della gola), R: raggio alla base, s: verso dello smusso
      const side = (R, f, s) => [[0, R + s * ch], [ch, R], [m - f, R], [m - f + h, R - h], [m + f - h, R - h], [m + f, R], [B - ch, R], [B, R + s * ch]];
      return [
        { x: 0, y: 0, outer: [[0, ro - e], [e, ro], [B - e, ro], [B, ro - e]], inner: side(Ro, foot, 1), notch: { inner: notch } },
        { x: 0, y: 0, outer: side(Ri, foot + k, -1), inner: [[0, rb + e], [e, rb], [B - e, rb], [B, rb + e]], notch: { outer: -notch } }
      ];
    }
    const { rb, ro, Rp, gr, h, Re, ef, foot, k, wall } = bearingGeo(p), m = B / 2, e = Math.min(0.4, 0.3 * wall);
    // profilo scostato di d dal rullo, con lo smusso contro il piede d'elefante; f: mezza base della costola o della gola
    const Rm = Re + h, side = (d, f) => [[0, Rm + d - (d ? -ef : ef)], [ef, Rm + d], [m - f, Rm + d], [m - f + h, Re + d], [m + f - h, Re + d], [m + f, Rm + d], [B - ef, Rm + d], [B, Rm + d - (d ? -ef : ef)]];
    const race = side(gr, foot);
    const out = [
      { x: 0, y: 0, outer: [[0, ro - e], [e, ro], [B - e, ro], [B, ro - e]], inner: race.map(([z, r]) => [z, Rp + r]) },
      { x: 0, y: 0, outer: race.map(([z, r]) => [z, Rp - r]), inner: [[0, rb + e], [e, rb], [B - e, rb], [B, rb + e]] }
    ];
    for (let i = 0; i < p.n; i++) {
      const a = TAU * i / p.n;
      out.push({ x: Rp * Math.cos(a), y: Rp * Math.sin(a), outer: side(0, foot + k) });
    }
    return out;
  }
  // angoli in ordine per la tacca a V: fondo in 0, bordi in ±a
  function notchTheta(N, a) {
    return Float64Array.from([0].concat(Array.from(lin(a, TAU - a, N - 2))));
  }
  function bearing(p) {
    const NR = p.N >= 96 ? 192 : 96;
    return merge(bearingParts(p).map(({ x, y, outer, inner, notch }) => {
      const N = inner ? NR : p.N;
      // tacca a V attorno all'angolo 0: segue il profilo, scavata nel materiale, e lo slicer ci mette la cucitura. Lo STEP, che serve al CAD, non la riporta.
      const cut = notch && (notch.outer || notch.inner), a = cut ? (notch.w || 1.2) / 2 / (notch.w ? inner[1][1] : outer[3][1]) : 0, th = cut ? notchTheta(N, a) : null;
      const ring = d => ([z, r]) => ringOf(N, z, t => r + (d && t < 1e-9 ? d : 0), th);
      const g = build(outer.map(ring(cut && notch.outer)).concat(inner ? inner.slice().reverse().map(ring(cut && notch.inner)) : []), N, !!inner);
      for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] += x; g.pos[i + 1] += y; }
      return { g, dx: 0 };
    }));
  }

  // STL binario
  function stl(g, title) {
    const n = g.idx.length / 3, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
    const head = ('nut-mate ' + (title || '')).slice(0, 79);
    for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
    dv.setUint32(80, n, true);
    const P = g.pos, I = g.idx;
    let o = 84;
    for (let f = 0; f < n; f++) {
      const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, c = I[f * 3 + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      for (const v of [nx, ny, nz]) { dv.setFloat32(o, v, true); o += 4; }
      for (const q of [a, b, c]) for (let k = 0; k < 3; k++) { dv.setFloat32(o, P[q + k], true); o += 4; }
      dv.setUint16(o, 0, true); o += 2;
    }
    return buf;
  }

  // Unisce più pezzi in un solo modello, ciascuno spostato di dx lungo X
  function merge(parts) {
    const nv = parts.reduce((a, x) => a + x.g.pos.length, 0), ni = parts.reduce((a, x) => a + x.g.idx.length, 0);
    const pos = new Float32Array(nv), idx = new Uint32Array(ni);
    let po = 0, io = 0;
    for (const { g, dx, dy = 0, dz = 0 } of parts) {
      const base = po / 3;
      for (let i = 0; i < g.pos.length; i += 3) { pos[po++] = g.pos[i] + dx; pos[po++] = g.pos[i + 1] + dy; pos[po++] = g.pos[i + 2] + dz; }
      for (let i = 0; i < g.idx.length; i++) idx[io++] = g.idx[i] + base;
    }
    return { pos, idx };
  }

  const api = { SYS, nutTrunc, thread, threadGap, dome, cskEdge, leadIn, driveRoof, filletOf, coreTip, bottomR, merge, ISO, TOOLS, slotLen, driveR, defaults, headDefaults, custom, checkHead, bolt, splitBolt, splitPins, nut, jointGeo, jointStud, joint, washer, stl, BEARINGS, bearW, bearingGeo, classicGeo, maxRollers, rollerSize, checkBearing, bearingParts, bearing };
  if (typeof module !== 'undefined') module.exports = api; else root.Gen = api;
})(this);
