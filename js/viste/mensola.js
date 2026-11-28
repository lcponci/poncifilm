// La Mensola: i film "sempre belli", in piedi su ripiani di legno come in una
// libreria vera.
// - In Home si guarda soltanto: un tocco su una copertina apre la scheda del film.
// - In Impostazioni → Mensola si modifica: tieni premuta una copertina e
//   trascinala per spostarla; la × la toglie (con "Annulla").

import { h, icona, avviso } from '../ui.js';
import { locandina } from '../componenti.js';
import * as archivio from '../archivio.js';

// Quante copertine per ripiano, secondo la larghezza dello schermo.
export function colonneMensola() {
  const larghezza = Math.min(window.innerWidth, 960);
  return larghezza < 520 ? 4 : larghezza < 760 ? 6 : 8;
}

const conteggio = film => h('span', { class: 'conteggio' }, `${film.length} di ${archivio.limiteMensola()}`);

// Le copertine divise per ripiano; l'ultimo si completa con posti liberi (se ce ne sono).
function ripiani(posti, quanti, colonne) {
  const liberi = Math.min(archivio.limiteMensola() - quanti, (colonne - (quanti % colonne)) % colonne);
  const tutti = [...posti];
  for (let i = 0; i < liberi; i++) tutti.push(h('div', { class: 'libro libero', 'aria-hidden': 'true' }));
  const elenco = [];
  for (let i = 0; i < tutti.length; i += colonne) elenco.push(ripiano(tutti.slice(i, i + colonne), colonne));
  return elenco;
}

function ripiano(contenuto, colonne) {
  return h('div', { class: 'ripiano' },
    h('div', { class: 'ripiano-libri', style: { gridTemplateColumns: `repeat(${colonne}, 1fr)` } }, contenuto),
    h('div', { class: 'ripiano-asse', 'aria-hidden': 'true' }));
}

function mensolaVuota(colonne) {
  return h('div', { class: 'mensola vuota' },
    ripiano([h('p', { class: 'mensola-invito' },
      'Qui vanno i film che per te sono sempre belli. Apri un film che hai visto e tocca «Metti sulla Mensola».')], colonne));
}

// ---------------------------------------------------------------- in Home (sola lettura)

export function sezioneMensola() {
  const film = archivio.filmSullaMensola();
  const colonne = colonneMensola();
  const testa = h('div', { class: 'testa-sezione' }, h('h2', null, 'La Mensola'), conteggio(film));
  if (!film.length) return h('section', { class: 'sezione-mensola' }, testa, mensolaVuota(colonne));

  const posti = film.map(o => h('a', { class: 'libro', href: `#/film/${o.id}`, 'aria-label': o.info.titolo, title: o.info.titolo },
    locandina(o.info.locandina, 'w342', o.info.titolo)));
  return h('section', { class: 'sezione-mensola' }, testa,
    h('div', { class: 'mensola' }, ripiani(posti, film.length, colonne)));
}

// ---------------------------------------------------------------- in Impostazioni (modificabile)
//
// Il trascinamento parte solo dopo che hai tenuto il dito fermo per un attimo:
// così uno scorrimento normale scorre la pagina e un tocco veloce non sposta nulla.

const ATTESA = 400;      // millisecondi da tenere premuto
const TOLLERANZA = 10;   // pixel che il dito può muoversi durante l'attesa
const BORDO = 90;        // vicino al bordo dello schermo la pagina scorre da sola

