'use strict';
/* Le figure di SportLab: uno scheletro in tre dimensioni con ossa di lunghezza fissa, vestito e disegnato in SVG.
   Misure in centimetri. x = avanti, y = in alto, z = destra della figura. Il pavimento è y = 0.
   Una posa dice dov'è il bacino, come sono girati bacino (r), busto (c) e testa (t) e cosa fanno gambe e braccia:
   k = punto fisso nello spazio (mano o piede appoggiati, il gomito o il ginocchio si calcola da solo), oppure angoli (f avanti, a di lato, r rotazione, g piega).
   Tra una posa e l'altra cambiano numeri e angoli, mai le lunghezze: un piede appoggiato resta dov'è. */
const Figure = (() => {
  const RAD = Math.PI / 180, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], per = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), uni = a => { const l = len(a) || 1; return per(a, 1 / l); }, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const mesc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const OSSA = { coscia: 44, gamba: 42, braccio: 30, avambraccio: 27, anca: 9, spalla: 17.5, basso: 12, medio: 14, alto: 24 };

  /* terna su, avanti, destra: si piega in avanti (p), verso destra (r), si gira a sinistra (y) */
  function gira(F, [p = 0, r = 0, y = 0]) {
    let { u, f, s } = F, c = Math.cos(y * RAD), n = Math.sin(y * RAD);[f, s] = [add(per(f, c), s, -n), add(per(s, c), f, n)];
    c = Math.cos(p * RAD); n = Math.sin(p * RAD);[u, f] = [add(per(u, c), f, n), add(per(f, c), u, -n)];
    c = Math.cos(r * RAD); n = Math.sin(r * RAD);[u, s] = [add(per(u, c), s, n), add(per(s, c), u, -n)]; return { u, f, s };
  }
  /* due ossa da A a T, piegate verso «polo» */
  function duePezzi(A, T, l1, l2, polo) {
    const d = add(T, A, -1), L = len(d), l = Math.min(l1 + l2 - .02, Math.max(Math.abs(l1 - l2) + .02, L)), e = uni(d); let q = add(polo, e, -dot(polo, e)); if (len(q) < .02) q = add(Y, e, -dot(Y, e)); q = uni(q);
    const a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), M = add(add(A, e, a), q, h), F = add(A, e, l), d1 = uni(add(M, A, -1)), d2 = uni(add(F, M, -1)), n = d => { const v = add(q, d, -dot(q, d)); return len(v) < .02 ? uni(add(e, d, -dot(e, d))) : uni(v); };
    return { M, F, d1, d2, q, n1: n(d1), n2: n(d2), manca: Math.abs(L - l) };
  }
  function arto(F, A, o, sg, l1, l2, verso) { // verso: 1 gomito, -1 ginocchio
    const f = (o.f || 0) * RAD, a = (o.a || 0) * RAD, g = (o.g || 0) * RAD, r = (o.r || 0) * RAD, fu = add(per(F.u, -Math.cos(f)), F.f, Math.sin(f)), n0 = add(per(F.u, Math.sin(f)), F.f, Math.cos(f)), est = per(F.s, sg);
    const d1 = add(per(fu, Math.cos(a)), est, Math.sin(a)), m = add(per(fu, -Math.sin(a)), est, Math.cos(a)), n1 = add(per(n0, Math.cos(r)), m, Math.sin(r)), d2 = add(per(d1, Math.cos(g)), n1, verso * Math.sin(g)), n2 = add(per(n1, Math.cos(g)), d1, -verso * Math.sin(g)), M = add(A, d1, l1);
    return { M, F: add(M, d2, l2), d1, d2, n1, n2, manca: 0 };
  }
  const sp = (v, sg) => [v[0], v[1], v[2] * sg];

  /* dalla posa ai punti del corpo */
  function scheletro(p) {
    const B = gira({ u: Y, f: X, s: Z }, p.r || []), cc = p.c || [0, 0, 0], M = gira(B, cc.map(x => x / 2)), C = gira(B, cc), H = gira(C, p.t || []), o = [0, 0, 0], S = { B, C, H, M };
    const calc = b => {
      S.bac = b; S.vita = add(b, B.u, OSSA.basso); S.petto = add(S.vita, M.u, OSSA.medio); S.collo = add(S.petto, C.u, OSSA.alto); S.testa = add(add(S.collo, mescU(C.u, H.u), 20.5), H.f, 2.5); S.naso = add(S.testa, H.f, 11); S.manca = 0;
      for (const [k, sg] of [['D', 1], ['S', -1]]) {
        const anca = add(add(b, B.s, sg * OSSA.anca), B.u, 0), g = p['g' + k] || p.g || {}, an = (g.d || 0) * RAD, fd0 = [Math.cos(an) * 1, 0, Math.sin(an) * sg]; let G;
        if (g.k) {
          const al = (g.al || 0) * RAD, K = p['g' + k] ? g.k : sp(g.k, sg), fd = add(per(fd0, Math.cos(al)), Y, -Math.sin(al)), fu = add(per(Y, Math.cos(al)), fd0, Math.sin(al));
          const cav = al >= 0 ? add(add(add(add(K, fd0, 12), Y, 4), fd, -12), fu, 4) : add(add(add(add(K, fd0, -4), Y, 4.5), fd, 4), fu, 3.5);
          G = duePezzi(anca, cav, OSSA.coscia, OSSA.gamba, g.polo ? (p['g' + k] ? g.polo : sp(g.polo, sg)) : add(B.f, fd0, .35)); G.fd = fd; G.fu = fu; G.dita = al > 0 ? add(per(fd0, 6), Y, -1) : add(per(fd, 6), fu, -1);
        } else { if (g.c) { G = duePezzi(anca, p['g' + k] ? g.c : sp(g.c, sg), OSSA.coscia, OSSA.gamba, g.polo ? (p['g' + k] ? g.polo : sp(g.polo, sg)) : B.f); } else G = arto(B, anca, g, sg, OSSA.coscia, OSSA.gamba, -1); const pl = (g.p || 0) * RAD; G.fd = add(per(G.n2, Math.cos(pl)), G.d2, Math.sin(pl)); G.fu = add(per(G.d2, -Math.cos(pl)), G.n2, Math.sin(pl)); G.dita = add(per(G.fd, 6), G.fu, -1); }
        G.A = anca; S['g' + k] = G; S['gin' + k] = G.M; S['piede' + k] = G.F; S.manca = Math.max(S.manca, G.manca);
        const sp0 = add(add(S.collo, C.s, sg * OSSA.spalla), C.u, -2.5), q = p['b' + k] || p.b || {}; let A;
        if (q.k) { const mio = !!p['b' + k], K = mio ? q.k : sp(q.k, sg), polo = q.polo ? (mio ? q.polo : sp(q.polo, sg)) : add(add(per(C.f, -1), C.s, sg * .35), C.u, -.2); A = duePezzi(sp0, K, OSSA.braccio, OSSA.avambraccio, polo); A.n1 = per(A.n1, -1); A.n2 = per(A.n2, -1); A.h = q.dita ? uni(mio ? q.dita : sp(q.dita, sg)) : A.d2; }
        else { A = arto(C, sp0, q, sg, OSSA.braccio, OSSA.avambraccio, 1); const m = (q.m || 0) * RAD; A.h = add(per(A.d2, Math.cos(m)), A.n2, Math.sin(m)); }
        A.A = sp0; A.pugno = q.pugno || 0; A.presa = q.presa; S['b' + k] = A; S['gom' + k] = A.M; S['mano' + k] = A.F; S['spalla' + k] = sp0; S.manca = Math.max(S.manca, A.manca);
      }
    };
    if (p.anc) { const q = { ...p }; delete q.anc; calc(o); const d = add(p.anc[1], S[p.anc[0]], -1); calc(d); } else calc(p.bac || o);
    return S;
  }
  const mescU = (a, b) => uni(add(a, b));

  /* tra due pose: si mescolano solo numeri */
  function tra(a, b, k) { if (typeof a === 'number') return a + ((typeof b === 'number' ? b : a) - a) * k; if (Array.isArray(a)) return a.map((x, i) => tra(x, b && b[i], k)); if (a && typeof a === 'object') { const o = {}; for (const c of new Set([...Object.keys(a), ...Object.keys(b || {})])) o[c] = tra(c in a ? a[c] : zero(b[c]), b && c in b ? b[c] : c in a ? zero(a[c]) : 0, k); if (a.k && b && b.k && a.k[1] === 0 && b.k[1] === 0 && Math.hypot(a.k[0] - b.k[0], a.k[2] - b.k[2]) > 18) o.k[1] = Math.sin(k * Math.PI) * 9; return o; } return a; }
  const zero = v => typeof v === 'number' ? 0 : Array.isArray(v) ? v.map(zero) : v && typeof v === 'object' ? v : v;
  /* la stessa posa dall'altra parte */
  function specchia(p) { const o = {}, zz = v => [v[0], v[1], -v[2]], giro = v => [v[0] || 0, -(v[1] || 0), -(v[2] || 0)], pezzo = q => { const w = { ...q }; for (const c of ['k', 'c', 'polo', 'dita']) if (w[c]) w[c] = zz(w[c]); return w; };
    for (const [c, v] of Object.entries(p)) { if (c === 'r' || c === 'c' || c === 't') o[c] = giro(v); else if (c === 'bac') o[c] = zz(v); else if (c === 'anc') o[c] = [cambia(v[0]), zz(v[1])]; else if (/^[gb][DS]$/.test(c)) o[cambia(c)] = pezzo(v); else o[c] = v; } return o; }
  const cambia = n => n.endsWith('D') ? n.slice(0, -1) + 'S' : n.endsWith('S') ? n.slice(0, -1) + 'D' : n;

  /* ---------- colori ---------- */
  const TIPI = [{ n: 'Corto', pelle: '#e9b48d', capelli: '#3b2417', lungo: 0, maglia: '#ffffff' }, { n: 'Coda', pelle: '#f0c3a0', capelli: '#8c4a1f', lungo: 1, maglia: '#ffffff' }, { n: 'Scuro', pelle: '#8a5638', capelli: '#1c1412', lungo: 0, maglia: '#ffffff' }, { n: 'Grigio', pelle: '#edc0a1', capelli: '#c9c6c0', lungo: 0, maglia: '#ffffff' }];
  const PANT = '#1f3f9e', SCARPE = '#23262d', CALZE = '#f4f4f0', TRATTO = '#1a1d24', LAVORA = '#e4322b', ALLUNGA = '#1fa58c';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''), tono = (h, q) => q <= .01 ? h : hex(rgb(h).map((v, i) => v + ([26, 34, 60][i] - v) * q));

  /* ---------- forme ---------- */
  const n1 = v => Math.round(v * 10) / 10;
  function involucro(c) { // contorno di un gruppo di cerchi [x, y, r]
    if (c.length === 1) { const [x, y, r] = c[0]; return `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0z`; }
    if (c.length === 2) { const [a, b] = c, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d <= Math.abs(a[2] - b[2]) + .05) return involucro([a[2] > b[2] ? a : b]); const t = Math.atan2(dy, dx), q = Math.acos((a[2] - b[2]) / d), P = (o, an) => n1(o[0] + o[2] * Math.cos(an)) + ' ' + n1(o[1] + o[2] * Math.sin(an)), ra = n1(a[2]), rb = n1(b[2]); return `M${P(a, t + q)}A${ra} ${ra} 0 ${a[2] >= b[2] ? 1 : 0} 1 ${P(a, t - q)}L${P(b, t - q)}A${rb} ${rb} 0 ${b[2] > a[2] ? 1 : 0} 1 ${P(b, t + q)}z`; }
    const pt = []; for (const [x, y, r] of c) for (let i = 0; i < 20; i++) pt.push([x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]);
    pt.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), mezzo = l => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return 'M' + mezzo(pt).concat(mezzo(pt.slice().reverse())).map(q => n1(q[0]) + ' ' + n1(q[1])).join('L') + 'z';
  }
  function camera(gi, su) { const a = gi * RAD, p = su * RAD, c = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], r = [Math.cos(a), 0, -Math.sin(a)], u = [-Math.sin(a) * Math.sin(p), Math.cos(p), -Math.cos(a) * Math.sin(p)]; return { c, p: v => [dot(v, r), -dot(v, u)], su: Math.sin(p) }; }

  /* ---------- oggetti ---------- */
  const scatola = (a, b, col, nome) => ({ sc: 1, a, b, col, nome });
  const COSE = {
    sedia: (x = 0, z = 0, verso = 1) => { const q = [], l = '#c98a45', s = '#a86c2e', G = 21, y = 46; for (const i of [-1, 1]) for (const j of [-1, 1]) q.push(scatola([x + i * 18 - 1.8, 0, z + j * 18 - 1.8], [x + i * 18 + 1.8, y - 4, z + j * 18 + 1.8], s)); q.push(scatola([x - G, y - 4, z - G], [x + G, y, z + G], l)); const xs = x - verso * 19; for (const j of [-1, 1]) q.push(scatola([xs - 1.6, y, z + j * 18 - 1.8], [xs + 1.6, 92, z + j * 18 + 1.8], s)); q.push(scatola([xs - 1.8, 74, z - G], [xs + 1.8, 94, z + G], l)); return q; },
    muro: (x, verso = -1, z0 = -62, z1 = 62) => [{ ...scatola([verso < 0 ? x : x - 7, 0, z0], [verso < 0 ? x + 7 : x, 196, z1], '#cfd8dc'), muro: 1 }],
    telefono: x => [scatola([x - 8, 0, -4], [x + 8, 1.4, 4], '#2b2f3a'), scatola([x - 6.6, 1.4, -3.4], [x + 6.6, 1.6, 3.4], '#9fe3ff')],
    gradino: (x, larga = 34) => [scatola([x, 0, -34], [x + larga, 17, 34], '#b9824a')]
  };
  const scura = (h, q) => hex(rgb(h).map(v => v * (1 - q)));
  function facce(o, K) {
    const { a, b } = o, F = [[X, [[b[0], a[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [b[0], a[1], b[2]]], .1], [per(X, -1), [[a[0], a[1], a[2]], [a[0], b[1], a[2]], [a[0], b[1], b[2]], [a[0], a[1], b[2]]], .1], [Y, [[a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]], 0], [Z, [[a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]], .22], [per(Z, -1), [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]]], .22]];
    return F.filter(f => dot(f[0], K.c) > .01).map(([, v, q]) => `<path d="M${v.map(p => K.p(p).map(n1).join(' ')).join('L')}z" fill="${scura(o.col, q)}" stroke="${scura(o.col, .5)}" stroke-width=".8" stroke-linejoin="round"/>`).join('');
  }

  /* ---------- muscoli: dove stanno, come gruppi di sfere ---------- */
  function muscolo(n, S) {
    const r = [], due = f => { f('D', 1); f('S', -1); }, { B, C, M } = S;
    switch (n) {
      case 'quadricipiti': due(k => { const g = S['g' + k], p = (t, o, q) => [add(mesc(g.A, g.M, t), g.n1, o), q]; r.push([[p(.24, 4.6, 6.3), p(.62, 3.6, 5.6), p(.86, 2.4, 4.4)], per(g.n1, 1), 'g' + k + '1']); }); break;
      case 'femorali': due(k => { const g = S['g' + k], p = (t, o, q) => [add(mesc(g.A, g.M, t), g.n1, -o), q]; r.push([[p(.3, 4, 6), p(.62, 3.2, 5.3), p(.88, 2, 4)], per(g.n1, -1), 'g' + k + '1']); }); break;
      case 'adduttori': due((k, s) => { const g = S['g' + k], e = per(B.s, -s), p = (t, o, q) => [add(mesc(g.A, g.M, t), e, o), q]; r.push([[p(.16, 3, 5.4), p(.55, 3, 5)], e, 'g' + k + '1']); }); break;
      case 'glutei': due((k, s) => { const c = add(add(S.bac, B.f, -5.6), B.s, s * 7); r.push([[[add(c, B.u, 1), 7.6], [add(c, B.u, -4), 6.8]], add(per(B.f, -1), B.s, s * .3), 'bac', 'g' + k + '1']); }); break;
      case 'fianchi': due((k, s) => { const g = S['g' + k]; r.push([[[add(add(S.bac, B.s, s * 13), B.u, 5), 4.6], [add(add(g.A, B.s, s * 5.6), B.u, -4), 4.6]], per(B.s, s), 'g' + k + '1', 'bac']); }); break;
      case 'anca': due((k, s) => { const g = S['g' + k]; r.push([[[add(add(S.bac, add(per(B.s, s * 7), B.u, 6)), B.f, 6), 4], [add(mesc(g.A, g.M, .22), g.n1, 6), 4.4]], B.f, 'g' + k + '1', 'bac']); }); break;
      case 'polpacci': due(k => { const g = S['g' + k], p = (t, o, q) => [add(mesc(g.M, g.F, t), g.n2, -o), q]; r.push([[p(.14, 3, 4.2), p(.34, 3.4, 4.9), p(.62, 1.6, 3.5)], per(g.n2, -1), 'g' + k + '2']); }); break;
      case 'tibiali': due(k => { const g = S['g' + k], p = (t, o, q) => [add(mesc(g.M, g.F, t), g.n2, o), q]; r.push([[p(.2, 2.4, 3.8), p(.7, 1.6, 3.2)], g.n2, 'g' + k + '2']); }); break;
      case 'petto': due((k, s) => { const c = add(add(S.petto, C.u, 13), C.f, 6.4); r.push([[[add(c, C.s, s * 5.5), 5.6], [add(add(c, C.s, s * 12), C.u, 3), 4.4]], C.f, 'petto']); }); break;
      case 'spalle': due((k, s) => { const a = S['b' + k]; r.push([[[add(a.A, C.s, s * 1.4), 6.7], [add(mesc(a.A, a.M, .3), C.s, s * .8), 5.4]], per(C.s, s), 'b' + k + '1', 1]); }); break;
      case 'tricipiti': due(k => { const a = S['b' + k], p = (t, o, q) => [add(mesc(a.A, a.M, t), a.n1, -o), q]; r.push([[p(.3, 2.8, 4.4), p(.8, 1.8, 3.5)], per(a.n1, -1), 'b' + k + '1']); }); break;
      case 'bicipiti': due(k => { const a = S['b' + k], p = (t, o, q) => [add(mesc(a.A, a.M, t), a.n1, o), q]; r.push([[p(.36, 2.8, 4.4), p(.82, 1.8, 3.6)], a.n1, 'b' + k + '1']); }); break;
      case 'schiena': due((k, s) => { const c = add(S.petto, C.f, -6); r.push([[[add(add(c, C.s, s * 7), C.u, 3), 5.2], [add(add(c, C.s, s * 11), C.u, 13), 5]], per(C.f, -1), 'petto']); }); break;
      case 'scapole': r.push([[[add(add(S.petto, C.f, -6.4), C.u, 19), 5], [add(add(add(S.petto, C.f, -6.4), C.u, 14), C.s, 8), 4.4], [add(add(add(S.petto, C.f, -6.4), C.u, 14), C.s, -8), 4.4]], per(C.f, -1), 'petto']); break;
      case 'lombari': r.push([[[add(add(S.bac, B.u, 8), B.f, -5.2), 4.6], [add(add(S.petto, C.u, 0), M.f, -5.2), 4.8]], per(M.f, -1), 'vita', 'petto']); break;
      case 'addome': r.push([[[add(add(S.bac, B.u, 5), B.f, 5.6), 4.6], [add(S.vita, M.f, 5), 5.2], [add(add(S.petto, C.u, 4), C.f, 5.6), 5]], M.f, 'vita', 'petto', 'bac']); break;
      case 'obliqui': due((k, s) => r.push([[[add(add(S.bac, B.u, 8), B.s, s * 9.6), 4], [add(add(S.petto, C.u, 2), C.s, s * 10.6), 4.4]], per(M.s, s), 'vita', 'petto', 'bac'])); break;
      case 'collo': due((k, s) => r.push([[[add(add(S.collo, C.u, -1), C.s, s * 8), 3], [add(S.testa, add(per(S.H.u, -9), S.H.s, s * 4)), 3.2]], per(C.s, s), 'collo', 'petto'])); break;
    }
    return r;
  }

  /* ---------- la figura intera: elenco di pezzi, ordinati da dietro a davanti ---------- */
  function pezzi(S, K, o) {
    const T = TIPI[o.tipo] || TIPI[0], L = [], prof = v => dot(v, K.c), d0 = prof(S.petto) * .5 + prof(S.bac) * .5, H = S.H, C = S.C, B = S.B;
    const pz = (id, sf, col, altro = {}) => { const m = sf.reduce((a, s) => add(a, s[0], 1 / sf.length), [0, 0, 0]); const q = altro.osso ? Math.max(0, Math.min(.27, (d0 - prof(altro.osso) - 3) / 45)) : 0; L.push({ id, sf, m, col: tono(col, q), ...altro }); };
    for (const [k, s] of [['D', 1], ['S', -1]]) {
      const g = S['g' + k], a = S['b' + k], osso = mesc(g.A, g.F, .5), ob = mesc(a.A, a.F, .5), cav = g.F, tal = add(add(cav, g.fd, -4), g.fu, -3.5), pia = add(add(cav, g.fd, 12), g.fu, -4), pol = add(mesc(g.M, g.F, .3), g.n2, -1.5);
      pz('g' + k + '1', [[g.A, 9.4], [mesc(g.A, g.M, .45), 8.2], [g.M, 6]], T.pelle, { osso, giunto: [g.M, 5.4] });
      pz('pant' + k, [[g.A, 10.2], [mesc(g.A, g.M, .56), 9.2]], PANT, { osso, dopo: 'g' + k + '1' });
      pz('g' + k + '2', [[g.M, 5.9], [pol, 6.1], [g.F, 3.7]], T.pelle, { osso, giunto: [g.M, 5.3] });
      pz('calza' + k, [[mesc(g.M, g.F, .74), 4.6], [g.F, 4.5]], CALZE, { osso, dopo: 'g' + k + '2' });
      pz('scarpa' + k, [[add(cav, g.fu, -.6), 4.6], [tal, 4.5], [pia, 4], [add(pia, g.dita), 3]], SCARPE, { osso: null, piede: 1 });
      pz('b' + k + '1', [[a.A, 6], [mesc(a.A, a.M, .45), 5.3], [a.M, 4.3]], T.pelle, { osso: ob, giunto: [a.M, 3.8] });
      pz('manica' + k, [[a.A, 7], [mesc(a.A, a.M, .5), 6.2]], T.maglia, { osso: ob, dopo: 'b' + k + '1' });
      const h = a.h, lat = uni([h[1] * a.d2[2] - h[2] * a.d2[1] + .001, h[2] * a.d2[0] - h[0] * a.d2[2], h[0] * a.d2[1] - h[1] * a.d2[0]]);
      pz('b' + k + '2', [[a.M, 4.2], [mesc(a.M, a.F, .3), 4.5], [a.F, 3]], T.pelle, { osso: ob, giunto: [a.M, 3.7] });
      pz('mano' + k, a.pugno > .5 ? [[a.F, 3], [add(a.F, h, 4.5), 4.6]] : [[a.F, 3], [add(a.F, h, 5), 4], [add(a.F, h, 11.5), 2.5]], T.pelle, { osso: ob, giunto: [a.F, 2.6] });
      void lat;
    }
    pz('petto', [[add(add(S.petto, C.s, 7), C.u, 3), 9.6], [add(add(S.petto, C.s, -7), C.u, 3), 9.6], [add(add(S.petto, C.s, 8), C.u, 13), 10], [add(add(S.petto, C.s, -8), C.u, 13), 10], [add(add(S.collo, C.s, 13), C.u, -4), 6.6], [add(add(S.collo, C.s, -13), C.u, -4), 6.6], [add(S.collo, C.u, -1), 5.5]], T.maglia, { osso: null });
    pz('vita', [[add(S.vita, S.M.s, 5.5), 9], [add(S.vita, S.M.s, -5.5), 9], [add(add(S.petto, S.C.s, 6), C.u, 1), 9.3], [add(add(S.petto, S.C.s, -6), C.u, 1), 9.3]], T.maglia, { giunto: [add(S.petto, C.u, 1), 9.6, 7] });
    pz('bac', [[add(add(S.bac, B.s, 7), B.u, 8), 8.8], [add(add(S.bac, B.s, -7), B.u, 8), 8.8], [add(add(S.bac, B.s, 7), B.f, -1.2), 9.8], [add(add(S.bac, B.s, -7), B.f, -1.2), 9.8]], PANT);
    pz('collo', [[add(S.collo, C.u, 0), 5], [add(S.testa, H.u, -8), 4.8]], T.pelle);
    const te = S.testa, volto = [[add(add(te, H.f, 2), H.u, .5), 9.4], [add(add(te, H.f, 3.4), H.u, -5.5), 6.6]];
    pz('testa', [[te, 11]], T.pelle, { testa: 1, volto, sfera: 1 });
    return L;
  }
  function testaSvg(S, K, T, w) {
    const H = S.H, te = S.testa, P = s => [...K.p(s[0]), s[1]], fr = dot(H.f, K.c), st = `stroke="${TRATTO}" stroke-width="${w}" stroke-linejoin="round"`, cap = [[add(add(te, H.f, -1.8), H.u, 1.8), 10.9], [add(add(te, H.f, -3.6), H.u, -3), 8.6]], viso = [[add(add(te, H.f, 1.8), H.u, -.4), 9.6], [add(add(te, H.f, 3), H.u, -6), 6.6]], ciuffo = [[add(add(te, H.f, 3), H.u, 7.6), 5.4], [add(add(te, H.f, -4), H.u, 7), 6.6]];
    const h = (sf, c) => `<path d="${involucro(sf.map(P))}" fill="${c}" ${st}/>`; let s = '';
    const nas = add(add(te, H.f, 11.8), H.u, -2), coda = T.lungo ? h([[add(add(te, H.f, -11), H.u, 3), 4], [add(add(te, H.f, -16), H.u, -4), 3.6], [add(add(te, H.f, -15), H.u, -11), 2]], T.capelli) : '', naso = h([[nas, 2]], T.pelle);
    const orec = k => { const n = per(H.s, k); return dot(n, K.c) > -.12 ? h([[add(add(add(te, n, 9.8), H.f, -1), H.u, -2.4), 2.5]], T.pelle) : ''; };
    if (fr >= -.18) { s += (fr > 0 ? coda : '') + h(cap, T.capelli) + (fr < .5 ? naso : '') + h(viso, T.pelle) + h(ciuffo, T.capelli); if (fr <= 0) s += coda; }
    else s += h(viso, T.pelle) + h(cap, T.capelli) + h(ciuffo, T.capelli) + coda;
    s += orec(1) + orec(-1);
    if (fr > -.1) for (const k of [1, -1]) { const n = uni(add(per(H.f, .92), H.s, k * .42)); if (dot(n, K.c) > .16) { const [x, y] = K.p(add(add(te, n, 10.4), H.u, -.6)); s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="1.35" fill="${TRATTO}"/>`; } }
    if (fr >= .5) { const [x, y] = K.p(nas); s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="1.7" fill="${scura(T.pelle, .18)}"/>`; }
    if (fr > .25) { const q = [-3, 0, 3].map((z, i) => K.p(add(add(add(te, H.f, 9.4), H.s, z), H.u, i === 1 ? -7.4 : -6.4))); s += `<path d="M${q[0].map(n1).join(' ')}Q${q[1].map(n1).join(' ')} ${q[2].map(n1).join(' ')}" fill="none" stroke="${TRATTO}" stroke-width="1.1" stroke-linecap="round"/>`; }
    return s;
  }

  const scat = sf => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const [p, r] of sf) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i] - r); b[i] = Math.max(b[i], p[i] + r); } return [a, b]; };
  /* chi sta davanti: con un oggetto squadrato decide il lato che li separa, tra due parti del corpo la profondità */
  function ordina(L, K) {
    const n = L.length, dopo = L.map(() => []), gr = new Array(n).fill(0), prof = L.map(x => dot(x.m, K.c));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = L[i], q = L[j]; if (!p.sc && !q.sc) continue; let best = -1e9, seg = 0;
      for (let k = 0; k < 3; k++) { const g1 = p.bb[0][k] - q.bb[1][k], g2 = q.bb[0][k] - p.bb[1][k]; if (Math.abs(K.c[k]) < .04) { if (Math.max(g1, g2) > 0) { /* separati ma di taglio: non si coprono */ } continue; } if (g1 > best) { best = g1; seg = Math.sign(K.c[k]); } if (g2 > best) { best = g2; seg = -Math.sign(K.c[k]); } }
      if (best < -7) seg = Math.sign(prof[i] - prof[j]); if (!seg) continue; if (seg > 0) { dopo[j].push(i); gr[i]++; } else { dopo[i].push(j); gr[j]++; }
    }
    const lib = [], fatto = new Array(n).fill(false), out = []; for (let i = 0; i < n; i++) if (!gr[i]) lib.push(i);
    while (out.length < n) { if (!lib.length) { let b = -1; for (let i = 0; i < n; i++) if (!fatto[i] && (b < 0 || prof[i] < prof[b])) b = i; lib.push(b); } let b = 0; for (let i = 1; i < lib.length; i++) if (prof[lib[i]] < prof[lib[b]]) b = i; const i = lib.splice(b, 1)[0]; if (fatto[i]) continue; fatto[i] = true; out.push(L[i]); for (const j of dopo[i]) if (--gr[j] === 0 && !fatto[j]) lib.push(j); }
    return out;
  }

  /* disegna una posa. o: camera, cose, muscoli {lavora, allunga}, tipo, tratto, tappeto */
  function disegna(p, o) {
    const S = scheletro(p), K = o.K, T = TIPI[o.tipo] || TIPI[0], w = o.tratto || 1.3, P = s => [...K.p(s[0]), s[1]]; let L = pezzi(S, K, o); const per_id = Object.fromEntries(L.map(x => [x.id, x]));
    // strati: pantaloni, maniche, calze e muscoli seguono il pezzo su cui stanno
    for (const x of L) if (x.dopo) (per_id[x.dopo].sopra ||= []).push(x); const mu = [];
    for (const [tipo, l] of [[ALLUNGA, (o.muscoli || {}).allunga || []], [LAVORA, (o.muscoli || {}).lavora || []]]) for (const nome0 of l) { const [nome, lato] = nome0.split(':'); muscolo(nome, S).forEach((q, i) => { if (lato && (lato === 'D') !== (i === 0)) return; mu.push({ sf: q[0], v: q[1], col: tipo, su: q.slice(2).filter(x => typeof x === 'string'), sempre: q.includes(1) }); }); }
    for (const m of mu) { const vede = dot(uni(m.v), K.c) > -.22; m.vede = vede || m.sempre; const c = m.su.map(i => per_id[i]); const host = m.vede ? c.slice().sort((a, b) => dot(b.m, K.c) - dot(a.m, K.c))[0] : c[0]; (m.vede ? (host.muscoli ||= []) : (host.sotto ||= [])).push(m); }
    L = L.filter(x => !x.dopo);
    for (const c of o.cose || []) { const m = mesc(c.a, c.b, .5); L.push({ ...c, m, bb: [c.a, c.b] }); }
    if (p.mani) { } for (const t of o.tenere || []) L.push(...tieni(t, S));
    L.forEach(x => { if (!x.bb) x.bb = scat(x.sf); });
    const forma = (sf, c, st) => `<path d="${involucro(sf.map(P))}" fill="${c}"${st ? ` stroke="${TRATTO}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`; let s = '';
    const musc = m => `<path d="${involucro(m.sf.map(P))}" fill="${m.col}" stroke="${scura(m.col, .35)}" stroke-width="${w * .7}"/>`;
    // il busto è un corpo solo: petto, vita e bacino si disegnano insieme, uno sull'altro
    const tr = L.filter(x => ['petto', 'vita', 'bac'].includes(x.id)); L = L.filter(x => !tr.includes(x)); { const sf = tr.flatMap(x => x.sf), m = mesc(S.bac, S.petto, .62); L.push({ id: 'busto', m, bb: scat(sf), tr }); }
    for (const x of ordina(L, K)) {
      if (x.sc) { s += facce(x, K); continue; }
      if (x.id === 'busto') { const [pe, vi, ba] = ['petto', 'vita', 'bac'].map(i => tr.find(q => q.id === i)); for (const q of tr) for (const m of q.sotto || []) s += musc(m); s += forma(pe.sf, 'none', 1) + forma(vi.sf, 'none', 1) + forma(ba.sf, ba.col, 1) + forma(vi.sf, vi.col) + forma(pe.sf, pe.col); const cint = involucro([[...K.p(add(add(S.bac, S.B.s, 7), S.B.u, 10)), 8.6], [...K.p(add(add(S.bac, S.B.s, -7), S.B.u, 10)), 8.6]]); void cint; for (const q of [ba, vi, pe]) for (const m of q.muscoli || []) s += musc(m); continue; }
      if (x.testa) { s += testaSvg(S, K, T, w); continue; }
      if (x.linea) { s += x.svg(K, w); continue; }
      for (const m of x.sotto || []) s += musc(m); s += forma(x.sf, x.col, 1); if (x.giunto) s += `<circle cx="${n1(K.p(x.giunto[0])[0])}" cy="${n1(K.p(x.giunto[0])[1])}" r="${x.giunto[1]}" fill="${x.col}"/>`;
      for (const q of x.sopra || []) s += forma(q.sf, q.col, 1); for (const m of x.muscoli || []) s += musc(m);
    }
    return { svg: s, S };
  }
  /* cose tenute in mano */
  function tieni(t, S) {
    if (t === 'bottiglie' || t === 'bottigliaD' || t === 'bottigliaS') return ['D', 'S'].filter(k => t === 'bottiglie' || t.endsWith(k)).map(k => { const a = S['b' + k], c = add(a.F, a.h, 4.5), as = a.presa ? a.n2 : asse(a), q = [[add(c, as, -8), 3.6], [add(c, as, 7), 3.6]]; return { id: 'bot', m: add(c, a.h, 1.2), sf: q, col: '#58b6e8', sopra: [{ sf: [[add(c, as, 9), 1.8], [add(c, as, 13), 1.7]], col: '#f4f4f0' }] }; });
    if (t === 'bottigliaDue') { const c = add(mesc(S.manoD, S.manoS, .5), uni(add(S.bD.h, S.bS.h)), 5), v = uni(add(S.bD.d2, S.bS.d2)); return [{ id: 'bot', m: c, sf: [[add(c, v, -5), 4], [add(c, v, 11), 4]], col: '#58b6e8', sopra: [{ sf: [[add(c, v, 13), 2], [add(c, v, 17), 1.8]], col: '#f4f4f0' }] }]; }
    if (t === 'telo') { const a = add(S.manoD, S.bD.h, 4.5), b = add(S.manoS, S.bS.h, 4.5); return [{ id: 'telo', m: mesc(a, b, .5), sf: [[a, 3], [b, 3]], col: '#ffcf1a' }]; }
    if (t === 'teloPiede') { const g = S.gD.F[1] > S.gS.F[1] ? S.gD : S.gS, pia = add(add(g.F, g.fd, 11), g.fu, -8); return ['D', 'S'].map(k => { const a = add(S['mano' + k], S['b' + k].h, 4.5), e = add(pia, S.B.s, k === 'D' ? 3 : -3); return { id: 'telo', m: mesc(a, e, .5), sf: [[a, 1.6], [e, 1.6]], col: '#ffcf1a' }; }); }
    return [];
  }
  function asse(a) { const v = [a.h[1] * a.n2[2] - a.h[2] * a.n2[1], a.h[2] * a.n2[0] - a.h[0] * a.n2[2], a.h[0] * a.n2[1] - a.h[1] * a.n2[0]]; return len(v) < .1 ? Z : uni(v); }

  /* pavimento: tappetino e ombra */
  function terra(S, K, o) {
    const m = o.tappeto || [-60, 60], zz = o.tapz || [-34, 34], q = [[m[0], 0, zz[0]], [m[1], 0, zz[0]], [m[1], 0, zz[1]], [m[0], 0, zz[1]]].map(K.p), f = `<path d="M${q.map(p => p.map(n1).join(' ')).join('L')}z" fill="${o.colTappeto || '#7cc4d8'}" stroke="${o.colTappeto2 || '#5fa9be'}" stroke-width="1.2" stroke-linejoin="round"/>`, pt = [[S.bac, 15], [S.petto, 14], [S.testa, 9], [S.ginD, 7], [S.ginS, 7], [S.piedeD, 9], [S.piedeS, 9], [S.manoD, 6], [S.manoS, 6], [S.gomD, 5], [S.gomS, 5]].filter(([p], i) => p[1] < 46 || i < 2 || (p[0] > m[0] && p[0] < m[1] && p[2] > zz[0] && p[2] < zz[1]));
    return f + '<g fill="#17324a" opacity=".2">' + `<path d="${pt.map(([p, r]) => { const [x, y] = K.p([p[0], 0, p[2]]), k = Math.max(.45, 1 - p[1] / 170), a = n1(r * k), b = n1(Math.max(1, r * k * K.su)); return `M${n1(x - a)} ${n1(y)}a${a} ${b} 0 1 0 ${n1(2 * a)} 0a${a} ${b} 0 1 0 ${n1(-2 * a)} 0`; }).join('')}"/></g>`;
  }

  /* freccia del movimento: segue la strada vera del punto indicato tra una posa e l'altra */
  function freccia(a, b, punto, K, centro) {
    const l = Array.from({ length: 9 }, (_, i) => scheletro(tra(a, b, i / 8))).map(S => ({ q: K.p(S[punto]), c: K.p(mesc(S.bac, S.petto, .5)) })); let lung = 0; for (let i = 1; i < 9; i++) lung += Math.hypot(l[i].q[0] - l[i - 1].q[0], l[i].q[1] - l[i - 1].q[1]); if (lung < 4) return '';
    const A = l[0].q, Zf = l[8].q, nx = -(Zf[1] - A[1]), ny = Zf[0] - A[0], d = Math.hypot(nx, ny) || 1, c = l[4].c, mm = l[4].q, vs = ((mm[0] - c[0]) * nx + (mm[1] - c[1]) * ny) >= 0 ? 1 : -1, sc = centro ?? 15, largo = lung < 17 ? 17 / lung : 1, fisso = Array.isArray(centro) ? centro : [nx / d * vs * sc, ny / d * vs * sc], pt = l.map(p => [A[0] + (p.q[0] - A[0]) * largo + fisso[0], A[1] + (p.q[1] - A[1]) * largo + fisso[1]]), n = pt.length - 1; let e = pt[n], pr = pt[n - 2], v = Math.hypot(e[0] - pr[0], e[1] - pr[1]) || 1, ux = (e[0] - pr[0]) / v, uy = (e[1] - pr[1]) / v;
    const k = 5.5, dd = 'M' + pt.slice(0, n).map(q => n1(q[0]) + ' ' + n1(q[1])).join('L') + `L${n1(e[0] - ux * 4)} ${n1(e[1] - uy * 4)}`, tip = `M${n1(e[0] + ux * 4)} ${n1(e[1] + uy * 4)}L${n1(e[0] - ux * 6 - uy * k)} ${n1(e[1] - uy * 6 + ux * k)}L${n1(e[0] - ux * 6 + uy * k)} ${n1(e[1] - uy * 6 - ux * k)}z`;
    return { svg: `<g class="freccia"><path d="${dd}" fill="none" stroke="#fff" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${tip}" fill="#0a5bd3" stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/><path d="${dd}" fill="none" stroke="#0a5bd3" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`, pt };
  }

  /* riquadro che contiene tutte le posizioni */
  function riquadro(e, K, m = 7) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const metti = (p, r) => { const [x, y] = K.p(p); x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    for (const p of e.p) { const S = scheletro(p); for (const c of ['testa', 'manoD', 'manoS', 'piedeD', 'piedeS', 'gomD', 'gomS', 'ginD', 'ginS', 'bac', 'petto']) metti(S[c], c === 'testa' ? 14 : c.startsWith('mano') || c.startsWith('piede') ? 15 : 11); }
    for (const c of cose(e)) if (!c.muro) for (const a of [c.a, c.b]) for (const b of [c.a, c.b]) for (const d of [c.a, c.b]) metti([a[0], b[1], d[2]], 2); for (const f of e.fr || []) e.p.slice(0, -1).forEach((p, i) => { const [n, d] = Array.isArray(f) ? f : [f], w = freccia(p, e.p[i + 1], n, K, d); if (w) for (const [x, y] of w.pt) { x0 = Math.min(x0, x - 7); x1 = Math.max(x1, x + 7); y0 = Math.min(y0, y - 7); y1 = Math.max(y1, y + 7); } }); const t = tappeto(e); for (const x of t) for (const z of e.tapz || [-34, 34]) metti([x, 0, z], 1);
    return [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m].map(n1);
  }
  const cose = e => (e.cose || []).flatMap(([n, ...a]) => COSE[n](...a));
  function tappeto(e) { if (e.tap) return e.tap; let a = 1e9, b = -1e9; for (const p of e.p) { const S = scheletro(p); for (const c of ['testa', 'manoD', 'manoS', 'piedeD', 'piedeS', 'ginD', 'ginS', 'bac']) if (S[c][1] < 60 || c === 'bac') { a = Math.min(a, S[c][0]); b = Math.max(b, S[c][0]); } } return [a - 26, b + 30]; }
  const cam = (e, giro) => camera((e.v || [28])[0] + (giro || 0), (e.v || [])[1] ?? 11);

  /* disegno fermo di una posizione. i = numero della posizione */
  function ferma(e, i = 0, o = {}) {
    const K = cam(e, o.giro), p = o.specchio ? e.p.map(specchia) : e.p, vb = o.vb || riquadro({ ...e, p }, K), q = p[Math.min(i, p.length - 1)], D = disegna(q, { K, cose: cose(e), tenere: e.tenere, muscoli: o.muscoli === false ? null : { lavora: e.m, allunga: e.ma }, tipo: o.tipo, tratto: o.tratto }); let fr = '';
    if (o.frecce !== false && e.fr) { const j = i + 1 < p.length ? i + 1 : o.ritorno ? 0 : -1; if (j >= 0) for (const f of e.fr) { const [n, dist] = Array.isArray(f) ? f : [f]; const x = freccia(q, p[j], o.specchio ? cambia(n) : n, K, dist); if (x) fr += x.svg; } }
    return { vb, svg: terra(D.S, K, { ...e, tappeto: tappeto(e) }) + D.svg + fr, S: D.S };
  }
  const svg = (e, i, o = {}) => { const f = ferma(e, i, o); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f.vb.join(' ')}" class="omino ${o.c || ''}" aria-hidden="true" focusable="false">${f.svg}</svg>`; };

  /* tempi: ogni posizione dura «ferma» secondi, poi ci si muove. Restituisce posa e numero della posizione */
  const morbido = x => x * x * (3 - 2 * x);
  function alTempo(e, t, sp) {
    const p = sp ? e.p.map(specchia) : e.p, n = p.length, mv = i => (e.mv || [])[i] ?? 1.3, fm = i => (e.fm || [])[i] ?? .35; if (n === 1) return { p: p[0], i: 0 };
    if (e.tieni) { let s = t; for (let i = 0; i < n - 1; i++) { if (s < fm(i)) return { p: p[i], i }; s -= fm(i); if (s < mv(i)) return { p: tra(p[i], p[i + 1], morbido(s / mv(i))), i: i + (s > mv(i) / 2 ? 1 : 0), a: i }; s -= mv(i); } return { p: p[n - 1], i: n - 1, fermo: s }; }
    let g = 0; for (let i = 0; i < n; i++) g += fm(i) + mv(i); let s = t % g; for (let i = 0; i < n; i++) { if (s < fm(i)) return { p: p[i], i, giro: Math.floor(t / g) }; s -= fm(i); if (s < mv(i)) return { p: tra(p[i], p[(i + 1) % n], morbido(s / mv(i))), i: s > mv(i) / 2 ? (i + 1) % n : i, giro: Math.floor(t / g) }; s -= mv(i); } return { p: p[0], i: 0, giro: 0 };
  }
  const durata = e => e.p.reduce((s, _, i) => s + ((e.fm || [])[i] ?? .35) + ((e.mv || [])[i] ?? 1.3), 0);

  /* figura viva dentro un <svg>: gira col dito, si ferma, va a una posizione */
  function viva(nodo, e, o = {}) {
    let giro = 0, t = o.da || 0, ultimo = 0, va = o.ferma ? false : true, fine = false, ultimaPos = -1, specchio = !!o.specchio, posa = 0, largo = false, vel = o.vel || 1;
    const C = cose(e), base = () => { const l = largo ? [0, 45, 90, 135, 180, 225, 270, 315].map(g => riquadro(e, cam(e, g))) : [riquadro(specchio ? { ...e, p: e.p.map(specchia) } : e, cam(e))]; const x0 = Math.min(...l.map(b => b[0])), y0 = Math.min(...l.map(b => b[1])), x1 = Math.max(...l.map(b => b[0] + b[2])), y1 = Math.max(...l.map(b => b[1] + b[3])); return [x0, y0, x1 - x0, y1 - y0]; };
    let tp = tappeto(e); const vb = () => nodo.setAttribute('viewBox', base().map(n1).join(' ')); vb();
    const mostra = (p, i, fr) => { const K = cam(e, giro), D = disegna(p, { K, cose: C, tenere: e.tenere, muscoli: { lavora: specchio ? (e.m || []).map(cambiaM) : e.m, allunga: specchio ? (e.ma || []).map(cambiaM) : e.ma }, tipo: o.tipo }); let f = ''; if (fr) { const q = specchio ? e.p.map(specchia) : e.p, j = i + 1 < q.length ? i + 1 : e.tieni ? -1 : 0; if (j >= 0 && e.fr) for (const y of e.fr) { const [n, d] = Array.isArray(y) ? y : [y], x = freccia(q[i], q[j], specchio ? cambia(n) : n, K, d); if (x) f += x.svg; } } nodo.innerHTML = terra(D.S, K, { ...e, tappeto: tp }) + D.svg + f; if (i !== ultimaPos) { ultimaPos = i; o.posizione && o.posizione(i); } };
    const passo = ora => { if (fine) return; if (!nodo.isConnected && ultimo) { fine = true; return; } const d = ultimo ? Math.min(.1, (ora - ultimo) / 1000) : 0; if (va) { if (d >= .028 || !ultimo) { ultimo = ora; t += d * vel; const q = alTempo(e, t, specchio); let p = q.p; if (q.fermo) p = { ...p, c: [(p.c || [0])[0] + Math.sin(q.fermo * 1.5) * .8, (p.c || [])[1] || 0, (p.c || [])[2] || 0] }; mostra(p, q.i); } } else ultimo = ora; requestAnimationFrame(passo); };
    const fermo = i => { va = false; posa = i; mostra((specchio ? e.p.map(specchia) : e.p)[i], i, true); };
    if (va) requestAnimationFrame(passo); else { fermo(o.posa || 0); requestAnimationFrame(passo); }
    if (o.gira !== false) { let x0 = null, g0 = 0; nodo.style.touchAction = 'pan-y'; nodo.addEventListener('pointerdown', v => { x0 = v.clientX; g0 = giro; try { nodo.setPointerCapture(v.pointerId); } catch { } }); nodo.addEventListener('pointermove', v => { if (x0 === null) return; const d = v.clientX - x0; if (Math.abs(d) < 5 && giro === g0) return; if (!largo) { largo = true; vb(); } giro = g0 - d * .7; if (!va) fermo(posa); }); const su = () => { x0 = null; }; nodo.addEventListener('pointerup', su); nodo.addEventListener('pointercancel', su); }
    return { ferma: fermo, vai: () => { va = true; ultimo = 0; }, pausa: () => { va = false; }, inMoto: () => va, gira: g => { if (!largo) { largo = true; vb(); } giro += g; if (!va) fermo(posa); }, dritta: () => { giro = 0; largo = false; vb(); if (!va) fermo(posa); }, lato: s => { specchio = s; vb(); if (!va) fermo(posa); }, chiudi: () => { fine = true; }, daCapo: () => { t = 0; } };
  }
  const cambiaM = m => /:[DS]$/.test(m) ? m.slice(0, -1) + (m.endsWith('D') ? 'S' : 'D') : m;

  /* controlli automatici: lunghezze, appoggi, pieghe */
  function controlla(e) {
    const guai = [], fermi = {}; e.p.forEach((_, i) => { const n = (i + 1) % e.p.length; for (const k of [0, .25, .5, .75]) { const S = scheletro(tra(e.p[i], e.p[n], k)), dove = i + (k ? '+' + k : ''); if (S.manca > .4) guai.push(dove + ' non arriva di ' + S.manca.toFixed(1));
      for (const s of ['D', 'S']) { const g = S['g' + s], b = S['b' + s], an = (a, c) => Math.acos(Math.max(-1, Math.min(1, dot(a, c)))) / RAD, ve = [[len(add(g.M, g.A, -1)), 44], [len(add(g.F, g.M, -1)), 42], [len(add(b.M, b.A, -1)), 30], [len(add(b.F, b.M, -1)), 27]]; ve.forEach(([a, c]) => { if (Math.abs(a - c) > .05) guai.push(dove + ' lunghezza ' + a.toFixed(1)); }); if (an(g.d1, g.d2) > 156) guai.push(dove + ' ginocchio ' + s + ' ' + an(g.d1, g.d2).toFixed(0)); if (an(b.d1, b.d2) > 152) guai.push(dove + ' gomito ' + s + ' ' + an(b.d1, b.d2).toFixed(0)); if (dot(g.d2, g.n1) > .02) guai.push(dove + ' ginocchio al contrario ' + s); if (dot(b.d2, b.n1) < -.02) guai.push(dove + ' gomito al contrario ' + s); const cav = an(g.fd, g.d2); if (cav > 179) guai.push(dove + ' caviglia ' + s + ' ' + cav.toFixed(0)); }
      const L = pezzi(S, camera(0, 0), {}); let min = 1e9, chi = ''; for (const x of L) for (const [c, r] of x.sf) if (c[1] - r < min) { min = c[1] - r; chi = x.id; } if (min < -1.6) guai.push(dove + ' sotto terra ' + min.toFixed(1) + ' ' + chi); if (min > 1.5 && !e.salto) guai.push(dove + ' per aria ' + min.toFixed(1)); } }); void fermi; return guai;
  }
  return { svg, ferma, viva, scheletro, tra, specchia, controlla, alTempo, durata, TIPI, LAVORA, ALLUNGA, camera, disegna, add };
})();

