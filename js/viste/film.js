// Scheda di un film del tuo archivio.

import { h, icona, avviso, apriFoglio, formattaData, formattaDurata, nomePaese, normalizza, stelle, dataBreve } from '../ui.js';
import {
  locandina, logoPiattaforma, descrizioneStato, segnoStato, apriSceltaStato, apriGiudizio, fotoPersona, campoRicerca,
} from '../componenti.js';
import * as archivio from '../archivio.js';
import { immagine, haChiave, elencoPiattaforme, registiDi, cercaFilm } from '../tmdb.js';
import { completaFilm, aggiornaPiattaformeFilm } from '../servizi.js';
import { rigaRisultato } from './aggiungi.js';

function tornaIndietro() {
  if (history.length > 1) history.back();
  else location.replace('#/');
}

const pulsanteIndietro = () =>
  h('button', { type: 'button', class: 'indietro', 'aria-label': 'Indietro', onclick: tornaIndietro }, icona('indietro'));

function sezione(titolo, ...contenuto) {
  return h('section', { class: 'sezione' }, h('h2', null, titolo), ...contenuto);
}

export function vistaFilm(id) {
  const el = h('article', { class: 'vista film' });

  function disegna() {
    const o = archivio.opera(id);
    if (!o) {
      el.replaceChildren(pulsanteIndietro(), h('div', { class: 'vuoto' },
        h('p', null, 'Questo film non è nel tuo archivio.'),
        h('a', { class: 'pulsante', href: '#/' }, 'Torna alla libreria')));
      return;
    }
    // Le parti vuote (false/null) non vanno mostrate.
    el.replaceChildren(...contenuto(o).filter(parte => parte instanceof Node));
  }

  disegna();
  // null = è cambiato tutto l'archivio (per esempio, novità arrivate dall'altro dispositivo).
  const stacca = archivio.ascolta(cambiato => { if (cambiato === id || cambiato === null) disegna(); });
  return {
    el,
    smonta: stacca,
    montata() {
      const o = archivio.opera(id);
      if (!o) return;
      // Informazioni mancanti? Le scarico. Altrimenti aggiorno solo le piattaforme.
      if (!o.infoCompleta) completaFilm(id);
      else aggiornaPiattaformeFilm(id);
    },
  };
}

function contenuto(o) {
  const i = o.info;
  const regia = i.regia || [];
  const musica = i.musica || [];
  const meta = [i.anno, formattaDurata(i.durata), (i.generi || []).slice(0, 3).join(', ')].filter(Boolean).join(' · ');

  return [
    pulsanteIndietro(),
    h('div', {
      class: 'film-sfondo' + (i.sfondo ? '' : ' senza-immagine'),
      style: i.sfondo ? { backgroundImage: `url("${immagine(i.sfondo, 'w780')}")` } : null,
    }),
    h('header', { class: 'film-testa' },
      h('div', { class: 'film-locandina' }, locandina(i.locandina, 'w342', i.titolo)),
      h('div', { class: 'film-titoli' },
        h('h1', null, i.titolo),
        i.titoloOriginale && i.titoloOriginale !== i.titolo && h('p', { class: 'titolo-originale' }, i.titoloOriginale),
        meta && h('p', { class: 'meta' }, meta),
        regia.length > 0 && h('p', { class: 'meta' }, 'Regia di ', regia.map((p, n) => [
          n > 0 && ', ',
          p.id ? h('a', { class: 'link-persona', href: `#/persona/${p.id}` }, p.nome) : p.nome,
        ])),
        o.voto ? stelle(o.voto) : null)),
    !o.infoCompleta && h('p', { class: 'nota' }, haChiave()
      ? 'Sto recuperando le informazioni da TMDb…'
      : 'Inserisci la chiave TMDb nelle Impostazioni per completare le informazioni.'),
    o.manuale && o.propostaTmdb && riquadroProposta(o),
    pannelloAzioni(o),
    o.stato !== 'da-vedere' && sezioneRecensione(o),
    sezioneTrama(o),
    i.cast?.length > 0 && sezione('Cast', elencoPersone(i.cast.map(p => ({ ...p, ruolo: p.personaggio })))),
    (regia.length > 0 || musica.length > 0) && sezione('Regia e musica', elencoPersone([
      ...regia.map(p => ({ ...p, ruolo: 'Regia' })),
      ...musica.map(p => ({ ...p, ruolo: 'Musica' })),
    ])),
    sezionePiattaforme(o),
    sezioneDettagli(o),
    h('div', { class: 'zona-rimozione' },
      o.manuale && h('p', { class: 'nota' }, 'Film inserito a mano (non è su TMDb).'),
      o.manuale && h('a', { class: 'pulsante secondario', href: `#/film/${o.id}/modifica` }, icona('matita'), 'Modifica i dati del film'),
      o.manuale && h('button', { type: 'button', class: 'pulsante secondario', onclick: () => apriCercaSuTmdb(o.id) },
        icona('cerca'), 'Cerca su TMDb'),
      h('button', { type: 'button', class: 'pulsante-testo pericolo', onclick: () => chiediRimozione(o) },
        'Rimuovi dall\'archivio')),
  ];
}

