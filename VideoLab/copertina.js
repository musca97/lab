'use strict';
/* Passo «Copertina»: monta una copertina 1280×720 da una foto e la mostra alle grandezze vere. */
const W = 1280, H = 720;
let lavoro = null; // { id, img, zoom, x, y, testo, lato, alto, colore }: resta in memoria finché la pagina è aperta

function spezza(ctx, testo, max) {
  const righe = []; let r = '';
  testo.split(/\s+/).filter(Boolean).forEach(p => { const prova = r ? r + ' ' + p : p; if (r && ctx.measureText(prova).width > max) { righe.push(r); r = p; } else r = prova; });
  if (r) righe.push(r); return righe;
}
function dipingi(cv, L) {
  const ctx = cv.getContext('2d'); ctx.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0); ctx.fillStyle = '#2b2520'; ctx.fillRect(0, 0, W, H);
  if (L.img) {
    const k = Math.max(W / L.img.width, H / L.img.height) * L.zoom, w = L.img.width * k, h = L.img.height * k;
    ctx.drawImage(L.img, (W - w) * L.x, (H - h) * L.y, w, h);
  }
  const testo = L.testo.trim(); if (!testo) return;
  let corpo = 190, righe; const larghezza = W * .56;
  do { ctx.font = '900 ' + corpo + 'px "Arial Black","Segoe UI Black",Impact,system-ui,sans-serif'; righe = spezza(ctx, testo, larghezza); corpo -= 6; }
  while (corpo > 50 && (righe.length * corpo * 1.08 > H * .8 || righe.some(r => ctx.measureText(r).width > larghezza)));
  corpo += 6;
  const x = L.lato === 'sinistra' ? 56 : W - 56 - larghezza, alt = righe.length * corpo * 1.06, y0 = L.alto === 'alto' ? 48 : L.alto === 'basso' ? H - 60 - alt : (H - alt) / 2;
  ctx.textBaseline = 'top'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(14, corpo * .16);
  const scuro = L.colore === '#111111'; ctx.strokeStyle = scuro ? '#ffffff' : '#111111'; ctx.fillStyle = L.colore;
  righe.forEach((r, i) => { const y = y0 + i * corpo * 1.06; ctx.strokeText(r, x, y); ctx.fillText(r, x, y); });
}
const inJpeg = (cv, w, q) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };

