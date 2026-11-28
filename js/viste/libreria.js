// Le pagine elenco:
// - la Home: in alto la Mensola, sotto "In arrivo" e "Da vedere" in anteprima
//   (una fila di locandine scelte a caso, con la freccia verso la pagina completa);
// - "Da vedere" (con quelli da rivedere), divisi per priorità;
// - "In arrivo": i film da vedere che escono, o sono usciti, entro un mese da oggi;
// - "Visti" e "Abbandonati".

import { h, icona, vuoto, normalizza } from '../ui.js';
import { griglia, intestazione, cardFilm, campoRicerca } from '../componenti.js';
import * as archivio from '../archivio.js';
import { haChiave } from '../tmdb.js';
import { preimpostaRicerca } from './aggiungi.js';
import { sezioneMensola, colonneMensola } from './mensola.js';

const DA_VEDERE = ['da-vedere', 'da-rivedere'];

export const PAGINE = {
  home: {
    titolo: 'PonciFilm',
    home: true, // con la Mensola in cima e la ricerca dietro la lente
  },
  'da-vedere': {
    titolo: 'Da vedere',
    stati: DA_VEDERE,
    vuoto: 'Nessun film da vedere. Tocca + per aggiungerne uno.',
    indietro: true,
  },
  'in-arrivo': {
    titolo: 'In arrivo',
    vuoto: 'Nessun film da vedere esce nei prossimi 30 giorni, né è uscito negli ultimi 30.',
    indietro: true,
  },
  visti: {
    titolo: 'Visti',
    stati: ['visto'],
    vuoto: 'Non hai ancora segnato nessun film come visto.',
    ricerca: true,
  },
  abbandonati: {
    titolo: 'Abbandonati',
    stati: ['abbandonato'],
    vuoto: 'Nessun film abbandonato.',
    indietro: true, // raggiungibile solo dalle Impostazioni
    ricerca: true,
  },
};

// Testo cercato in ogni pagina (resta quando torni indietro da una scheda).
const ricerche = {};

// Quante locandine nelle anteprime della Home.
const IN_ANTEPRIMA = 10;

const perAggiunta = (a, b) => (b.aggiuntoIl || '').localeCompare(a.aggiuntoIl || '');
const perModifica = (a, b) => (b.modificatoIl || '').localeCompare(a.modificatoIl || '');
const perTitolo = (a, b) => a.info.titolo.localeCompare(b.info.titolo, 'it');
const perVisione = (a, b) =>
  (archivio.ultimaVisione(b) || '').localeCompare(archivio.ultimaVisione(a) || '') || perAggiunta(a, b);
const perUscita = (a, b) => archivio.dataUscita(a).localeCompare(archivio.dataUscita(b)) || perTitolo(a, b);

const quantiFilm = n => (n === 1 ? '1 film' : `${n} film`);

// Cerca nel titolo (italiano e originale) e nei nomi di regista, compositore e attori.
function corrisponde(o, testo) {
  const i = o.info;
  const persone = [...(i.regia || []), ...(i.musica || []), ...(i.cast || [])].map(p => p.nome);
  return [i.titolo, i.titoloOriginale, ...persone].some(t => normalizza(t).includes(testo));
}

