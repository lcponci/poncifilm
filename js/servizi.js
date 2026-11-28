// Operazioni "in sottofondo" che collegano TMDb e l'archivio.

import * as tmdb from './tmdb.js';
import * as archivio from './archivio.js';

const inCorso = new Map();
const UN_ORA = 60 * 60 * 1000;

// Scarica le informazioni complete di un film appena aggiunto
// (o rimasto incompleto perché aggiunto senza connessione).
export function completaFilm(id) {
  const o = archivio.opera(id);
  if (!o?.tmdbId || !tmdb.haChiave()) return Promise.resolve(); // i film inseriti a mano non sono su TMDb
  if (inCorso.has(id)) return inCorso.get(id);

  const lavoro = tmdb.dettagliFilm(o.tmdbId)
    .then(({ info, piattaforme }) => {
      archivio.completaInfo(id, info);
      archivio.impostaPiattaforme(id, piattaforme);
    })
    .catch(errore => console.warn('Informazioni non scaricate per', id, errore.message))
    .finally(() => inCorso.delete(id));
  inCorso.set(id, lavoro);
  return lavoro;
}

// Completa, uno alla volta, tutti i film rimasti senza informazioni complete.
export async function completaInSospeso() {
  for (const o of archivio.opere().filter(x => !x.infoCompleta)) {
    await completaFilm(o.id);
  }
}

// Un controllo da fare al massimo una volta al giorno su questo dispositivo.
function unaVoltaAlGiorno(nome) {
  const chiave = `poncifilm.${nome}`;
  try {
    if (localStorage.getItem(chiave) === archivio.oggi()) return false;
    localStorage.setItem(chiave, archivio.oggi());
  } catch { /* memoria non disponibile: controllo comunque */ }
  return true;
}

const puoChiedereATmdb = () => tmdb.haChiave() && navigator.onLine !== false;

// Le date di uscita cambiano spesso (e le locandine arrivano tardi): una volta al
// giorno riscarico le informazioni dei film da vedere con uscita sconosciuta,
// futura o recente (ultimi 60 giorni).
export async function aggiornaUscite() {
  if (!puoChiedereATmdb() || !unaVoltaAlGiorno('controllo-uscite')) return;
  const daQui = archivio.spostaData(archivio.oggi(), -60);
  const daAggiornare = archivio.opere().filter(o => {
    if (!o.tmdbId || !o.infoCompleta || (o.stato !== 'da-vedere' && o.stato !== 'da-rivedere')) return false;
    const data = archivio.dataUscita(o);
    return !data || data >= daQui;
  });
  for (const o of daAggiornare) await completaFilm(o.id);
}

// Film inseriti a mano perché TMDb non li conosceva ancora: una volta al giorno
// li cerco. Se ne trovo uno con lo stesso titolo e lo stesso anno (±1), lo
// propongo; il collegamento avviene solo se confermi.
const SOGLIA_TITOLO = 0.8;
export async function cercaFilmAManoSuTmdb({ subito = false } = {}) {
  if (!puoChiedereATmdb()) return;
  if (!subito && !unaVoltaAlGiorno('cerca-film-a-mano')) return;
  const unAnnoFa = new Date(Date.now() - 365 * 24 * UN_ORA).toISOString();
  const daCercare = archivio.opere().filter(o => o.manuale
    && (o.stato === 'da-vedere' || o.stato === 'da-rivedere')
    && (o.info.dataUscita || (o.aggiuntoIl || '') >= unAnnoFa));
  for (const o of daCercare) {
    try {
      const proposta = await propostaPer(o);
      archivio.impostaPropostaTmdb(o.id, proposta);
    } catch (errore) {
      console.warn('Ricerca su TMDb non riuscita per', o.info.titolo, errore.message);
    }
  }
}

// Il risultato TMDb più somigliante a un film inserito a mano (o null).
export async function propostaPer(o) {
  const anno = o.info.anno;
  // Senza anno: solo film recenti o ancora senza data (un film annunciato, non un classico omonimo).
  const annoGiusto = r => (anno ? !r.anno || Math.abs(r.anno - anno) <= 1 : !r.anno || r.anno >= new Date().getFullYear() - 1);
  const risultati = await tmdb.cercaFilm(o.info.titolo);
  const rifiutati = new Set(o.tmdbRifiutati || []);
  const buono = risultati.find(r => !rifiutati.has(r.tmdbId)
    && tmdb.somiglianzaCon(o.info.titolo, r) >= SOGLIA_TITOLO
    && annoGiusto(r));
  if (!buono) return null;
  const { voti, ...proposta } = buono;
  return proposta;
}

// Aggiorna le piattaforme quando apri la scheda (al massimo una volta l'ora).
export async function aggiornaPiattaformeFilm(id) {
  const o = archivio.opera(id);
  if (!o?.tmdbId || !tmdb.haChiave()) return;
  const ultima = Date.parse(o.piattaforme.aggiornateIl || 0) || 0;
  if (Date.now() - ultima < UN_ORA) return;
  try {
    archivio.impostaPiattaforme(id, await tmdb.piattaformeFilm(o.tmdbId));
  } catch (errore) {
    console.warn('Piattaforme non aggiornate per', id, errore.message);
  }
}