export function mensolaModificabile() {
  const el = h('div', { class: 'mensola-modificabile' });
  let ordine = null;       // durante il trascinamento: l'ordine provvisorio (ids)
  let trascinato = null;   // id della copertina sollevata
  let fantasma = null;     // la copia della copertina che segue il dito
  let presa = null;        // dove il dito ha preso la copertina (rispetto al suo angolo)
  let attesa = null;       // timer del "tieni premuto"
  let inizio = null;       // punto in cui il dito si è appoggiato
  let ultimo = null;       // ultima posizione del dito
  let scorrimento = null;  // animazione dello scorrimento automatico

  function disegna() {
    if (trascinato) return; // arriva una sincronizzazione mentre trascini: aspetto la fine
    const film = archivio.filmSullaMensola();
    const colonne = colonneMensola();
    if (!film.length) {
      el.replaceChildren(mensolaVuota(colonne));
      return;
    }
    disegnaOrdine(film.map(o => o.id), colonne);
  }

  function disegnaOrdine(ids, colonne = colonneMensola()) {
    const posti = ids.map(id => copertina(archivio.opera(id)));
    el.replaceChildren(h('div', { class: 'mensola' }, ripiani(posti, ids.length, colonne)));
  }

  function copertina(o) {
    const x = h('button', {
      type: 'button', class: 'togli-libro', 'aria-label': `Togli «${o.info.titolo}» dalla Mensola`,
      onpointerdown: e => e.stopPropagation(),
      onclick: () => {
        const posto = o.mensola.posizione;
        archivio.togliDallaMensola(o.id);
        avviso('Tolto dalla Mensola', { azione: { testo: 'Annulla', fai: () => archivio.mettiSullaMensola(o.id, posto) } });
      },
    }, icona('chiudi'));
    const libro = h('div', {
      class: 'libro modificabile',
      'data-id': o.id, title: o.info.titolo,
      onpointerdown: e => premi(e, o.id, libro),
      oncontextmenu: e => e.preventDefault(), // niente menu del tasto destro / tieni premuto
    }, locandina(o.info.locandina, 'w342', o.info.titolo), x);
    return libro;
  }

  // ---- tieni premuto
  function premi(e, id, libro) {
    if (e.button > 0 || trascinato) return;
    if (e.pointerType === 'mouse') e.preventDefault(); // niente trascinamento "da browser" dell'immagine
    inizio = { x: e.clientX, y: e.clientY };
    ultimo = inizio;
    annullaAttesa();
    attesa = setTimeout(() => solleva(id, libro), ATTESA);
    window.addEventListener('pointermove', muovi);
    window.addEventListener('pointerup', lascia);
    window.addEventListener('pointercancel', annulla);
  }

  function annullaAttesa() {
    clearTimeout(attesa);
    attesa = null;
  }

  function solleva(id, libro) {
    attesa = null;
    const r = libro.getBoundingClientRect();
    presa = { x: ultimo.x - r.left, y: ultimo.y - r.top };
    trascinato = id;
    ordine = archivio.filmSullaMensola().map(o => o.id);
    fantasma = h('div', { class: 'libro fantasma', style: { width: `${r.width}px`, height: `${r.height}px` } },
      libro.querySelector('img, .segnaposto').cloneNode(true));
    document.body.append(fantasma);
    document.body.classList.add('trascinando');
    libro.classList.add('in-viaggio');
    posizionaFantasma();
    navigator.vibrate?.(15);
  }

  function posizionaFantasma() {
    fantasma.style.transform = `translate(${ultimo.x - presa.x}px, ${ultimo.y - presa.y}px) scale(1.08)`;
  }

  // ---- trascina
  function muovi(e) {
    ultimo = { x: e.clientX, y: e.clientY };
    if (!trascinato) {
      // Il dito si è mosso prima del tempo: è uno scorrimento, non un trascinamento.
      if (Math.hypot(ultimo.x - inizio.x, ultimo.y - inizio.y) > TOLLERANZA) annulla();
      return;
    }
    posizionaFantasma();
    spostaVerso(ultimo);
    avviaScorrimento();
  }

  // Il libro sotto il dito (o il più vicino) prende il posto di quello trascinato.
  function spostaVerso({ x, y }) {
    let migliore = null;
    let distanza = Infinity;
    for (const altro of el.querySelectorAll('.libro.modificabile')) {
      const r = altro.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < distanza) { distanza = d; migliore = altro; }
    }
    if (!migliore || migliore.dataset.id === trascinato) return;
    const da = ordine.indexOf(trascinato);
    const a = ordine.indexOf(migliore.dataset.id);
    ordine.splice(da, 1);
    ordine.splice(a, 0, trascinato);
    riordinaCopertine();
  }

  // Sposta le copertine che ci sono già, senza ricrearle: sull'iPhone, se la
  // copertina sotto il dito sparisse, il trascinamento si interromperebbe.
  function riordinaCopertine() {
    const colonne = colonneMensola();
    const contenitori = [...el.querySelectorAll('.ripiano-libri')];
    const perId = new Map([...el.querySelectorAll('.libro.modificabile')].map(n => [n.dataset.id, n]));
    ordine.forEach((id, k) => {
      const contenitore = contenitori[Math.floor(k / colonne)];
      const libro = perId.get(id);
      if (!contenitore || !libro) return;
      const posto = contenitore.children[k % colonne] ?? null;
      if (posto !== libro) contenitore.insertBefore(libro, posto);
    });
  }

  // Vicino al bordo alto o basso dello schermo la pagina scorre da sola.
  function avviaScorrimento() {
    if (scorrimento) return;
    const passo = () => {
      scorrimento = null;
      if (!trascinato) return;
      const barra = document.querySelector('.barra')?.offsetHeight ?? 0;
      const sotto = window.innerHeight - barra - BORDO;
      const velocita = ultimo.y < BORDO ? -Math.ceil((BORDO - ultimo.y) / 8)
        : ultimo.y > sotto ? Math.ceil((ultimo.y - sotto) / 8) : 0;
      if (!velocita) return;
      window.scrollBy(0, velocita);
      spostaVerso(ultimo);
      scorrimento = requestAnimationFrame(passo);
    };
    scorrimento = requestAnimationFrame(passo);
  }

  // ---- lascia
  function lascia() {
    const finale = trascinato ? ordine : null;
    fine();
    if (finale) archivio.riordinaMensola(finale);
    disegna();
  }

  function annulla() {
    const eraInViaggio = Boolean(trascinato);
    fine();
    if (eraInViaggio) disegna();
  }

  function fine() {
    annullaAttesa();
    cancelAnimationFrame(scorrimento);
    scorrimento = null;
    fantasma?.remove();
    fantasma = null;
    trascinato = null;
    ordine = null;
    document.body.classList.remove('trascinando');
    window.removeEventListener('pointermove', muovi);
    window.removeEventListener('pointerup', lascia);
    window.removeEventListener('pointercancel', annulla);
  }

  // Durante il trascinamento la pagina non deve scorrere sotto il dito (iPhone).
  const bloccaScorrimento = e => { if (trascinato) e.preventDefault(); };
  document.addEventListener('touchmove', bloccaScorrimento, { passive: false });

  disegna();
  const stacca = archivio.ascolta(disegna);
  const alRidimensionamento = () => disegna();
  window.addEventListener('resize', alRidimensionamento);

  return {
    el,
    smonta() {
      fine();
      stacca();
      document.removeEventListener('touchmove', bloccaScorrimento);
      window.removeEventListener('resize', alRidimensionamento);
    },
  };
}