function passoCopertina(v, metti) {
  if (!lavoro || lavoro.id !== v.id) lavoro = { id: v.id, img: null, zoom: 1, x: .5, y: .5, testo: '', lato: 'sinistra', alto: 'centro', colore: '#ffffff' };
  const L = lavoro, cv = el('canvas', { width: W, height: H, role: 'img', 'aria-label': 'Copertina che stai montando' }), avviso = el('p', { c: 'mut' }), ant = el('div', {});
  let scure = false, aspetta = 0;
  const mostra = () => {
    dipingi(cv, L);
    const n = parole(L.testo); avviso.textContent = n > 5 ? '⚠️ ' + n + ' parole sono tante: sul telefono non si leggono. Prova con 3 o 4.' : 'Nell\'angolo in basso a destra YouTube scrive la durata, quindi non metterci niente di importante.';
    clearTimeout(aspetta); aspetta = setTimeout(anteprime, 200);
  };
  const anteprime = () => {
    const src = L.img || L.testo.trim() ? inJpeg(cv, 640, .7) : v.copertine[0]; ant.textContent = '';
    if (!src) return ant.append(el('p', { c: 'mut' }, 'Carica una foto o scrivi un testo: qui vedi come appare nell\'elenco dei video.'));
    const t = titoloDi(v), dur = orario(v.sezioni.reduce((s, x) => s + secondi(x.x), 0) || 480), foto = () => el('div', { c: 'ant' }, el('img', { src, alt: '' }), el('i', {}, dur));
    ant.append(el('div', { c: 'anteprime' + (scure ? ' scure' : '') }, el('div', {}, foto(), el('div', { c: 'tit', style: 'margin-top:8px' }, t)), el('div', { c: 'riga-ant' }, foto(), el('div', { c: 'tit' }, t)), el('div', { c: 'riga-ant mini' }, foto(), el('div', { c: 'tit' }, t))),
      bott(scure ? 'Guarda sul chiaro' : 'Guarda sullo scuro', () => { scure = !scure; anteprime(); }, 'poco'));
  };
  const scorri = (id, nome, k, min, max) => [el('label', { for: id }, nome), el('input', { id, type: 'range', min, max, step: .01, value: L[k], oninput: e => { L[k] = Number(e.target.value); mostra(); } })];
  const sceltaDi = (id, nome, k, voci) => el('div', {}, el('label', { for: id }, nome), el('select', { id, onchange: e => { L[k] = e.target.value; mostra(); } }, voci.map(([a, b]) => el('option', { value: a, selected: L[k] === a }, b))));
  const foto = el('input', { id: 'cfoto', type: 'file', accept: 'image/*', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { L.img = await createImageBitmap(f); L.zoom = 1; L.x = L.y = .5; disegna(); } catch { toast('Non riesco ad aprire questa foto: prova con un JPG o un PNG.'); }
  } });
  const versioni = el('div', { c: 'versioni' }, v.copertine.map((c, i) => el('figure', {}, el('img', { src: c, alt: 'Versione ' + 'ABC'[i] }), el('figcaption', { c: 'fila', style: 'margin:4px 0' }, el('b', {}, 'ABC'[i]), bott('Togli', () => { if (!confirm('Tolgo questa versione?')) return; v.copertine.splice(i, 1); salva(); disegna(); }, 'testo')))));
  metti(el('h2', {}, 'La copertina'), el('p', {}, 'Metti una faccia o un oggetto grande, poche parole e colori forti. Sul telefono la copertina è piccola come un francobollo e si deve capire lo stesso.'),
    v.breve ? el('p', { c: 'mut' }, 'Per gli Short questo passo è facoltativo.') : null,
    el('div', { c: 'due' },
      el('div', {}, cv, avviso, el('label', { for: 'cfoto' }, L.img ? 'Cambia foto' : 'Scegli una foto'), foto,
        L.img ? [scorri('czoom', 'Ingrandisci', 'zoom', 1, 3), scorri('cx', 'Sposta a destra o sinistra', 'x', 0, 1), scorri('cy', 'Sposta in alto o in basso', 'y', 0, 1)] : null,
        el('label', { for: 'ctesto' }, 'Testo sulla copertina'), el('input', { id: 'ctesto', type: 'text', maxlength: 60, value: L.testo, placeholder: 'es. NON FARLO', oninput: e => { L.testo = e.target.value; mostra(); } }),
        el('div', { c: 'due', style: 'gap:10px' }, sceltaDi('clato', 'Lato', 'lato', [['sinistra', 'Sinistra'], ['destra', 'Destra']]), sceltaDi('calto', 'Altezza', 'alto', [['alto', 'In alto'], ['centro', 'Al centro'], ['basso', 'In basso']])),
        sceltaDi('ccol', 'Colore del testo', 'colore', [['#ffffff', 'Bianco'], ['#ffd83d', 'Giallo'], ['#ff5a3c', 'Rosso'], ['#111111', 'Nero']]),
        el('div', { c: 'fila' },
          bott('Tieni questa versione', () => {
            if (!L.img && !L.testo.trim()) return toast('Prima carica una foto o scrivi un testo.');
            if (v.copertine.length >= 3) return toast('Hai già tre versioni: togline una.');
            const u = inJpeg(cv, 640, .72); if (pesoImmagini() + u.length > MAX_IMMAGINI) return toast('Spazio finito: togli qualche copertina dai video vecchi.');
            v.copertine.push(u); if (!salva()) v.copertine.pop(); disegna();
          }, 'p'),
          bott('Scarica per YouTube', () => { if (!L.img && !L.testo.trim()) return toast('Prima carica una foto o scrivi un testo.'); const grande = el('canvas', { width: W * 3, height: H * 3 }); dipingi(grande, L); grande.toBlob(b => { file('copertina-' + nomeFile(titoloDi(v)) + '.jpg', b); toast('Copertina scaricata.'); }, 'image/jpeg', .9); })),
        el('p', { c: 'mut' }, 'La scarichi a 3840×2160, la misura consigliata da YouTube. Scaricala adesso, perché qui resta salvata solo una versione piccola.')),
      el('div', {}, el('h3', { style: 'margin-top:0' }, 'Come la vede chi scorre'), ant)),
    v.copertine.length ? [el('h3', {}, 'Le tue versioni'), versioni] : null);
  mostra();
}