// Trama: le lunghe si mostrano accorciate, con "Mostra di più".
const TRAMA_LUNGA = 260;
const trameAperte = new Set(); // ricordate finché l'app è aperta

function sezioneTrama(o) {
  const i = o.info;
  if (!i.trama) return null;
  const lunga = i.trama.length > TRAMA_LUNGA;
  const testo = h('p', { class: 'trama' + (lunga && !trameAperte.has(o.id) ? ' chiusa' : '') },
    i.tramaLingua === 'en' && h('span', { class: 'lingua', title: 'Trama disponibile solo in inglese' }, 'EN'),
    i.trama);
  const pulsante = lunga && h('button', {
    type: 'button', class: 'pulsante-testo cambia mostra-di-piu',
    onclick: () => {
      const apri = !trameAperte.has(o.id);
      if (apri) trameAperte.add(o.id); else trameAperte.delete(o.id);
      testo.classList.toggle('chiusa', !apri);
      pulsante.textContent = apri ? 'Mostra meno' : 'Mostra di più';
    },
  }, trameAperte.has(o.id) ? 'Mostra meno' : 'Mostra di più');
  return sezione('Trama', testo, pulsante);
}

// La Mensola: un tocco per mettere o togliere (con "Annulla" per i ripensamenti).
function pulsanteMensola(o) {
  const sopra = archivio.sullaMensola(o);
  const metti = () => {
    if (archivio.mettiSullaMensola(o.id) === 'piena') {
      avviso(`La Mensola è piena (${archivio.limiteMensola()} film): togline uno per fare posto.`, { azione: { testo: 'Apri', href: '#/' } });
      return;
    }
    avviso(`Sulla Mensola · ${archivio.filmSullaMensola().length} di ${archivio.limiteMensola()}`, { azione: { testo: 'Annulla', fai: () => archivio.togliDallaMensola(o.id) } });
  };
  const togli = () => {
    const posto = o.mensola.posizione;
    archivio.togliDallaMensola(o.id);
    avviso('Tolto dalla Mensola', { azione: { testo: 'Annulla', fai: () => archivio.mettiSullaMensola(o.id, posto) } });
  };
  return h('button', {
    type: 'button', class: 'pulsante-mensola' + (sopra ? ' sopra' : ''), 'aria-pressed': String(sopra),
    onclick: sopra ? togli : metti,
  }, icona('mensola'),
  h('span', { class: 'pulsante-stato-testo' }, sopra ? 'Sulla Mensola' : 'Metti sulla Mensola'),
  h('span', { class: 'cambia' }, sopra ? 'Togli' : ''));
}