export function vistaElenco(pagina) {
  const conf = PAGINE[pagina] ?? PAGINE.home;
  ricerche[pagina] ??= '';

  // Ordine casuale delle anteprime: deciso una volta quando apri la Home, così
  // le locandine non saltano a ogni salvataggio o sincronizzazione.
  const caso = new Map();
  const casuale = o => {
    if (!caso.has(o.id)) caso.set(o.id, Math.random());
    return caso.get(o.id);
  };

  const ricerca = (conf.home || conf.ricerca) && campoRicerca({
    placeholder: 'Cerca titolo, regista, attore', value: ricerche[pagina], 'aria-label': 'Cerca nel tuo archivio',
    oninput: e => { ricerche[pagina] = e.target.value; disegna(); },
    onkeydown: e => { if (e.key === 'Enter') e.target.blur(); },
    // Nella Home la ricerca si richiude se la lasci vuota.
    onblur: () => { if (conf.home && !ricerche[pagina].trim()) ricerca.el.hidden = true; },
  });
  if (conf.home) ricerca.el.hidden = !ricerche[pagina];

  const lente = conf.home && h('button', {
    type: 'button', class: 'pulsante-icona', 'aria-label': 'Cerca nel tuo archivio',
    onclick: () => { ricerca.el.hidden = false; ricerca.input.focus(); },
  }, icona('cerca'));

  const riepilogo = h('p', { class: 'riepilogo' });
  const contenuto = h('div', { class: 'contenuto' });
  const el = h('section', { class: 'vista' + (conf.home ? ' home' : '') },
    intestazione(conf.titolo, conf.indietro ? { indietro: true } : { impostazioni: true, altri: lente }),
    !conf.home && riepilogo, ricerca && ricerca.el, contenuto);

  function benvenuto() {
    if (!haChiave()) {
      return h('div', { class: 'scheda-info' },
        h('h2', null, 'Benvenuto in PonciFilm'),
        h('p', null, 'Per cercare i film serve una chiave gratuita di TMDb, l\'archivio online da cui arrivano locandine, cast e piattaforme.'),
        h('a', { class: 'pulsante', href: '#/impostazioni/tmdb' }, 'Inserisci la chiave'));
    }
    return h('div', { class: 'scheda-info' },
      h('h2', null, 'L\'archivio è vuoto'),
      h('p', null, 'Tocca + in basso e cerca il primo film.'),
      h('a', { class: 'pulsante', href: '#/aggiungi' }, 'Aggiungi un film'));
  }

  function aggiornaRiepilogo(elenco) {
    const rivedere = elenco.filter(o => o.stato === 'da-rivedere').length;
    riepilogo.textContent = pagina === 'in-arrivo'
      ? 'Film da vedere che escono nei prossimi 30 giorni o sono usciti negli ultimi 30.'
      : [quantiFilm(elenco.length), rivedere ? `${rivedere} da rivedere` : null].filter(Boolean).join(' · ');
  }

  // Divisi per priorità: aiuta a scegliere cosa guardare stasera.
  function perPriorita(elenco) {
    return archivio.impostazioni().priorita.map(p => {
      const gruppo = elenco.filter(o => archivio.prioritaDi(o) === p.id).sort(perAggiunta);
      if (!gruppo.length) return null;
      return h('div', { class: 'gruppo' },
        h('h3', { class: 'titolo-gruppo' },
          h('span', { class: 'pallino', style: { background: p.colore } }),
          p.nome,
          h('span', { class: 'conteggio' }, gruppo.length)),
        griglia(gruppo, { mostraPiattaforme: true }));
    }).filter(Boolean);
  }

  // In arrivo: prima quelli che devono ancora uscire (dal più vicino), poi quelli usciti da poco.
  function perUscite(elenco) {
    const oggi = archivio.oggi();
    const prossimi = elenco.filter(o => archivio.dataUscita(o) >= oggi).sort(perUscita);
    const usciti = elenco.filter(o => archivio.dataUscita(o) < oggi).sort((a, b) => perUscita(b, a));
    return [['Prossime uscite', prossimi], ['Usciti da poco', usciti]]
      .filter(([, gruppo]) => gruppo.length)
      .map(([titolo, gruppo]) => h('div', { class: 'gruppo' },
        h('h3', { class: 'titolo-gruppo' }, titolo, h('span', { class: 'conteggio' }, gruppo.length)),
        griglia(gruppo, { mostraUscita: true, mostraPiattaforme: true })));
  }

  // Anteprima in Home: titolo con freccia e una fila di locandine che scorre di lato.
  function anteprima({ titolo, href, elenco, testoVuoto, opzioni }) {
    const scelti = [...elenco].sort((a, b) => casuale(a) - casuale(b)).slice(0, IN_ANTEPRIMA);
    return h('section', { class: 'sezione-anteprima' },
      h('a', { class: 'testa-sezione testa-link', href },
        h('h2', null, titolo),
        h('span', { class: 'conteggio' }, elenco.length ? quantiFilm(elenco.length) : ''),
        icona('avanti', 'icona freccia-sezione')),
      scelti.length
        ? h('div', { class: 'fila' },
            scelti.map(o => cardFilm(o, opzioni)),
            elenco.length > scelti.length && h('a', { class: 'card-tutti', href },
              h('span', null, 'Vedi tutti'), h('span', { class: 'conteggio' }, quantiFilm(elenco.length)), icona('avanti')))
        : h('p', { class: 'nota sezione-vuota' }, testoVuoto));
  }

  // Film inseriti a mano che nel frattempo sono comparsi su TMDb: da confermare.
  function avvisoProposte(tutte) {
    const conProposta = tutte.filter(o => o.manuale && o.propostaTmdb);
    if (!conProposta.length) return null;
    const primo = conProposta[0];
    const testo = conProposta.length === 1
      ? `«${primo.info.titolo}» è comparso su TMDb`
      : `${conProposta.length} film inseriti a mano sono comparsi su TMDb`;
    return h('a', { class: 'avviso-proposte', href: `#/film/${primo.id}` },
      icona('cerca'), h('span', null, testo), h('span', { class: 'cambia' }, 'Controlla'));
  }

  function disegna() {
    const tutte = archivio.opere();
    const elenco = pagina === 'in-arrivo'
      ? tutte.filter(archivio.inArrivo)
      : tutte.filter(o => (conf.stati || []).includes(o.stato));
    aggiornaRiepilogo(elenco);
    const testo = normalizza(ricerche[pagina].trim());

    if (!tutte.length && (conf.home || pagina === 'visti')) {
      contenuto.replaceChildren(benvenuto());
      return;
    }

    // La ricerca guarda in tutto l'archivio, anche fuori da questa pagina.
    if (testo) {
      const trovate = tutte.filter(o => corrisponde(o, testo)).sort(perTitolo);
      contenuto.replaceChildren(
        trovate.length
          ? griglia(trovate, { mostraStato: true })
          : vuoto(h('p', null, 'Nessun film trovato nel tuo archivio.')),
        h('div', { class: 'centrato' }, h('a', {
          class: 'pulsante secondario', href: '#/aggiungi',
          onclick: () => preimpostaRicerca(ricerche[pagina].trim()),
        }, `Cerca «${ricerche[pagina].trim()}» su TMDb`)),
      );
      return;
    }

    if (conf.home) {
      contenuto.replaceChildren(...[
        avvisoProposte(tutte),
        sezioneMensola(),
        anteprima({
          titolo: 'In arrivo', href: '#/in-arrivo', elenco: tutte.filter(archivio.inArrivo),
          testoVuoto: 'Nessun film da vedere esce nei prossimi 30 giorni.',
          opzioni: { mostraUscita: true, mostraPiattaforme: true },
        }),
        anteprima({
          titolo: 'Da vedere', href: '#/da-vedere', elenco: tutte.filter(o => DA_VEDERE.includes(o.stato)),
          testoVuoto: 'Nessun film da vedere. Tocca + per aggiungerne uno.',
          opzioni: { mostraPiattaforme: true },
        }),
      ].filter(Boolean));
      return;
    }

    if (!elenco.length) {
      contenuto.replaceChildren(vuoto(h('p', null, conf.vuoto)));
      return;
    }

    if (pagina === 'da-vedere') contenuto.replaceChildren(...perPriorita(elenco));
    else if (pagina === 'in-arrivo') contenuto.replaceChildren(...perUscite(elenco));
    else contenuto.replaceChildren(griglia(elenco.sort(pagina === 'visti' ? perVisione : perModifica), {}));
  }

  disegna();
  const stacca = archivio.ascolta(disegna);

  // Ruotando lo schermo (o allargando la finestra) cambia il numero di copertine per ripiano.
  let colonne = colonneMensola();
  const alRidimensionamento = () => {
    if (colonneMensola() === colonne) return;
    colonne = colonneMensola();
    disegna();
  };
  if (conf.home) window.addEventListener('resize', alRidimensionamento);

  return {
    el,
    ricordaScorrimento: true,
    smonta() { stacca(); window.removeEventListener('resize', alRidimensionamento); },
  };
}