/* Gli esercizi di SportLab: per ognuno le posizioni (pose), da dove si guarda, i muscoli, le frecce e i tempi.
   v: da dove si guarda (gradi verso il davanti, altezza). m: muscoli che lavorano, ma: che si allungano. fr: punti con la freccia. fm e mv: secondi fermi e in movimento.
   tieni: si resta nell'ultima posizione. lati: si fa da una parte e poi dall'altra. carte: le posizioni da mostrare ferme. */
const POSE = (() => {
  const S = Figure.scheletro, spec = Figure.specchia, R = Math.PI / 180, cos = a => Math.cos(a * R), sin = a => Math.sin(a * R), con = (a, ...b) => Object.assign({}, a, ...b);
  const piedi = (x = -3, z = 10) => ({ k: [x, 0, z], d: 8 }), SU = { bac: [0, 93.4, 0], g: piedi(), b: { f: 2, a: 7, g: 10 } };
  /* corpo dritto dalla caviglia alle spalle, inclinato di th gradi dal pavimento, con le punte dei piedi a terra */
  const tavola = (th, al = 78, xp = 0) => { const cx = xp + 12 - 12 * cos(al) + 4 * sin(al), cy = 4 + 12 * sin(al) + 4 * cos(al); return { bac: [cx + 85.9 * cos(th), cy + 85.9 * sin(th), 0], r: [90 - th, 0, 0], g: { k: [xp, 0, 8], al, d: 0 } }; };
  const spallaDi = p => S(con(p, { b: { f: 0 } })).spallaD;
  /* caviglia in un punto scelto, con il tallone alzato di al */
  const piedeIn = (x, y, z, al = 0) => ({ k: [x - (12 - 12 * cos(al) + 4 * sin(al)), y - (4 + 12 * sin(al) + 4 * cos(al)), z], al });
  const inclina = (xc, a) => ({ bac: [xc + 85.8 * sin(a), 8 + 85.8 * cos(a), 0], r: [a, 0, 0] });
  const E = {};

  /* ---------- riscaldamento ---------- */
  { const A = con(SU, { gD: con(piedeIn(37, 52, 10, 15), { d: 0 }), gS: { k: [-3, 0, -10], d: 8, al: 0 }, bD: { f: -28, a: 8, g: 70 }, bS: { f: 48, a: 8, g: 80 } }); delete A.g; delete A.b; const P = con(SU, { gD: { k: [-3, 0, 10], d: 8, al: 0 }, gS: { k: [-3, 0, -10], d: 8, al: 0 }, bD: { f: 2, a: 8, g: 20 }, bS: { f: 2, a: 8, g: 20 } }); delete P.g; delete P.b;
    E.marcia = { v: [32], m: ['anca', 'quadricipiti'], p: [P, A, P, spec(A)], fr: [['ginD', 16]], fm: [.05, .15, .05, .15], mv: [.45, .45, .45, .45], carte: [0, 1] }; }
  E.apribraccia = { v: [68, 8], m: ['spalle'], p: [con(SU, { b: { f: 5, a: 8, g: 8 } }), con(SU, { b: { f: 5, a: 90, g: 4 } }), con(SU, { b: { f: 5, a: 168, g: 6 } }), con(SU, { b: { f: 5, a: 90, g: 4 } })], fr: [['manoD', 12], ['manoS', 12]], fm: [.3, 0, .4, 0], mv: [.9, .9, .9, .9], carte: [0, 1, 2] };
  { const P = { bac: [0, 93.4, 0], gD: { k: [-3, 0, 9], d: 8 }, gS: { k: [-3, 0, -9], d: 8 }, b: { f: 5, a: 10, g: 12 } }, A = con(P, { bac: [0, 90, 15], gD: { k: [-3, 0, 42], d: 14 }, b: { f: 5, a: 160, g: 14 } });
    E.passolato = { v: [72, 8], m: ['fianchi', 'spalle'], p: [P, A, P, spec(A)], fr: [['piedeD', [0, 14]], ['manoD', 12], ['manoS', 12]], fm: [.05, .15, .05, .15], mv: [.6, .6, .6, .6], carte: [0, 1] }; }
  { const P = { bac: [0, 92, 0], g: { k: [-3, 0, 8], d: 8, al: 0 }, b: { f: 5, a: 10, g: 12 } }, M = con(P, { bac: [0, 103, 0], g: { k: [-3, 7, 18], d: 10, al: 35 }, b: { f: 5, a: 85, g: 14 } }), A = con(P, { bac: [0, 86, 0], g: { k: [-3, 0, 34], d: 14, al: 0 }, b: { f: 5, a: 160, g: 14 } });
    E.saltelli = { v: [72, 8], salto: 1, m: ['polpacci', 'fianchi', 'spalle'], p: [P, M, A, M], fr: [['piedeD', 13], ['manoD', 12]], fm: [.08, 0, .08, 0], mv: [.24, .24, .24, .24], carte: [0, 1, 2] }; }

  /* ---------- gambe ---------- */
  const SQ = { bac: [-29, 50, 0], r: [44, 0, 0], c: [-4, 0, 0], t: [-28, 0, 0], g: { k: [-3, 0, 14], d: 16 }, b: { f: 128, a: 6, g: 6 } }, SQ0 = { bac: [0, 93, 0], r: [0, 0, 0], c: [0, 0, 0], t: [0, 0, 0], g: { k: [-3, 0, 14], d: 16 }, b: { f: 5, a: 8, g: 10 } };
  E.squat = { v: [30], m: ['quadricipiti', 'glutei'], p: [SQ0, SQ], fr: [['bac', [-34, 0]]], fm: [.4, .4], mv: [1.8, 1.3] };
  { const c = [['sedia', -30]], gg = { k: [9, 0, 11], d: 6 }, sedu = { bac: [-22, 56, 0], r: [2, 0, 0], t: [0, 0, 0], g: gg, b: { f: 62, a: 4, g: 20 } }, lean = con(sedu, { bac: [-20, 56, 0], r: [44, 0, 0], t: [-24, 0, 0], b: { f: 122, a: 4, g: 12 } }), st = con(sedu, { bac: [12, 93.4, 0], r: [0, 0, 0], b: { f: 30, a: 6, g: 14 } });
    E.alzata = { v: [34], cose: c, m: ['quadricipiti', 'glutei'], p: [sedu, lean, st, lean], fr: [['spallaD', 22]], fm: [.4, .1, .4, .1], mv: [.8, 1, 1.2, .8], carte: [0, 1, 2] }; }
  const SEDIAD = [['sedia', 56]], MANIS = { k: [37, 97.5, 15], dita: [.85, -.5, .05], polo: [-1, -1, .5] }, dietro = { bac: [0, 93.4, 0], r: [0, 0, 0], t: [0, 0, 0], g: { k: [-3, 0, 10], d: 6, al: 0 }, b: MANIS };
  E.minisquat = { v: [30], cose: SEDIAD, m: ['quadricipiti', 'glutei'], p: [dietro, con(dietro, { bac: [-16, 76, 0], r: [24, 0, 0], t: [-16, 0, 0] })], fr: [['bac', [-32, 0]]], fm: [.4, .4], mv: [1.4, 1.2] };
  E.polpacci = { v: [30], cose: SEDIAD, m: ['polpacci'], p: [dietro, con(dietro, { bac: [8.4, 98.8, 0], g: { k: [-3, 0, 10], d: 6, al: 44 } })], fr: [['piedeD', [-24, 4]]], fm: [.4, .8], mv: [1.1, 1.4] };
  { const P = con(dietro, { gD: { f: 0, a: 0, g: 3, p: 0 }, gS: { k: [-3, 0, -9], d: 6 } }); delete P.g; const A = con(P, { bac: [-2, 91.8, -3], r: [0, -2, 0], gD: { f: 0, a: 34, g: 3, p: 0 } });
    E.gambalato = { v: [-58, 9], cose: SEDIAD, lati: 1, m: ['fianchi:D'], p: [P, A], fr: [['piedeD', 14]], fm: [.4, .5], mv: [1.2, 1.4] };
    E.gambadietro = { v: [22], cose: SEDIAD, lati: 1, m: ['glutei:D', 'femorali:D'], p: [P, con(P, { bac: [1, 93.2, 0], r: [7, 0, 0], t: [-5, 0, 0], gD: { f: -24, a: 0, g: 9, p: -10 } })], fr: [['piedeD', 14]], fm: [.4, .8], mv: [1.2, 1.4] }; }
  { const P = { bac: [0, 93.4, 0], r: [0, 0, 0], gD: { k: [-3, 0, 9], d: 4, al: 0 }, gS: { k: [-3, 0, -9], d: 4, al: 0 }, bD: { f: 0, a: 9, g: 12 }, bS: { f: 0, a: 9, g: 12 } }, I = con(P, { bac: [-39, 55, 0], r: [8, 0, 0], gD: { k: [-94, 0, 9], d: 0, al: 66 }, bD: { f: 40, a: 8, g: 70 }, bS: { f: -14, a: 8, g: 70 } }), A = con(P, { bac: [49, 55, 0], r: [8, 0, 0], gD: { k: [86, 0, 9], d: 0, al: 0 }, gS: { k: [-6, 0, -9], d: 0, al: 66 }, bS: { f: 40, a: 8, g: 70 }, bD: { f: -14, a: 8, g: 70 } });
    E.affondodietro = { v: [28], m: ['quadricipiti:S', 'glutei:S'], p: [P, I], lati: 1, fr: [['piedeD', 15]], fm: [.35, .35], mv: [1.3, 1.2] };
    E.affondoavanti = { v: [28], m: ['quadricipiti:D', 'glutei:D'], p: [P, A], lati: 1, fr: [['piedeD', 15]], fm: [.35, .35], mv: [1.3, 1.2] }; }
  { const P = { bac: [0, 93.4, 0], r: [0, 0, 0], gD: { k: [-3, 0, 9], d: 4 }, gS: { k: [-3, 0, -9], d: 4, al: 0 }, b: { f: 0, a: 9, g: 12 } }, M = con(P, { bac: [12, 92.6, 0], r: [12, 0, 0], gD: { k: [30, 17, 9], d: 4 }, gS: { k: [-3, 0, -9], d: 4, al: 22 } }), A = con(P, { bac: [33, 110.4, 0], gD: { k: [30, 17, 9], d: 4 }, gS: { k: [30, 17, -9], d: 4, al: 0 } });
    E.gradino = { v: [26], cose: [['gradino', 16]], tap: [-34, 74], lati: 1, m: ['quadricipiti:D', 'glutei:D'], p: [P, M, A, M], fr: [['bac', [-32, 0]]], fm: [.2, .1, .4, .1], mv: [.8, .9, .9, .8], carte: [0, 1, 2] }; }
  { const V = { bac: [0, 114, 0], r: [0, 0, 0], c: [0, 0, 0], t: [0, 0, 0], g: { k: [-3, 15, 14], d: 12, al: 50 }, b: { f: -12, a: 14, g: 10 } }, SS = con(SQ, { g: { k: [-3, 0, 14], d: 16, al: 0 } }), S0 = con(SQ0, { g: { k: [-3, 0, 14], d: 16, al: 0 } }); E.squatsalto = { v: [30], salto: 1, m: ['quadricipiti', 'glutei', 'polpacci'], p: [S0, SS, V, SS], fr: [['bac', [-34, 0]]], fm: [.3, .15, .02, .3], mv: [1, .34, .34, .9], carte: [0, 1, 2] }; }
  E.inchino = { v: [26], m: ['femorali', 'glutei'], p: [{ bac: [0, 93, 0], r: [0, 0, 0], t: [0, 0, 0], g: piedi(-3, 11), b: { f: 6, a: 6, g: 6 } }, { bac: [-19, 88.5, 0], r: [66, 0, 0], t: [-14, 0, 0], g: piedi(-3, 11), b: { f: 66, a: 4, g: 6 } }], fr: [['spallaD', 22]], fm: [.4, .4], mv: [1.7, 1.4] };
  { const mu = [['muro', 0, 1]], P = { bac: [10.6, 82.5, 0], r: [0, 0, 0], g: { k: [52, 0, 11], d: 6 }, b: { f: -4, a: 14, g: 4 } }; E.sediamuro = { v: [36], cose: mu, tap: [2, 84], tieni: 1, m: ['quadricipiti', 'glutei'], p: [P, con(P, { bac: [10.6, 53, 0] })], fr: [['bac', 24]], fm: [.6], mv: [2] }; }
  const SUPG = { c: [42, 8, 9], p: -4 }, supina = { bac: [0, 10.2, 0], r: [-90, 0, 0], c: [0, 0, 0], t: [4, 0, 0], g: { k: [40, 0, 10], d: 0 }, b: { f: -8, a: 16, g: 2, m: 0 } };
  const PT = { k: [3, 4, 27], dita: [1, -.12, .1], polo: [0, .2, 1] };
  E.ponte = { v: [18, 13], m: ['glutei', 'femorali'], p: [{ anc: ['collo', [-50, 11.6, 0]], r: [-90, 0, 0], c: [0, 0, 0], t: [3, 0, 0], g: { k: [38, 0, 10], d: 0 }, b: PT }, { anc: ['collo', [-50, 12, 0]], r: [-122, 0, 0], c: [8, 0, 0], t: [21, 0, 0], g: { k: [38, 0, 10], d: 0 }, b: PT }], fr: [['bac', [-6, -30]]], fm: [.4, 1], mv: [1.3, 1.5] };
  E.ponteuna = { v: [18, 13], lati: 1, m: ['glutei:S', 'femorali:S'], p: [{ anc: ['collo', [-50, 11.6, 0]], r: [-90, 0, 0], c: [0, 0, 0], t: [3, 0, 0], gD: { f: 48, a: 0, g: 4, p: 10 }, gS: { k: [38, 0, -9], d: 0 }, b: PT }, { anc: ['collo', [-50, 12, 0]], r: [-122, 0, 0], c: [8, 0, 0], t: [21, 0, 0], gD: { f: 4, a: 0, g: 4, p: 10 }, gS: { k: [38, 0, -9], d: 0 }, b: PT }], fr: [['bac', [-10, -30]]], fm: [.4, .7], mv: [1.3, 1.5] };
  { const B = { bac: [0, 18, 0], r: [0, -88, 0], c: [0, 11, 0], t: [0, -4, 0], gS: { f: 48, a: 0, g: 88, p: 0 }, bS: { k: [10, 4, -101], polo: [.2, .3, 1], dita: [.1, 0, -1] }, bD: { k: [36, 4, -30], polo: [.2, 1, .4], dita: [.8, -.2, -.5] } }, s = S(B), c = [s.piedeS[0], s.piedeS[1] + 8.5, s.piedeS[2]], P = con(B, { gD: { c, polo: [1, .1, 0], p: 0 } }), A = con(B, { gD: { c, polo: [.5, 1, 0], p: 0 } });
    E.conchiglia = { v: [62, 14], lati: 1, tap: [-66, 62], tapz: [-118, 34], m: ['fianchi:D', 'glutei:D'], p: [P, A], fr: [['ginD', 14]], fm: [.4, .8], mv: [1.1, 1.4] }; }

  /* ---------- petto e braccia ---------- */
  { const mu = [['muro', 57]], b = { k: [53, 129, 20], dita: [.02, 1, 0], polo: [-1, -.7, .5] }, f = x => con(inclina(-20, x), { t: [0, 0, 0], g: { k: [-20, 0, 9], d: 0 }, b });
    E.piegamuro = { v: [-24], cose: mu, tap: [-46, 56], m: ['petto', 'tricipiti'], p: [f(9), f(21)], fr: [['spallaD', 22]], fm: [.35, .3], mv: [1.5, 1.2] }; }
  { const f = (th, my, off = 0) => { const p = tavola(th, 78); return p; }; void f;
    const alto = tavola(19.4), sx = spallaDi(alto)[0], b = { k: [sx - 1, 4, 24], dita: [1, -.12, .08], polo: [-1, .3, .75] }; E.piegamenti = { v: [20, 12], m: ['petto', 'tricipiti', 'addome'], p: [con(alto, { t: [-6, 0, 0], b }), con(tavola(1.2), { t: [-6, 0, 0], b })], fr: [['spallaD', 22]], fm: [.35, .25], mv: [1.6, 1.2] };
    const g1 = tavola(26), x1 = spallaDi(g1)[0], b1 = { k: [x1 + 3, 21, 23], dita: [1, -.12, .05], polo: [-1, .3, .7] }; E.piegagradino = { v: [20, 12], cose: [['gradino', x1 - 5]], m: ['petto', 'tricipiti'], p: [con(g1, { t: [-6, 0, 0], b: b1 }), con(tavola(8.5), { t: [-6, 0, 0], b: b1 })], fr: [['spallaD', 22]], fm: [.35, .25], mv: [1.6, 1.2] };
    const gin = (th, o = {}) => con({ anc: ['ginD', [0, 6.2, 9]], r: [90 - th, 0, 0], t: [-6, 0, 0], g: { f: 0, a: 0, g: th + 32, p: 20 } }, o), a2 = gin(35), x2 = spallaDi(a2)[0], b2 = { k: [x2 - 1, 4, 24], dita: [1, -.12, .08], polo: [-1, .3, .75] }; E.piegaginocchia = { v: [20, 12], m: ['petto', 'tricipiti'], p: [gin(35, { b: b2 }), gin(5.5, { b: b2 })], fr: [['spallaD', 22]], fm: [.35, .25], mv: [1.6, 1.2] };
    /* ---------- addome: tavole ---------- */
    const pl = tavola(7.7, 78), g90 = { f: 82.3, a: 2, g: 90 }; const sp1 = spallaDi(pl)[0];
    E.plank = { v: [18, 12], tieni: 1, m: ['addome', 'obliqui', 'spalle'], p: [{ anc: ['gomD', [sp1, 4.4, 17.5]], r: [68, 0, 0], c: [0, 0, 0], t: [-14, 0, 0], g: { k: [0, 0, 8], al: 88, d: 0, polo: [.1, -1, 0] }, b: { f: 68, a: 0, g: 90 } }, { anc: ['gomD', [sp1, 4.4, 17.5]], r: pl.r, c: [0, 0, 0], t: [-2, 0, 0], g: { k: [0, 0, 8], al: 78, d: 0, polo: [.1, -1, 0] }, b: { f: 82.3, a: 0, g: 90 } }], fr: [['bac', [0, -30]]], fm: [.6], mv: [1.4] }; void g90;
    { const th = 18, k = (t, f) => ({ anc: ['ginD', [0, 6.2, 9]], r: [90 - t, 0, 0], c: [0, 0, 0], t: [-2, 0, 0], g: { f, a: 0, g: 0, p: 30 }, b: { f: 0, a: 0, g: 90 } }), B = k(th, 0); B.g.g = th + 24; B.b.f = 72; const s = S(B), A = { anc: ['gomD', s.gomD], r: [104, 0, 0], c: [4, 0, 0], t: [-10, 0, 0], g: { c: s.piedeD, p: 30 }, b: { f: 108, a: 0, g: 90 } }, B2 = { anc: ['gomD', s.gomD], r: B.r, c: [0, 0, 0], t: [-2, 0, 0], g: { c: s.piedeD, p: 30 }, b: B.b }; const a0 = S(con(A, { g: { f: 104, g: 90 } })); A.g = { f: 0, a: 0, g: 0 }; void a0; E.plankginocchia = { v: [18, 12], tieni: 1, m: ['addome', 'obliqui'], p: [{ anc: ['ginD', [0, 6.2, 9]], r: [103, 0, 0], c: [0, 0, 0], t: [-14, 0, 0], g: { f: 88, a: 0, g: 75, p: 84 }, b: { f: 103, a: 0, g: 90 } }, B], fr: [['bac', 24]], fm: [.6], mv: [1.4] }; void B2; }
    { const g0 = { k: [0, 0, 8], al: 78, d: 0 }, A0 = con(alto, { t: [-4, 0, 0], b: { k: [sx - 1, 4, 19], dita: [1, -.12, .05], polo: [-1, .2, .4] }, gD: g0, gS: { k: [0, 0, -8], al: 78, d: 0 } }); delete A0.g; const an = A0.bac, B = con(A0, { r: [76, 0, 0], bac: [an[0], an[1] + 3, 0], gD: con(piedeIn(an[0] - 14, 25, 8, 60), { d: 0 }) }); E.scalatore = { v: [18, 12], m: ['addome', 'anca'], p: [A0, B, A0, spec(B)], fr: [['ginD', -13]], fm: [.15, .5, .15, .5], mv: [.9, .9, .9, .9], carte: [0, 1] }; } }
  { const P = { bac: [12, 58, 0], r: [0, 0, 0], c: [0, 0, 0], g: { k: [54, 0, 10], d: 4 }, b: { k: [-2.5, 50.5, 19], dita: [.9, -.45, 0], polo: [-1, .1, .12] } }; E.dipsedia = { v: [26], cose: [['sedia', -21]], m: ['tricipiti', 'spalle'], p: [P, con(P, { bac: [13, 42, 0], r: [-4, 0, 0] })], fr: [['spallaD', [30, 0]]], fm: [.35, .25], mv: [1.5, 1.2] }; }
  E.curl = { v: [38], tenere: ['bottiglie'], m: ['bicipiti'], p: [con(SU, { b: { f: 2, a: 8, g: 8, r: 0, pugno: 1 } }), con(SU, { b: { f: 10, a: 8, g: 132, r: 0, pugno: 1 } })], fr: [['manoD', 14]], fm: [.35, .4], mv: [1.2, 1.6] };
  E.spintaalto = { v: [62, 8], tenere: ['bottiglie'], m: ['spalle', 'tricipiti'], p: [con(SU, { b: { k: [6, 149, 30], polo: [-.1, -1, .55], dita: [0, 1, 0], pugno: 1 } }), con(SU, { b: { k: [2, 197, 21], polo: [-.1, -1, .55], dita: [0, 1, 0], pugno: 1 } })], fr: [['manoD', 15]], fm: [.35, .35], mv: [1.3, 1.6] };
  E.tricipiti = { v: [20], tenere: ['bottigliaDue'], m: ['tricipiti'], p: [con(SU, { b: { f: 172, a: -12, g: 6, pugno: 1 } }), con(SU, { b: { f: 172, a: -8, g: 124, pugno: 1 } })], fr: [['manoD', 14]], fm: [.35, .3], mv: [1.5, 1.3] };
  E.alzatelato = { v: [68, 8], tenere: ['bottiglie'], m: ['spalle'], p: [con(SU, { b: { f: 5, a: 8, g: 10, pugno: 1, presa: 1 } }), con(SU, { b: { f: 10, a: 84, g: 14, pugno: 1, presa: 1 } })], fr: [['manoD', 14], ['manoS', 14]], fm: [.35, .35], mv: [1.3, 1.7] };

  /* ---------- schiena ---------- */
  { const P = { bac: [-14, 86, 0], r: [68, 0, 0], c: [2, 0, 0], t: [-10, 0, 0], gD: { k: [-22, 0, 10], d: 6 }, gS: { k: [2, 0, -10], d: 4 }, bS: { k: [32, 50.5, -13], dita: [.95, -.12, 0], polo: [-1, 0, -.4] }, bD: { f: 70, a: 2, g: 4, pugno: 1, presa: 1 } }; E.rematore = { v: [28], cose: [['sedia', 44, -4, -1]], tenere: ['bottigliaD'], lati: 1, m: ['schiena:D', 'bicipiti:D'], p: [P, con(P, { bD: { f: 4, a: 4, g: 74, pugno: 1, presa: 1 } })], fr: [['manoD', 15]], fm: [.4, .5], mv: [1.2, 1.5] }; }
  const Q = 79.5, QUAD = { bac: [0, 50.2, 0], r: [Q - .8, 0, 0], c: [0, 0, 0], t: [-8, 0, 0], gD: { f: Q, a: 0, g: 90, p: 84 }, gS: { f: Q, a: 0, g: 90, p: 86 }, bD: { f: Q + 2, a: 0, g: 9, m: 78 }, bS: { f: Q + 2, a: 0, g: 9, m: 78 } };
  { const A = con(QUAD, { bS: { f: 168, a: 4, g: 4, m: 0 }, gD: { f: -9, a: 0, g: 2, p: 8 } }); E.birddog = { v: [16, 12], m: ['lombari', 'glutei', 'spalle'], p: [QUAD, A, QUAD, spec(A)], fr: [['piedeD', -14], ['manoS', -14]], fm: [.3, 1.4, .3, 1.4], mv: [1.2, 1.2, 1.2, 1.2], carte: [0, 1, 3] }; }
  { const b = { k: [49, 4, 17], dita: [1, -.12, 0], polo: [-1, 0, .2] }, f = (r, c, t) => ({ bac: [0, 50.2, 0], r: [r, 0, 0], c: [c, 0, 0], t: [t, 0, 0], g: { f: r, a: 0, g: 90, p: 86 }, b }); E.gatto = { v: [12, 10], m: ['addome', 'lombari'], p: [f(Q, 0, -8), f(50, 62, 34), f(108, -50, -26)], fr: [['petto', [0, -30]]], fm: [.3, .8, .8], mv: [1.4, 1.8, 1.4], carte: [0, 1, 2] }; }
  E.superman = { v: [20, 12], m: ['lombari', 'glutei', 'schiena'], p: [{ bac: [0, 10.4, 0], r: [90, 0, 0], c: [0, 0, 0], t: [-10, 0, 0], g: { f: 2, a: 4, g: 0, p: 66 }, b: { f: 172, a: 10, g: 4 } }, { bac: [0, 10.4, 0], r: [90, 0, 0], c: [-15, 0, 0], t: [0, 0, 0], g: { f: -10, a: 4, g: 2, p: 66 }, b: { f: 180, a: 10, g: 4 } }], fr: [['manoD', 15], ['piedeD', 15]], fm: [.5, 1], mv: [1.2, 1.4] };
  E.angeli = { v: [62, 8], cose: [['muro', 0, 1]], tap: [2, 50], m: ['scapole', 'spalle'], p: [{ bac: [10.6, 91, 0], g: { k: [24, 0, 11], d: 8 }, b: { f: -2, a: 72, r: 90, g: 92 } }, { bac: [10.6, 91, 0], g: { k: [24, 0, 11], d: 8 }, b: { f: -2, a: 142, r: 90, g: 24 } }], fr: [['manoD', 15], ['manoS', 15]], fm: [.4, .4], mv: [1.8, 1.8] };
  E.telo = { v: [58, 8], tenere: ['telo'], m: ['schiena', 'scapole', 'spalle'], p: [con(SU, { b: { k: [10, 193, 31], polo: [-.3, -.6, 1], dita: [0, 1, .1], pugno: 1 } }), con(SU, { b: { k: [22, 132, 38], polo: [-.6, -1, .8], dita: [.4, .8, .1], pugno: 1 } })], fr: [['manoD', 16]], fm: [.4, .6], mv: [1.5, 1.5] };

  /* ---------- addome ---------- */
  { const P = { bac: [0, 10.2, 0], r: [-90, 0, 0], t: [4, 0, 0], gD: { f: 90, a: 0, g: 90, p: 0 }, gS: { f: 90, a: 0, g: 90, p: 0 }, bD: { f: 90, a: 0, g: 3 }, bS: { f: 90, a: 0, g: 3 } }, A = con(P, { bD: { f: 164, a: 4, g: 4 }, gS: { f: 12, a: 0, g: 6, p: 10 } }); E.insetto = { v: [18, 13], m: ['addome'], p: [P, A, P, spec(A)], fr: [['manoD', 14], ['piedeS', 14]], fm: [.4, .4, .4, .4], mv: [1.5, 1.3, 1.5, 1.3], carte: [0, 1, 3] }; }
  { const P = con(supina, { b: { f: 176, a: 52, g: 134, r: -84 } }); E.crunch = { v: [18, 13], m: ['addome'], p: [P, con(P, { c: [40, 0, 0], t: [6, 0, 0] })], fr: [['testa', 19]], fm: [.4, .5], mv: [1.2, 1.4] }; }
  { const el = [0, 4.4, 0], P = { anc: ['gomS', el], r: [0, -87, 0], c: [0, 52, 0], t: [0, -6, 0], gS: { f: 8, a: 0, g: 84, p: 60 }, gD: { f: 8, a: 0, g: 84, p: 60 }, bS: { f: 0, a: 55, g: 90 }, bD: { f: 6, a: 8, g: 14 } }, A = con(P, { r: [0, -67, 0], c: [0, 0, 0], t: [0, 0, 0], gS: { f: 2, a: 0, g: 84, p: 60 }, gD: { f: 2, a: 0, g: 84, p: 60 }, bS: { f: 0, a: 67, g: 90 }, bD: { f: 0, a: 4, g: 14 } }); E.planklato = { v: [64, 14], tap: [-56, 40], tapz: [-34, 112], tieni: 1, lati: 1, m: ['obliqui:S', 'fianchi:S'], p: [P, A], fr: [['bac', 26]], fm: [.6], mv: [1.4] }; }
  const SED = [['sedia', -8]], SEDU = { bac: [0, 56, 0], r: [0, 0, 0], c: [0, 0, 0], t: [0, 0, 0], g: { k: [44, 0, 10], d: 5 }, b: { k: [4, 53, 22], dita: [.6, -.8, 0], polo: [-1, 0, .5] } };
  { const P = con(SEDU, { gD: { k: [42, 0, 10], d: 5 }, gS: { k: [42, 0, -10], d: 5 } }); delete P.g; const A = con(P, { gD: { k: [38, 22, 10], d: 5 } }); E.marciaseduta = { v: [34], cose: SED, m: ['anca', 'addome'], p: [P, A, P, spec(A)], fr: [['ginD', 15]], fm: [.2, .4, .2, .4], mv: [.8, .9, .8, .9], carte: [0, 1] };
    const G0 = con(P, { gD: { f: 84, a: 0, g: 80, p: 0 } }), G1 = con(P, { gD: { f: 88, a: 0, g: 6, p: 0 } }); E.stendigamba = { v: [28], cose: SED, lati: 1, m: ['quadricipiti:D'], p: [G0, G1], fr: [['piedeD', 14]], fm: [.4, .8], mv: [1.1, 1.4] };
    E.caviglie = { v: [26], cose: SED, lati: 1, m: ['tibiali:D'], ma: ['polpacci:D'], p: [con(G1, { gD: { f: 86, a: 0, g: 6, p: -16 } }), con(G1, { gD: { f: 86, a: 0, g: 6, p: 48 } })], fm: [.7, .7], mv: [.9, .9] }; }

  /* ---------- equilibrio ---------- */
  { const P = con(dietro, { gD: { k: [-3, 0, 9], d: 4, al: 0 }, gS: { k: [-3, 0, -9], d: 6 } }); delete P.g; E.unagamba = { v: [34], cose: SEDIAD, tieni: 1, lati: 1, m: ['fianchi:S', 'polpacci:S'], p: [P, con(P, { bac: [-2, 91.4, -4], gD: con(piedeIn(4, 45, 8, 38), { d: 4 }) })], fr: [['piedeD', -14]], fm: [.6], mv: [1.3] }; }
  { const f = { f: 4, a: 74, g: 6 }, A = { bac: [-13, 91.6, 0], gD: { k: [0, 0, 0], d: 0, al: 0 }, gS: { k: [-27, 0, 0], d: 0, al: 0 }, b: f }, B = con(A, { bac: [-1, 93, 1], gS: con(piedeIn(4, 22, -11, 12), { d: 0 }) }), C = con(A, { bac: [13, 91.6, 0], gS: { k: [27, 0, 0], d: 0, al: 0 } }); E.tallonepunta = { v: [38, 14], m: ['fianchi', 'polpacci'], tap: [-54, 66], p: [A, B, C, B], fr: [['piedeS', 13]], fm: [.5, .1, .5, .1], mv: [1, 1, 1, 1], carte: [0, 1, 2] }; }

  /* ---------- allungamento ---------- */
  { const mu = [['muro', 50]], P = { bac: [-14, 93, 0], r: [2, 0, 0], gD: { k: [-17, 0, 9], d: 0 }, gS: { k: [-17, 0, -9], d: 0 }, b: { k: [40, 122, 18], dita: [.4, .9, 0], polo: [-.6, -1, .4] } }, A = con(P, { bac: [-23, 81.6, 0], r: [14, 0, 0], gD: { k: [-58.5, 0, 9], d: 0 }, gS: { k: [6, 0, -9], d: 0 }, b: { k: [46, 128, 18], dita: [.05, 1, 0], polo: [-.6, -1, .4] } }); P.b = A.b; P.bac = [-6, 93.2, 0]; P.gD = { k: [-9, 0, 9], d: 0 }; P.gS = { k: [-9, 0, -9], d: 0 }; E.allpolpaccio = { v: [-24], cose: mu, tap: [-86, 48], tieni: 1, lati: 1, ma: ['polpacci:D'], p: [P, A], fr: [['piedeD', 13]], fm: [.6], mv: [1.5] }; }
  { const P = con(dietro, { gD: { f: 0, a: 0, g: 2, p: 0 }, gS: { k: [-3, 0, -9], d: 4 }, bD: { k: [-2, 86, 25], dita: [0, -1, 0], polo: [-1, 0, .3], pugno: 0 }, bS: { k: [36, 97.5, -14], dita: [.85, -.5, 0], polo: [-1, -1, -.4] } }); delete P.g; delete P.b; const A = con(P, { gD: { f: -3, a: 0, g: 146, p: 20 } }), s = S(A), c = s.piedeD, sp0 = s.spallaD, dd = Math.hypot(sp0[0] - c[0], sp0[1] - c[1], sp0[2] - c[2]), kk = Figure.tra(c, sp0, Math.max(8, dd - 56.6) / dd); A.bD = { k: [kk[0], kk[1], kk[2] + 2], dita: [c[0] - kk[0], c[1] - kk[1], c[2] - kk[2]], polo: [-1, .2, .6], pugno: 1 }; E.allcoscia = { v: [24], cose: SEDIAD, tieni: 1, lati: 1, ma: ['quadricipiti:D'], p: [P, A], fr: [['piedeD', 14]], fm: [.6], mv: [1.5] }; }
  { const P = con(supina, { gD: { c: [40, 8, 9], p: -4 }, gS: { k: [40, 0, -9], d: 0 }, bD: { k: [6, 6, 27], dita: [1, -.1, 0], polo: [-.5, -.3, 1] }, bS: { k: [6, 6, -27], dita: [1, -.1, 0], polo: [-.5, -.3, -1] } }); delete P.g; delete P.b; const T = con(P, { gD: { f: 122, a: 4, g: 118, p: 0 } }), s = S(T), c = s.piedeD, A = con(P, { gD: { c, p: 0, polo: [-.6, 1, .2] } }); P.gD.polo = [0, 1, 0]; const s2 = S(A), m = Figure.tra(s2.ginD, s2.piedeD, .12); A.bD = { k: [m[0] - 1, m[1] + 5, m[2] + 6], dita: [.7, .2, -1], polo: [-.4, -.6, 1] }; A.bS = { k: [m[0] - 1, m[1] + 5, m[2] - 10], dita: [.7, .2, 1], polo: [-.4, -.6, -1] }; E.ginocchiopetto = { v: [18, 13], tieni: 1, lati: 1, ma: ['glutei:D', 'lombari'], p: [P, A], fr: [['ginD', 16]], fm: [.6], mv: [1.5] }; }
  { const mani = { f: 30, a: 6, g: 40 }, P = { anc: ['ginD', [0, 6.2, 9]], r: [0, 0, 0], c: [0, 0, 0], gD: { f: 0, a: 0, g: 90, p: 86 }, gS: { k: [50, 0, -10], d: 0 }, b: { k: [40, 62, 0], polo: [-1, 0, .5] } }; const mk = (w) => { const p = con(P, { r: [0, 0, 0], gD: { f: -w, a: 0, g: 90 - w, p: 86 } }); const s = S(con(p, { b: mani })), k = s.ginS; delete p.b; p.bD = { k: [k[0] - 7, k[1] + 10, k[2] + 5], dita: [.9, -.4, -.3], polo: [-1, 0, .6] }; p.bS = { k: [k[0] - 9, k[1] + 9, k[2] - 4], dita: [.9, -.4, .1], polo: [-1, 0, -.6] }; return p; }; E.allanca = { v: [22, 11], tieni: 1, lati: 1, ma: ['anca:D', 'quadricipiti:D'], p: [mk(4), mk(30)], fr: [['bac', 24]], fm: [.6], mv: [1.6] }; }
  { const b = { k: [49, 4, 17], dita: [1, -.12, 0], polo: [-1, .1, .3] }, A = { anc: ['ginD', [0, 6.2, 9]], r: [Q, 0, 0], c: [0, 0, 0], t: [-8, 0, 0], g: { f: Q, a: 0, g: 90, p: 86 }, b }, w = 60, B = con(A, { r: [97, 0, 0], c: [15, 0, 0], t: [-26, 0, 0], g: { f: 97 + w, a: 0, g: 90 + w, p: 88 }, b: { k: [63, 4, 17], dita: [1, -.12, 0], polo: [0, 1, .5] } }); E.bambino = { v: [16, 12], tieni: 1, ma: ['schiena', 'lombari', 'glutei'], p: [A, B], fr: [['bac', 24]], fm: [.6], mv: [1.8] }; }
  { const P = con(supina, { t: [8, 0, 0], gD: { f: 88, a: 0, g: 82, p: 0 }, gS: { k: [40, 0, -9], d: 0 }, bD: { k: [-10, 50, 14], polo: [-.6, -.8, .6], dita: [.6, .8, 0], pugno: 1 }, bS: { k: [-10, 50, -14], polo: [-.6, -.8, -.6], dita: [.6, .8, 0], pugno: 1 } }); delete P.g; delete P.b; const A = con(P, { gD: { f: 80, a: 0, g: 7, p: -6 }, bD: con(P.bD, { k: [-12, 54, 14] }), bS: con(P.bS, { k: [-12, 54, -14] }) }); E.femoraletelo = { v: [18, 13], tenere: ['teloPiede'], tieni: 1, lati: 1, ma: ['femorali:D', 'polpacci:D'], p: [P, A], fr: [['piedeD', 16]], fm: [.6], mv: [1.6] }; }
  { const P = con(SEDU, { b: { f: 10, a: 12, g: 24 } }); E.aprilpetto = { v: [58, 9], cose: SED, tieni: 1, ma: ['petto'], p: [P, con(P, { bac: [0, 56, 0], c: [-12, 0, 0], t: [-4, 0, 0], b: { f: -24, a: 66, g: 6 } })], fr: [['manoD', 14], ['manoS', 14]], fm: [.6], mv: [1.4] };
    const bb = { f: 40, a: -2, r: -62, g: 124 }, T0 = con(SEDU, { b: bb }), T1 = con(T0, { c: [0, 0, -46], t: [0, 0, -18] }); E.torsione = { v: [52, 10], cose: SED, m: [], ma: ['obliqui', 'lombari'], p: [T0, T1, T0, spec(T1)], fr: [['gomD', [0, 20]]], fm: [.4, 2.4, .4, 2.4], mv: [1.3, 1.3, 1.3, 1.3], carte: [0, 1, 3] };
    const M = con(SEDU, { b: { k: [24, 67, 13], dita: [1, -.1, 0], polo: [-1, 0, .6] } }); E.giratesta = { v: [62, 9], cose: SED, ma: ['collo'], p: [M, con(M, { t: [0, 0, -58] }), M, con(M, { t: [0, 0, 58] })], fr: [['naso', [0, -26]]], fm: [.4, 2.2, .4, 2.2], mv: [1.2, 1.2, 1.2, 1.2], carte: [0, 1, 3] }; }
  { const P = { bac: [0, 93, 0], r: [0, 0, 0], c: [0, 0, 0], g: { k: [-3, 0, 12], d: 8 }, bD: { f: 4, a: 6, g: 8 }, bS: { f: 4, a: 6, g: 8 } }, A = con(P, { bac: [0, 92.6, -4], r: [0, 5, 0], c: [0, 30, 0], t: [0, 6, 0], bD: { f: 4, a: 33, g: 6 }, bS: { f: 6, a: -20, g: 10 } }); E.piegalato = { v: [70, 8], ma: ['obliqui'], m: [], p: [P, A, P, spec(A)], fr: [['manoD', [-16, 0]], ['testa', [0, -20]]], fm: [.4, 1.8, .4, 1.8], mv: [1.3, 1.3, 1.3, 1.3], carte: [0, 1, 3] }; }
  /* le stesse braccia, ma da seduti sulla sedia */
  E.piegalato.p = E.piegalato.p.map(p => con(p));
  for (const n of ['apribraccia', 'curl', 'spintaalto', 'tricipiti', 'alzatelato', 'telo', 'piegalato']) { const e = E[n], su = b => b && b.k ? con(b, { k: [b.k[0], b.k[1] - 37.4, b.k[2]] }) : b; E[n + '_u'] = con(e, { cose: SED, tap: [-34, 72], p: e.p.map(p => { const q = con(p, { bac: [0, 56, 0], r: [0, 0, 0], g: SEDU.g }); for (const k of ['b', 'bD', 'bS']) if (q[k]) q[k] = su(q[k]); return q; }) }); }
  return E;
})();
if (typeof module === 'object') module.exports = { Figure, POSE };