function pannelloAzioni(o) {
  const parti = [];

  // Lo stato occupa un solo spazio: toccandolo si sceglie stato e priorità.
  const descrizione = descrizioneStato(o);
  parti.push(h('button', { type: 'button', class: 'pulsante-stato', onclick: () => apriSceltaStato(o) },
    segnoStato(descrizione),
    h('span', { class: 'pulsante-stato-testo' },
      h('span', { class: 'etichetta-piccola' }, 'Stato'),
      h('span', null, descrizione.testo)),
    h('span', { class: 'cambia' }, 'Cambia')));

  // Pulsante grande: "Segna come visto" finché non l'hai visto, poi "Rivisto".
  if (o.stato === 'da-vedere' || o.stato === 'da-rivedere') {
    parti.push(h('button', {
      type: 'button', class: 'pulsante largo grande',
      onclick: () => {
        archivio.segnaVisto(o.id);
        apriGiudizio(o.id, { titolo: 'Com\'era?', messaggio: `Segnato come visto oggi: «${o.info.titolo}»` });
      },
    }, icona('spunta'), 'Segna come visto'));
  } else if (o.stato === 'visto') {
    const giaOggi = o.visioni.includes(archivio.oggi());
    parti.push(h('button', {
      type: 'button', class: 'pulsante largo grande', disabled: giaOggi,
      onclick: () => {
        archivio.segnaVisto(o.id);
        avviso(`Visione registrata: è la ${archivio.opera(o.id).visioni.length}ª`);
      },
    }, icona(giaOggi ? 'spunta' : 'ripeti'), giaOggi ? 'Visto oggi' : 'Rivisto'));
  }

  // Solo l'ultima visione, con il numero totale; "Modifica" le mostra tutte.
  if (o.visioni.length || o.stato === 'visto') {
    const ultima = archivio.ultimaVisione(o);
    const quante = o.visioni.length;
    parti.push(h('div', { class: 'riga-visioni' },
      h('p', { class: 'visioni' }, !ultima ? 'Nessuna data di visione' : [
        quante === 1 ? 'Visto il ' : 'Ultima visione: ', h('strong', null, formattaData(ultima)),
        quante > 1 && h('span', { class: 'contatore' }, `${quante} visioni`),
      ]),
      h('button', { type: 'button', class: 'pulsante-testo cambia', onclick: () => apriDate(o.id) },
        ultima ? 'Modifica' : 'Aggiungi')));
  }

  // Solo i film già visti possono andare sulla Mensola (ma uno che c'è già si può sempre togliere).
  if (o.stato === 'visto' || o.stato === 'da-rivedere' || archivio.sullaMensola(o)) parti.push(pulsanteMensola(o));

  return h('section', { class: 'pannello-azioni' }, ...parti);
}

// La recensione si legge e basta: per cambiarla si tocca "Modifica"
// (così non si modifica per sbaglio scorrendo la pagina).
function sezioneRecensione(o) {
  const imp = archivio.impostazioni();
  const frase = o.voto ? imp.voti.find(v => v.valore === o.voto)?.frase : null;
  const riconoscimenti = imp.riconoscimenti.filter(r => o.riconoscimenti.includes(r.id));
  const vuota = !o.voto && !riconoscimenti.length && !o.commento;
  const modifica = () => apriGiudizio(o.id);

  return h('section', { class: 'sezione' },
    h('div', { class: 'titolo-sezione' },
      h('h2', null, 'Recensione'),
      !vuota && h('button', { type: 'button', class: 'pulsante-testo cambia', onclick: modifica }, 'Modifica')),
    vuota
      ? h('button', { type: 'button', class: 'pulsante secondario largo', onclick: modifica }, icona('matita'), 'Scrivi la recensione')
      : h('div', { class: 'recensione' },
          o.voto && h('div', { class: 'recensione-voto' },
            h('span', { class: 'stelle grandi', 'aria-label': `${o.voto} stelle su 5` }, '★'.repeat(o.voto) + '☆'.repeat(5 - o.voto)),
            frase && h('span', { class: 'recensione-frase' }, frase)),
          riconoscimenti.length > 0 && h('div', { class: 'pillole' },
            riconoscimenti.map(r => h('span', { class: 'pillola attiva' }, r.nome))),
          o.commento && h('p', { class: 'recensione-commento' }, o.commento)));
}

