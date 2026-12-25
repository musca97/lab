#!/usr/bin/env python3
"""Legge i feed RSS/Atom di fonti.json e scrive un file JSON per tema, più indice.json.

Uso:  python raccogli.py [--uscita CARTELLA] [--fonti FILE]     (solo libreria standard)

Il contenuto dei feed è di altri, quindi non ci si fida: niente DOCTYPE né entità,
tag HTML tolti, collegamenti solo http/https, limiti di peso e di tempo per ogni fonte.
Di ogni notizia restano titolo, giornale, ora, al massimo 200 caratteri di riassunto e il link."""
import argparse, gzip, hashlib, html, json, os, re, sys, time, zlib
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.parsers import expat

QUI = Path(__file__).resolve().parent
MAX_BYTE = 3_000_000          # per feed, anche dopo la decompressione
TEMPO_RETE, TEMPO_TOTALE = 12, 25
PER_FONTE, GIORNI = 20, 21
AGENTE = 'NotizieLab/1.0 (lettore di feed RSS)'


class SoloWeb(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme not in ('http', 'https'):
            raise ValueError('rimando a un indirizzo non ammesso')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


APRI = urllib.request.build_opener(SoloWeb)


def scarica(url):
    if urlsplit(url).scheme not in ('http', 'https'):
        raise ValueError('indirizzo non ammesso')
    inizio, pezzi, n = time.monotonic(), [], 0
    req = urllib.request.Request(url, headers={'User-Agent': AGENTE, 'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5', 'Accept-Encoding': 'gzip'})
    with APRI.open(req, timeout=TEMPO_RETE) as r:
        compresso = (r.headers.get('Content-Encoding') or '').lower() == 'gzip'
        while True:
            p = r.read1(65536)
            if not p:
                break
            n += len(p)
            if n > MAX_BYTE:
                raise ValueError('feed troppo grande')
            if time.monotonic() - inizio > TEMPO_TOTALE:
                raise TimeoutError('troppo lento')
            pezzi.append(p)
    dati = b''.join(pezzi)
    if compresso or dati[:2] == b'\x1f\x8b':
        d = zlib.decompressobj(16 + zlib.MAX_WBITS)
        dati = d.decompress(dati, MAX_BYTE + 1)
        if len(dati) > MAX_BYTE:
            raise ValueError('feed troppo grande')
    return dati.lstrip()


def vietato(*_):
    raise ValueError('il feed contiene un DOCTYPE o delle entità: non lo leggo')


def leggi_xml(dati):
    """Prima passata con expat per rifiutare DOCTYPE ed entità in qualunque codifica."""
    if dati[:200].lower().startswith((b'<!doctype html', b'<html')):
        raise ValueError('è una pagina web, non un feed')
    p = expat.ParserCreate()
    p.StartDoctypeDeclHandler = vietato
    p.EntityDeclHandler = vietato
    p.ExternalEntityRefHandler = vietato
    p.Parse(dati, True)
    return ET.fromstring(dati)


def pulito(s, limite):
    s = (s or '')[:20000]
    s = html.unescape(s)
    s = re.sub(r'(?is)<(script|style)\b.*?(</\1\s*>|$)', ' ', s)
    s = re.sub(r'(?s)<!--.*?-->', ' ', s)
    s = re.sub(r'</?[A-Za-z!][^<>]*(>|$)', ' ', s)
    s = html.unescape(s)
    s = re.sub(r'[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069]', ' ', s)
    s = ' '.join(s.split())
    s = re.sub(r'\s*(Continue reading|Continua a leggere|Leggi tutto|L\'articolo .{0,200}proviene da).*$', '', s, flags=re.I)
    s = re.sub(r'\s*\[(…|\.\.\.)\]\s*$', '…', s)
    if len(s) > limite:
        s = s[:limite - 1].rsplit(' ', 1)[0].rstrip(' ,;:.') + '…'
    return s


def collegamento(s, base):
    s = (s or '').strip()
    if not s:
        return ''
    try:
        s = urljoin(base, s)
        u = urlsplit(s)
    except ValueError:
        return ''
    if u.scheme not in ('http', 'https') or not u.netloc or len(s) > 600 or re.search(r'[\s<>"\x00-\x1f]', s):
        return ''
    return s


MESI = dict(zip('gen feb mar apr mag giu lug ago set ott nov dic'.split(), 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()))


def quando(s):
    s = (s or '').strip()
    if not s:
        return 0
    # qualcuno scrive giorno e mese in italiano: «ven, 25 dic 2026 18:21:00 GMT»
    s = re.sub(r'^(lun|mar|mer|gio|ven|sab|dom)[a-zì]*,?\s*', '', s, flags=re.I)
    s = re.sub(r'(?<=\d )(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[a-z]*', lambda m: MESI[m[1].lower()], s, flags=re.I)
    try:
        d = parsedate_to_datetime(s)
    except (TypeError, ValueError, IndexError, OverflowError):
        try:
            d = datetime.fromisoformat(s.replace('Z', '+00:00'))
        except ValueError:
            return 0
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    try:
        return int(d.timestamp())
    except (ValueError, OverflowError, OSError):
        return 0


def nome_tag(e):
    return e.tag.rsplit('}', 1)[-1].lower() if isinstance(e.tag, str) else ''


def notizie(radice, fonte, adesso):
    fuori, visti = [], set()
    for voce in (e for e in radice.iter() if nome_tag(e) in ('item', 'entry')):
        c, link = {}, ''
        for f in voce:
            n = nome_tag(f)
            if n == 'link':
                href = f.get('href')
                if href:
                    if f.get('rel', 'alternate') == 'alternate':
                        link = link or href
                else:
                    link = link or (f.text or '')
            elif n not in c:
                testo = ''.join(f.itertext())
                if testo.strip():
                    c[n] = testo
        titolo = pulito(c.get('title'), 200)
        link = collegamento(link or c.get('guid'), fonte['url'])
        q = quando(c.get('pubdate') or c.get('published') or c.get('date') or c.get('updated'))
        if not titolo or not link or not q or link in visti or adesso - q > GIORNI * 86400 or q - adesso > 2 * 86400:
            continue
        visti.add(link)
        riassunto = pulito(c.get('description') or c.get('summary') or c.get('encoded') or c.get('content'), 200)
        fuori.append({'id': hashlib.sha1(link.encode('utf-8', 'replace')).hexdigest()[:12], 't': titolo,
                      'r': '' if riassunto == titolo else riassunto, 'l': link, 'f': fonte['id'], 'q': min(q, adesso)})
    fuori.sort(key=lambda x: -x['q'])
    return fuori[:PER_FONTE]


def una(fonte):
    try:
        trovate = notizie(leggi_xml(scarica(fonte['url'])), fonte, int(time.time()))
        return fonte, trovate, '' if trovate else 'nessuna notizia recente con titolo, data e collegamento'
    except Exception as e:  # una fonte rotta non deve fermare le altre
        return fonte, [], f'{type(e).__name__}: {e}'[:160]


def scrivi(percorso, dati):
    tmp = percorso.with_suffix('.tmp')
    tmp.write_text(json.dumps(dati, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    os.replace(tmp, percorso)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--uscita', default=str(QUI / 'dati'))
    a.add_argument('--fonti', default=str(QUI / 'fonti.json'))
    o = a.parse_args()
    conf = json.loads(Path(o.fonti).read_text(encoding='utf-8'))
    fuori = Path(o.uscita)
    fuori.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as pool:
        esiti = list(pool.map(una, conf['fonti']))
    if not any(e[1] for e in esiti):
        print('Nessuna fonte ha risposto: lascio i file come sono.')
        return 1
    ora = int(time.time())
    stato = []
    for tema in conf['temi']:
        percorso = fuori / f"{tema['id']}.json"
        try:
            prima = json.loads(percorso.read_text(encoding='utf-8'))['notizie']
        except (OSError, ValueError, KeyError, TypeError):
            prima = []
        tutte = []
        for fonte, trovate, errore in esiti:
            if fonte['tema'] != tema['id']:
                continue
            if errore:  # tengo quelle del giro prima, se ci sono
                trovate = [x for x in prima if x.get('f') == fonte['id'] and ora - x.get('q', 0) < GIORNI * 86400]
            tutte += trovate
            stato.append({'id': fonte['id'], 'nome': fonte['nome'], 'tema': tema['id'], 'lingua': fonte.get('lingua', 'it'), 'ok': not errore})
        tutte.sort(key=lambda x: -x['q'])
        scrivi(percorso, {'v': 1, 'aggiornato': ora, 'tema': tema['id'], 'notizie': tutte})
    scrivi(fuori / 'indice.json', {'v': 1, 'aggiornato': ora, 'temi': conf['temi'], 'fonti': stato})
    for fonte, trovate, errore in esiti:
        print(f"{'NO ' if errore else 'ok '} {fonte['id']:<22} {len(trovate):>3}  {errore}")
    print(f"Fonti funzionanti: {sum(not e[2] for e in esiti)} su {len(esiti)}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
