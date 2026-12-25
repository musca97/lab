'use strict';
/* Parla con Gemini, OpenAI o Claude usando la chiave di chi usa l'app. La usano SpecchioLab, MeccanicoLab e PercorsoLab.
   Regole: la chiave resta su questo dispositivo (lab.ai.v1), non entra nelle copie né nell'account; niente parte senza un tocco;
   prima si vede il testo esatto; le risposte sono testo non fidato e vanno controllate da chi le usa. */
const AI = window.AI = (() => {
  const K = 'lab.ai.v1'; let provvisoria = null;
  const CASE = {
    gemini: { nome: 'Google Gemini', dove: 'https://aistudio.google.com/apikey', nota: 'Ha una parte gratuita. Con la chiave gratuita Google può usare quello che mandi per migliorare i suoi servizi.', casa: 'https://generativelanguage.googleapis.com' },
    openai: { nome: 'OpenAI', dove: 'https://platform.openai.com/api-keys', nota: 'Si paga a consumo. È separato dall\'abbonamento a ChatGPT.', casa: 'https://api.openai.com' },
    claude: { nome: 'Claude', dove: 'https://platform.claude.com/settings/keys', nota: 'Si paga a consumo. È separato dall\'abbonamento a Claude.', casa: 'https://api.anthropic.com' }
  };
  const leggi = () => { if (provvisoria) return provvisoria; try { const d = JSON.parse(localStorage.getItem(K)); return d && CASE[d.casa] && typeof d.chiave === 'string' && d.chiave ? d : null; } catch { return null; } };
  function salva(d, ricorda) { provvisoria = ricorda ? null : d; if (ricorda) localStorage.setItem(K, JSON.stringify(d)); else localStorage.removeItem(K); }
  const dimentica = () => { provvisoria = null; localStorage.removeItem(K); };
  class Errore extends Error { constructor(t, tipo) { super(t); this.mio = true; this.tipo = tipo; } }
  const TESTE = { gemini: k => ({ 'x-goog-api-key': k }), openai: k => ({ Authorization: 'Bearer ' + k }), claude: k => ({ 'x-api-key': k, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' }) };
  async function chiama(casa, chiave, via, corpo, ferma) {
    let r; try { r = await fetch(CASE[casa].casa + via, { method: corpo ? 'POST' : 'GET', headers: { ...TESTE[casa](chiave), ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined, signal: ferma, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }); }
    catch (e) { throw e.name === 'AbortError' || e.name === 'TimeoutError' ? new Errore('Ci ha messo troppo. Riprova.', 'tempo') : new Errore('Non riesco a collegarmi. Controlla la rete.', 'rete'); }
    let j = null; try { j = await r.json(); } catch { }
    if (r.ok && j) return j; const m = String(j && j.error && j.error.message || '').slice(0, 160);
    if (r.status === 401 || r.status === 403 || /api key not valid|invalid.*key/i.test(m)) throw new Errore('La chiave non funziona. Controllala o creane una nuova.', 'chiave');
    if (r.status === 429) throw new Errore('Hai finito le richieste per adesso, oppure sul conto del servizio non c\'è credito.', 'limite'); if (r.status === 404) throw new Errore('Questo modello non c\'è più. Scegline un altro.', 'modello');
    throw new Errore(r.status >= 500 ? 'Il servizio ha un problema. Riprova tra poco.' : 'Il servizio ha rifiutato la richiesta.' + (m ? ' Ha scritto: ' + m : ''), 'altro');
  }
  /* i modelli si chiedono al servizio: così i nomi non invecchiano */
  async function modelli(casa, chiave) {
    if (!CASE[casa]) throw new Errore('Servizio sconosciuto.'); const f = AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined, j = await chiama(casa, chiave, { gemini: '/v1beta/models?pageSize=200', openai: '/v1/models', claude: '/v1/models?limit=100' }[casa], null, f);
    if (casa === 'gemini') return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/.test(m.name) && !/image|tts|audio|live|embed|robot|computer/i.test(m.name)).map(m => ({ id: m.name.replace(/^models\//, ''), nome: m.displayName || m.name }));
    if (casa === 'openai') return (j.data || []).filter(m => /^(gpt|o\d)/.test(m.id) && !/audio|image|realtime|transcribe|tts|embed|search|instruct|codex|moderation/i.test(m.id)).sort((a, b) => (b.created || 0) - (a.created || 0)).map(m => ({ id: m.id, nome: m.id }));
    return (j.data || []).map(m => ({ id: m.id, nome: m.display_name || m.id }));
  }
  /* quello proposto: economico e recente, poi sceglie la persona */
  const consigliato = (casa, l) => (l.find(m => ({ gemini: /flash(?!.*(lite|preview|exp))/i, openai: /mini(?!.*\d{4}-\d\d-\d\d)/i, claude: /sonnet|haiku/i }[casa]).test(m.id)) || l[0] || {}).id || '';
  const http = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
  /* chiedi({regole, testo, cerca, file:{tipo, base64, nome}, max, ferma}) → {testo, fonti:[{titolo,url}], tagliata} */
  async function chiedi(o) {
    const d = leggi(); if (!d) throw new Errore('Prima metti la tua chiave.', 'chiave'); const max = Math.min(8000, o.max || 3000), ora = new AbortController(), t = setTimeout(() => ora.abort(), o.cerca ? 150000 : 90000); if (o.ferma) o.ferma.addEventListener('abort', () => ora.abort());
    if (o.file && o.file.base64.length > 14e6) throw new Errore('Il file è troppo grande: al massimo 10 MB.', 'file');
    try {
      if (d.casa === 'gemini') {
        const j = await chiama('gemini', d.chiave, '/v1beta/models/' + encodeURIComponent(d.modello) + ':generateContent', { systemInstruction: { parts: [{ text: o.regole }] }, contents: [{ role: 'user', parts: [...(o.file ? [{ inlineData: { mimeType: o.file.tipo, data: o.file.base64 } }] : []), { text: o.testo }] }], generationConfig: { maxOutputTokens: max * 2 }, ...(o.cerca ? { tools: [{ googleSearch: {} }] } : {}) }, ora.signal);
        const c = (j.candidates || [])[0]; if (!c || !c.content) throw new Errore('Il servizio non ha voluto rispondere a questo testo.', 'rifiuto');
        return { testo: (c.content.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join(''), fonti: ((c.groundingMetadata || {}).groundingChunks || []).filter(x => x.web).map(x => ({ titolo: String(x.web.title || ''), url: http(x.web.uri) })).filter(x => x.url), tagliata: c.finishReason === 'MAX_TOKENS' };
      }
      if (d.casa === 'openai') {
        const j = await chiama('openai', d.chiave, '/v1/responses', { model: d.modello, instructions: o.regole, input: [{ role: 'user', content: [...(o.file ? [{ type: 'input_file', filename: o.file.nome || 'documento.pdf', file_data: 'data:' + o.file.tipo + ';base64,' + o.file.base64 }] : []), { type: 'input_text', text: o.testo }] }], max_output_tokens: max * 2, store: false, ...(o.cerca ? { tools: [{ type: 'web_search' }] } : {}) }, ora.signal);
        const p = (j.output || []).filter(x => x.type === 'message').flatMap(x => x.content || []); if (p.some(x => x.type === 'refusal') && !p.some(x => x.text)) throw new Errore('Il servizio non ha voluto rispondere a questo testo.', 'rifiuto');
        return { testo: p.map(x => x.text || '').join(''), fonti: uniche(p.flatMap(x => x.annotations || []).filter(a => a.type === 'url_citation').map(a => ({ titolo: String(a.title || ''), url: http(a.url) }))), tagliata: j.status === 'incomplete' };
      }
      const msg = [{ role: 'user', content: [...(o.file ? [{ type: 'document', source: { type: 'base64', media_type: o.file.tipo, data: o.file.base64 } }] : []), { type: 'text', text: o.testo }] }], tutto = []; let j;
      for (let g = 0; g < 4; g++) { j = await chiama('claude', d.chiave, '/v1/messages', { model: d.modello, max_tokens: max, system: o.regole, messages: msg, ...(o.cerca ? { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }] } : {}) }, ora.signal); tutto.push(...(j.content || [])); if (j.stop_reason !== 'pause_turn') break; msg.push({ role: 'assistant', content: j.content }); }
      if (j.stop_reason === 'refusal') throw new Errore('Il servizio non ha voluto rispondere a questo testo.', 'rifiuto');
      return { testo: tutto.filter(x => x.type === 'text').map(x => x.text).join(''), fonti: uniche(tutto.flatMap(x => x.type === 'web_search_tool_result' && Array.isArray(x.content) ? x.content : x.citations || []).map(x => ({ titolo: String(x.title || ''), url: http(x.url) }))), tagliata: j.stop_reason === 'max_tokens' };
    } finally { clearTimeout(t); }
  }
  const uniche = l => { const v = new Set(); return l.filter(x => x.url && !v.has(x.url) && v.add(x.url)); };
  /* prende il primo oggetto JSON nella risposta; null se non c'è */
  function json(t) { t = String(t); for (let i = t.indexOf('{'); i >= 0; i = t.indexOf('{', i + 1)) { let p = 0, s = false, e = false; for (let k = i; k < t.length; k++) { const c = t[k]; if (e) { e = false; continue; } if (s) { if (c === '\\') e = true; else if (c === '"') s = false; continue; } if (c === '"') s = true; else if (c === '{') p++; else if (c === '}' && !--p) { try { const o = JSON.parse(t.slice(i, k + 1)); if (o && typeof o === 'object') return o; } catch { } break; } } } return null; }
  /* copre quello che di solito identifica una persona; non trova tutto, e chi usa l'app deve rileggere */
  const copri = t => String(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\bIT\d{2}[ ]?[A-Z](?:[ ]?\d){22}\b/gi, '[IBAN]').replace(/\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi, '[codice fiscale]').replace(/(?:\+|00)?\d(?:[ .\-/]?\d){7,14}/g, '[numero]').replace(/\bhttps?:\/\/\S+/g, '[indirizzo web]');

  /* il riquadro dove si mette la chiave: AI.riquadro(el, rifai) usa la funzione el() di lab.js */
  function riquadro(el, rifai) {
    const d = leggi(), box = el('section', { c: 'foglio ai-chiave' }); if (d) { box.append(el('h2', {}, 'Aiuto dell\'AI: acceso'), el('p', {}, 'Usi ' + CASE[d.casa].nome + ', modello ' + d.modello + '. ' + (provvisoria ? 'La chiave sparisce quando chiudi la pagina.' : 'La chiave è salvata su questo dispositivo.')), el('div', { c: 'fila' }, el('button', { type: 'button', c: 'testo', onclick: () => { dimentica(); rifai(); } }, 'Togli la chiave'))); return box; }
    const casa = el('select', { id: 'ai-casa' }, ...Object.entries(CASE).map(([k, x]) => el('option', { value: k }, x.nome))), ch = el('input', { id: 'ai-key', type: 'password', autocomplete: 'off', spellcheck: 'false', maxlength: 300 }), ric = el('input', { id: 'ai-ric', type: 'checkbox' }), nota = el('p', { c: 'mut' }), link = el('a', { target: '_blank', rel: 'noopener noreferrer' }, 'Crea la chiave sul sito ufficiale'), err = el('p', { role: 'status' }), poi = el('div', {});
    const cambia = () => { nota.textContent = CASE[casa.value].nota; link.href = CASE[casa.value].dove; poi.textContent = ''; }; casa.onchange = cambia; cambia();
    const prova = el('button', { type: 'button', c: 'p', onclick: async () => { const k = ch.value.trim(), dove = casa.value; if (k.length < 15) { err.textContent = 'La chiave sembra troppo corta. Copiala tutta.'; return; } prova.disabled = true; err.textContent = 'Controllo la chiave…'; try { const l = await modelli(dove, k); if (!l.length) throw new Errore('Con questa chiave non vedo modelli da usare.'); const m = el('select', { id: 'ai-mod' }, ...l.slice(0, 60).map(x => el('option', { value: x.id }, x.nome))); m.value = consigliato(dove, l); err.textContent = 'La chiave funziona.'; poi.replaceChildren(el('label', { for: 'ai-mod' }, 'Modello. Quello scelto va bene per iniziare'), m, el('div', { c: 'fila' }, el('button', { type: 'button', c: 'p', onclick: () => { salva({ casa: dove, chiave: k, modello: m.value }, ric.checked); ch.value = ''; rifai(); } }, 'Usa questa'))); } catch (e) { err.textContent = e.mio ? e.message : 'Qualcosa non va. Riprova.'; } prova.disabled = false; } }, 'Controlla la chiave');
    box.append(el('h2', {}, 'Vuoi anche l\'aiuto dell\'AI?'), el('p', {}, 'L\'app funziona anche senza. Con una chiave tua può leggere quello che scrivi e risponderti. La chiave va dal tuo dispositivo al servizio che scegli, senza passare da noi.'), el('label', { for: 'ai-casa' }, 'Servizio'), casa, nota, el('p', {}, link), el('label', { for: 'ai-key' }, 'La tua chiave'), ch, el('label', { c: 'ai-riga', for: 'ai-ric' }, ric, ' Ricordala su questo dispositivo. Non farlo se lo usano altri.'), el('div', { c: 'fila' }, prova), err, poi); return box;
  }
  return { CASE, leggi, salva, dimentica, modelli, consigliato, chiedi, json, copri, riquadro, http, Errore };
})();