function sezionePiattaforme(o) {
  const p = archivio.piattaformeVisibili(o);
  const correggi = h('button', { type: 'button', class: 'pulsante-testo cambia correggi', onclick: () => apriPiattaforme(o.id) },
    icona('matita'), 'Correggi');
  if (!p) {
    const messaggio = o.manuale ? 'Nessuna piattaforma indicata: puoi aggiungerla tu con «Correggi».'
      : !haChiave() ? 'Serve la chiave TMDb per sapere dove vederlo.'
      : navigator.onLine === false ? 'Piattaforme non ancora disponibili: sei offline.'
        : 'Sto cercando le piattaforme…';
    return sezione('Dove vederlo', h('p', { class: 'nota' }, messaggio), correggi);
  }
  // Al cinema: con la data se deve ancora uscire.
  const cinema = p.cinema.map(x => ({
    ...x, nome: x.dal && x.dal > archivio.oggi() ? `Cinema · dal ${dataBreve(x.dal)}` : x.nome,
  }));
  const gruppi = [
    ['Al cinema', cinema],
    ['Abbonamento', p.abbonamento],
    ['Gratis', p.gratis],
    ['Noleggio', p.noleggio],
    ['Acquisto', p.acquisto],
  ].filter(([, elenco]) => elenco.length);

  return sezione('Dove vederlo',
    gruppi.length
      ? gruppi.map(([nome, elenco]) => h('div', { class: 'gruppo-piattaforme' },
          h('div', { class: 'etichetta' }, nome),
          h('div', { class: 'piattaforme' }, elenco.map(x => logoPiattaforma(x, { conNome: true })))))
      : h('p', { class: 'nota' }, 'Al momento non risulta disponibile in Italia.'),
    !o.manuale && h('p', { class: 'fonte' },
      'Dati JustWatch',
      p.aggiornateIl && ` · aggiornati il ${formattaData(p.aggiornateIl)}`,
      p.link && [' · ', h('a', { href: p.link, target: '_blank', rel: 'noopener' }, 'dettagli')]),
    correggi,
  );
}

// Foto e nomi in fila; un tocco apre la scheda della persona.
function elencoPersone(persone) {
  return h('div', { class: 'persone' }, persone.map(p =>
    h(p.id ? 'a' : 'div', { class: 'persona', href: p.id ? `#/persona/${p.id}` : null },
      fotoPersona(p),
      h('div', { class: 'persona-nome' }, p.nome),
      p.ruolo && h('div', { class: 'persona-ruolo' }, p.ruolo))));
}

function sezioneDettagli(o) {
  const i = o.info;
  const righe = [
    ['Titolo originale', i.titoloOriginale && i.titoloOriginale !== i.titolo ? i.titoloOriginale : null],
    ['Uscita', formattaData(archivio.dataUscita(o)) || i.anno], // in Italia, se si sa
    ['Durata', formattaDurata(i.durata)],
    ['Generi', (i.generi || []).join(', ')],
    ['Paese', (i.paesi || []).map(nomePaese).join(', ')],
    ['Saga', i.collezione?.nome],
  ].filter(([, valore]) => valore);
  if (!righe.length) return null;
  return sezione('Dettagli', h('dl', { class: 'dettagli' },
    righe.flatMap(([nome, valore]) => [h('dt', null, nome), h('dd', null, valore)])));
}

function chiediRimozione(o) {
  if (!confirm(`Rimuovere «${o.info.titolo}» dall'archivio?`)) return;
  archivio.rimuovi(o.id);
  avviso('Film rimosso dall\'archivio');
  tornaIndietro();
}

// ---------------------------------------------------------------- film a mano comparso su TMDb

// "L'ho trovato su TMDb: è questo?" Collegare porta locandina, cast e piattaforme
// e tiene tutte le tue scelte; "No" non lo ripropone più.
function riquadroProposta(o) {
  const r = o.propostaTmdb;
  const giaPresente = archivio.opera(archivio.idFilm(r.tmdbId));
  const sotto = h('p', { class: 'nota' }, [r.anno ?? 'anno sconosciuto', r.titoloOriginale !== r.titolo && r.titoloOriginale].filter(Boolean).join(' · '));
  registiDi(r.tmdbId)
    .then(registi => { if (registi.length) sotto.append(` · ${registi.join(', ')}`); })
    .catch(() => { /* senza regista va bene lo stesso */ });

  return h('section', { class: 'proposta-tmdb' },
    h('div', { class: 'etichetta' }, 'L\'ho trovato su TMDb'),
    h('div', { class: 'proposta-corpo' },
      h('div', { class: 'proposta-locandina' }, locandina(r.locandina, 'w154', r.titolo)),
      h('div', null,
        h('p', { class: 'proposta-titolo' }, giaPresente ? 'È già nel tuo archivio' : 'È questo?'),
        h('strong', null, r.titolo),
        sotto)),
    giaPresente
      ? h('div', { class: 'azioni due' },
          h('button', { type: 'button', class: 'pulsante secondario', onclick: () => archivio.rifiutaPropostaTmdb(o.id) }, 'Non è lui'),
          h('button', { type: 'button', class: 'pulsante', onclick: () => eliminaDoppione(o, giaPresente) }, 'Tieni quello di TMDb'))
      : h('div', { class: 'azioni due' },
          h('button', { type: 'button', class: 'pulsante secondario', onclick: () => archivio.rifiutaPropostaTmdb(o.id) }, 'No'),
          h('button', { type: 'button', class: 'pulsante', onclick: () => collega(o.id, r) }, icona('spunta'), 'Sì, è lui')));
}

function collega(idMano, r) {
  const o = archivio.collegaATmdb(idMano, r);
  if (!o) return;
  completaFilm(o.id);
  location.replace(`#/film/${o.id}`);
  avviso(`Collegato a TMDb: «${r.titolo}»`);
}

// Il film era già stato aggiunto da TMDb: la copia a mano è un doppione.
function eliminaDoppione(o, tmdbFilm) {
  if (!confirm(`Eliminare la copia inserita a mano di «${o.info.titolo}»? Resta quella di TMDb (le tue scelte sulla copia a mano si perdono).`)) return;
  archivio.rimuovi(o.id);
  location.replace(`#/film/${tmdbFilm.id}`);
  avviso('Copia a mano eliminata');
}

// Ricerca su TMDb a richiesta, per collegare subito un film inserito a mano.
function apriCercaSuTmdb(id) {
  const o = archivio.opera(id);
  if (!o) return;
  if (!haChiave()) { avviso('Serve la chiave TMDb (Impostazioni).'); return; }
  const stato = h('p', { class: 'nota', 'aria-live': 'polite' });
  const elenco = h('div', { class: 'risultati' });
  let controllo = null;
  let timer = null;

  async function cerca() {
    clearTimeout(timer);
    const testo = ricerca.input.value.trim();
    controllo?.abort();
    if (testo.length < 2) { stato.textContent = ''; elenco.replaceChildren(); return; }
    const mio = new AbortController();
    controllo = mio;
    stato.textContent = 'Cerco…';
    try {
      const risultati = await cercaFilm(testo, mio.signal);
      if (controllo !== mio) return;
      stato.textContent = risultati.length ? 'Tocca il film giusto per collegarlo.' : 'Non è ancora su TMDb. Riprova più avanti: lo cerco anche da solo ogni giorno.';
      elenco.replaceChildren(...risultati.map((r, i) => rigaRisultato(r, i, mio.signal, scelto => {
        if (archivio.opera(archivio.idFilm(scelto.tmdbId))) {
          avviso('Questo film è già nel tuo archivio.');
          return;
        }
        if (!confirm(`Collegare «${o.info.titolo}» a «${scelto.titolo}»${scelto.anno ? ` (${scelto.anno})` : ''}? Arrivano locandina, cast e piattaforme; le tue scelte restano.`)) return;
        foglio.chiudi();
        collega(id, scelto);
      })));
    } catch (errore) {
      if (errore.name === 'AbortError' || controllo !== mio) return;
      stato.className = 'nota errore';
      stato.textContent = errore.message;
    }
  }

  const ricerca = campoRicerca({
    value: o.info.titolo, 'aria-label': 'Titolo da cercare su TMDb',
    oninput: () => { clearTimeout(timer); timer = setTimeout(cerca, 350); },
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); cerca(); ricerca.input.blur(); } },
  });
  const foglio = apriFoglio(h('div', { class: 'foglio-cerca-tmdb' },
    h('h2', null, 'Cerca su TMDb'),
    ricerca.el, stato, elenco),
  { alChiudere: () => { clearTimeout(timer); controllo?.abort(); } });
  cerca();
}

// ---------------------------------------------------------------- correzione date

function apriDate(id) {
  const date = [...(archivio.opera(id)?.visioni || [])].sort().reverse();
  const oggi = archivio.oggi();
  const elenco = h('div', { class: 'elenco-date' });
  const salva = () => archivio.impostaVisioni(id, date);

  function disegna() {
    elenco.replaceChildren(...date.map((data, i) => h('div', { class: 'riga-data' },
      h('input', {
        type: 'date', class: 'campo', value: data, max: oggi, 'aria-label': 'Data di visione',
        onchange: e => { date[i] = e.target.value; salva(); },
      }),
      h('button', {
        type: 'button', class: 'pulsante-icona', 'aria-label': 'Togli questa data',
        onclick: () => { date.splice(i, 1); salva(); disegna(); },
      }, icona('chiudi')))));
    if (!date.length) elenco.append(h('p', { class: 'nota' }, 'Nessuna data registrata.'));
  }

  function aggiungi() {
    // Prima proposta: oggi. Se oggi c'è già, una riga vuota da compilare.
    date.unshift(date.includes(oggi) ? '' : oggi);
    salva();
    disegna();
    const primo = elenco.querySelector('input');
    if (primo && !primo.value) {
      primo.focus();
      try { primo.showPicker?.(); } catch { /* non tutti i browser lo permettono */ }
    }
  }

  disegna();
  const foglio = apriFoglio(h('div', { class: 'foglio-date' },
    h('h2', null, 'Date di visione'),
    h('p', { class: 'nota' }, 'Tocca una data per correggerla.'),
    elenco,
    h('div', { class: 'azioni due' },
      h('button', { type: 'button', class: 'pulsante secondario', onclick: aggiungi }, icona('aggiungi'), 'Aggiungi'),
      h('button', { type: 'button', class: 'pulsante', onclick: () => foglio.chiudi() }, 'Fatto'))));
}

// ---------------------------------------------------------------- correzione piattaforme

const CATEGORIE = ['abbonamento', 'gratis', 'noleggio', 'acquisto'];

function apriPiattaforme(id) {
  const attuali = h('div', { class: 'elenco-piattaforme' });
  const catalogo = h('div', { class: 'elenco-piattaforme' });
  const stato = h('p', { class: 'nota' }, 'Carico l\'elenco delle piattaforme…');
  let tutte = null;
  let filtro = '';

  const ricerca = campoRicerca({
    placeholder: 'Cerca una piattaforma', 'aria-label': 'Cerca una piattaforma',
    oninput: () => { filtro = normalizza(ricerca.input.value.trim()); disegnaCatalogo(); },
  });

  function riga(p, dettaglio, pulsante, spenta = false) {
    return h('div', { class: 'riga-piattaforma' + (spenta ? ' spenta' : '') },
      logoPiattaforma(p),
      h('span', { class: 'riga-piattaforma-nome' }, h('span', null, p.nome), dettaglio && h('small', null, dettaglio)),
      pulsante);
  }
  const pulsantino = (testo, azione) =>
    h('button', { type: 'button', class: 'pulsante secondario piccolo', onclick: azione }, testo);

  // Piattaforme trovate in automatico (si possono nascondere) e quelle aggiunte da te.
  function disegnaAttuali() {
    const o = archivio.opera(id);
    if (!o) return;
    const { auto, aggiunte, nascoste } = o.piattaforme;
    const trovate = new Map();
    for (const categoria of CATEGORIE) {
      for (const p of auto?.[categoria] || []) {
        if (!trovate.has(p.id)) trovate.set(p.id, { ...p, categorie: [] });
        trovate.get(p.id).categorie.push(categoria);
      }
    }
    // Il cinema trovato in automatico (dalla data di uscita in sala).
    const cinemaAuto = archivio.alCinema(o);
    if (cinemaAuto) {
      trovate.set(archivio.CINEMA, { ...archivio.PIATTAFORMA_CINEMA, categorie: [cinemaAuto.dal ? `in sala dal ${dataBreve(cinemaAuto.dal)}` : 'in sala'] });
    }
    const righe = [
      ...[...trovate.values()].map(p => {
        const nascosta = nascoste.includes(p.id);
        return riga(p, p.categorie.join(', ') + (nascosta ? ' · nascosta' : ''),
          pulsantino(nascosta ? 'Mostra' : 'Nascondi', () => { archivio.nascondiPiattaforma(id, p.id, !nascosta); aggiorna(); }),
          nascosta);
      }),
      ...aggiunte.filter(p => !trovate.has(p.id)).map(p => riga(p, 'aggiunta da te',
        pulsantino('Togli', () => { archivio.togliPiattaformaAggiunta(id, p.id); aggiorna(); }))),
    ];
    attuali.replaceChildren(...(righe.length ? righe : [h('p', { class: 'nota' }, 'Nessuna piattaforma per ora.')]));
  }

  // Il cinema è sempre il primo, anche se l'elenco di TMDb non è ancora arrivato.
  function disegnaCatalogo() {
    const o = archivio.opera(id);
    const presenti = new Set([
      ...CATEGORIE.flatMap(categoria => (o.piattaforme.auto?.[categoria] || []).map(p => p.id)),
      ...o.piattaforme.aggiunte.map(p => p.id),
      ...(archivio.alCinema(o) ? [archivio.CINEMA] : []),
    ]);
    const scelte = [archivio.PIATTAFORMA_CINEMA, ...(tutte || [])]
      .filter(p => !presenti.has(p.id) && (!filtro || normalizza(p.nome).includes(filtro)));
    catalogo.replaceChildren(...scelte.slice(0, filtro ? 30 : 12).map(p => riga(p, null,
      pulsantino('Aggiungi', () => {
        archivio.aggiungiPiattaforma(id, p);
        aggiorna(); // la piattaforma compare subito nell'elenco "Su questo film"
      }))));
    if (!scelte.length && tutte) catalogo.append(h('p', { class: 'nota' }, 'Nessuna piattaforma trovata.'));
  }

  function aggiorna() { disegnaAttuali(); disegnaCatalogo(); }

  disegnaAttuali();
  disegnaCatalogo();
  elencoPiattaforme()
    .then(elenco => { tutte = elenco; stato.hidden = true; disegnaCatalogo(); })
    .catch(errore => { stato.className = 'nota errore'; stato.textContent = errore.message; });

  const foglio = apriFoglio(h('div', { class: 'foglio-piattaforme' },
    h('h2', null, 'Correggi le piattaforme'),
    h('p', { class: 'nota' }, 'Le tue correzioni restano anche quando i dati vengono aggiornati.'),
    h('div', { class: 'etichetta' }, 'Su questo film'),
    attuali,
    h('div', { class: 'etichetta' }, 'Aggiungi una piattaforma'),
    ricerca.el,
    stato,
    catalogo,
    h('button', { type: 'button', class: 'pulsante largo', onclick: () => foglio.chiudi() }, 'Fatto')));
}
