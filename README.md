# PonciFilm

Archivio personale di film: pensato prima per iPhone, utilizzabile anche da Windows.
Le informazioni sui film arrivano da TMDb; i dati personali restano tuoi.

## Come è fatta

- **App web installabile** (PWA): sull'iPhone si apre l'indirizzo in Safari → Condividi → «Aggiungi alla schermata Home».
- **HTML, CSS e JavaScript semplici**, senza compilazione né framework: si modifica e si pubblica così com'è.
- **Indirizzo**: <https://lcponci.github.io/poncifilm/> (GitHub Pages, da questo repository pubblico).
- **Dati**: nel browser di ogni dispositivo (IndexedDB) e, una volta collegato da Impostazioni, nel file `poncifilm.json` di un **repository GitHub privato** separato (es. `poncifilm-dati`): ogni salvataggio è un commit, quindi ogni versione è recuperabile.
- **TMDb** per titoli, trame, locandine, cast, regia, compositore, saga e piattaforme in Italia (dati JustWatch).

## Decisioni prese

- Salvataggio online: l'app sincronizza da sola (all'avvio, al rientro nell'app, 5 secondi dopo ogni modifica, all'uscita, al ritorno della rete). Unione tra dispositivi: per ogni film vincono le scelte personali più recenti; informazioni TMDb e piattaforme automatiche dalla copia aggiornata più di recente; le eliminazioni restano, salvo modifiche successive; impostazioni: vince la versione più recente. Conflitti (due salvataggi insieme): si riscarica, si riunisce e si riprova. Il token (fine-grained, solo «Contents: Read and write» su quel repository) resta nel dispositivo; l'app rifiuta repository pubblici.
- Esportazione: copia completa (JSON) e tabella per Excel (CSV con punto e virgola e accenti corretti).
- Archiviazione: repository GitHub privato al posto di OneDrive (OneDrive obbligherebbe a riaccedere ogni 24 ore e richiede una registrazione Microsoft incerta). Possibile in futuro un pulsante per salvare una copia anche su OneDrive.
- Navigazione: barra con **Home**, **+** (grande, al centro) e **Visti**. La Home ha in alto **la Mensola** (solo da guardare) e sotto due anteprime, **In arrivo ›** e **Da vedere ›**: una fila di circa 10 locandine scelte a caso (mescolate a ogni apertura della Home) che scorre di lato; la freccia apre la pagina completa. **Da vedere** (con quelli da rivedere, segnati con ↻) è divisa per priorità. La ricerca nell'archivio si apre con la lente. Gli **abbandonati** si raggiungono da Impostazioni (o cercandoli).
- Mensola: i film «sempre belli, a prescindere da tutto», separati dal voto. Copertine in piedi su ripiani di legno (stile vecchia libreria di Apple Libri), 4 per ripiano sull'iPhone. Limite predefinito 16 (mai sotto il numero di film già presenti). Solo film visti o da rivedere; un tocco nella scheda per mettere/togliere, con «Annulla». Limite e ordine si cambiano solo in **Impostazioni → Mensola**: tieni premuta una copertina e trascinala (uno scorrimento normale non sposta nulla); la × la toglie, con «Annulla».
- Film in uscita: le date di uscita **in Italia** arrivano da TMDb (al cinema e in streaming/noleggio; le anteprime ai festival non contano) e si aggiornano da sole una volta al giorno per i film da vedere con uscita futura, recente o sconosciuta. Aggiungendo un film che esce al cinema (o è uscito da meno di 30 giorni) c'è un solo pulsante: **Da vedere · Day one**. Quelli solo in streaming scelgono la priorità come gli altri.
- **In arrivo**: i film da vedere (o da rivedere) che escono nei prossimi 30 giorni o sono usciti negli ultimi 30, divisi in «Prossime uscite» e «Usciti da poco». Conta l'uscita al cinema in Italia, poi quella in streaming in Italia, poi la prima uscita nel mondo. Senza data il film non compare. Segnandolo visto sparisce.
- **Cinema** come piattaforma: in «Dove vederlo» compare da solo (con «dal 12 dic» se deve ancora uscire) finché il film è in sala, cioè fino a 30 giorni dopo l'uscita; si può nascondere o aggiungere a mano da «Correggi». Sulle locandine è un bollino giallo.
- Film annunciati ma non ancora su TMDb: «Aggiungilo come film in uscita» in Aggiungi (titolo, data di uscita, «Esce al cinema»; il resto facoltativo). Una volta al giorno l'app li cerca su TMDb (stesso titolo, anno uguale ±1; senza anno solo film recenti) e, se li trova, chiede «È questo?» nella scheda e con un avviso in Home; c'è anche «Cerca su TMDb» nella scheda. Con «Sì» il film diventa un film TMDb (nuovo indirizzo `film-…`) con tutte le tue scelte, e la copia a mano viene eliminata anche dagli altri dispositivi; con «No» quel risultato non viene più proposto.
- Caselle di ricerca: X per cancellare con un tocco; rientrando nella casella il testo è già selezionato (scrivendo lo sostituisci).
- Doppio tocco: non ingrandisce la pagina (lo zoom con due dita resta).
- Impostazioni: un menu come quello dell'iPhone (Mensola, Riconoscimenti, Film abbandonati, Recensioni da scrivere, Salvataggio online, Scarica una copia, Importa da Notion, Chiave TMDb), ognuno con il suo stato a destra e una pagina dedicata.
- Aggiunta: la priorità si sceglie subito, con un tocco, nel pannello del film. Anche i film da rivedere hanno una priorità.
- Scheda film: lo stato è un unico riquadro; toccandolo si apre un pannello con i tre stati (Da vedere, Da rivedere, Visto) e, solo per i primi due, la riga delle priorità. Tornando da vedere/da rivedere si riparte da «Prima o poi». «Abbandonato» è un link discreto in fondo. Tutti i pannelli si chiudono anche trascinandoli in basso. Ordine: trama, cast, regia e musica, dove vederlo, dettagli.
- Ricerca: ogni risultato mostra anno, regista (chiesto a TMDb subito dopo, per i primi 12) e titolo originale. «titolo anno» (es. «dune 1984») cerca la versione di quell'anno. I risultati sono ordinati per somiglianza al testo scritto (ignorando spazi, accenti e maiuscole) e notorietà; se nulla somiglia, l'app riprova da sola con varianti (spazi mancanti come «laland», ultima parola accorciata per gli errori di battitura).
- Rivisioni: si conservano tutte le date di visione (correggibili da «Modifica»); nella scheda si vede solo l'ultima, con il numero di visioni. Per i film visti il pulsante grande diventa «Rivisto» (o «Visto oggi» se la visione di oggi è già registrata). Voto e commento sono unici e aggiornabili.
- Recensione (stelle con frase, riconoscimenti, commento): nella scheda è in sola lettura; si cambia da «Modifica», in un pannello, per non toccarla per sbaglio. Dopo «Segna come visto» o «L'ho già visto» il pannello si apre da solo («Com'era?»). Toccare di nuovo la stella scelta toglie il voto.
- Riconoscimenti: menu a tendina a scelta multipla (si vedono solo quelli scelti). Si gestiscono in Impostazioni: rinominare mantiene i collegamenti ai film; eliminare li toglie anche dai film.
- Stato «Da vedere»; priorità: **Day one / Il prima possibile / Prima o poi**.
- Colonna sonora: solo il compositore.
- Persone: toccando regista, attori o compositore nella scheda del film si apre la loro scheda (foto, mestiere, nascita, biografia italiana o «EN») con la filmografia a locandine divisa in Regia / Cast / Musica, ordinabile per notorietà o per anno, con il filtro «Solo i tuoi». I film già nell'archivio hanno un bollino con lo stato; gli altri si aggiungono con un tocco. Esclusi i ruoli «sé stesso» e le immagini di repertorio. Le schede non vengono salvate nell'archivio: si scaricano da TMDb quando servono (e restano in memoria finché l'app è aperta).
- Ricerca per autore: in «Aggiungi» si può scrivere anche il nome di un regista o di un attore; le persone compaiono in cima (solo se il nome somiglia davvero e hanno fatto film conosciuti). Nella libreria la ricerca guarda anche regista, compositore e attori.
- Piattaforme: aggiornate quando si apre la scheda del film (al massimo una volta l'ora), con correzioni manuali che non vengono sovrascritte.
- Trama: italiana; se manca, quella inglese segnata «EN»; altrimenti vuota (mai dati inventati). Le trame lunghe si mostrano accorciate, con «Mostra di più».
- Film inseriti a mano (quando TMDb non lo conosce o non risponde): da «Non lo trovi? Inseriscilo a mano» in Aggiungi. Solo il titolo è obbligatorio; locandina dalle foto, ritagliata 2:3 e ridotta (360×540 JPEG) e salvata nell'archivio. Nessun numero TMDb (id `mano-…`), nessun aggiornamento automatico; si correggono da «Modifica i dati del film».
- Import da Notion (Impostazioni → Importa da Notion, meglio dal computer): si sceglie il CSV esportato da Notion; l'app legge titolo, stato, priorità, stelle (⭐ → voto), riconoscimenti e commento, e cerca ogni titolo su TMDb (l'anno tra parentesi nel titolo o la data di uscita aiutano). Poi mostra tre gruppi: **Da controllare** (abbinamento incerto, non trovato o doppione), **Pronti** e **Non importati** (le serie TV, per ora). Per ogni riga: Giusto / Cambia (altri risultati, ricerca libera, inserimento a mano) / Non importare. Generi, piattaforme, attori e musica di Notion vengono ignorati: arrivano da TMDb. Nessuna data di visione inventata. Opzione «Prima cancella tutti i film che ci sono ora»: la cancellazione avviene solo alla fine e arriva anche agli altri dispositivi. Il lavoro fatto resta salvato se si esce dalla pagina. Il file di Notion resta solo sul computer (cartella `Ex Notion/`, esclusa da Git).
- Recensioni da scrivere: i film visti senza voto si recensiscono uno dopo l'altro (Impostazioni → Recensioni da scrivere, voce visibile solo se ce ne sono), con Salta, Avanti e «Non l'ho visto davvero» (lo sposta tra i da vedere).

## Fasi

- [x] **0 – Preparazione**: progetto e Git.
- [x] **1 – Primo assaggio**: app installabile, ricerca TMDb, aggiunta a Da vedere/Visti, libreria a locandine, scheda film di base, funzionamento offline.
- [x] **2 – Gestione**: voto con frase, riconoscimenti, commento, correzione date, piattaforme manuali, gestione riconoscimenti.
- [x] **3 – Solidità**: sincronizzazione con il repository privato, esportazione CSV.
- [x] **4 – Persone**: schede di attori, registi e compositori; ricerca per autore.
- [x] **Mensola** (anticipata): nuova Home, ripiani, riordino, limite. Più film inseriti a mano e trama accorciata.
- [x] **5 – Import da Notion** (CSV): strumento di importazione con revisione dei casi dubbi; «Recensioni da scrivere».
- [x] **0.8 – Uscite**: film in uscita e date italiane, In arrivo, Cinema, nuova Home a file, Mensola trascinabile in Impostazioni, film a mano collegati a TMDb, ricerca con X.
- [ ] Dopo: filtri e statistiche, serie TV, cortometraggi.

## Provare sul computer

```
python -m http.server 8000
```
poi aprire <http://localhost:8000> nel browser. Sul computer locale la copia offline è disattivata, così ogni modifica si vede subito.

## Prima di pubblicare una nuova versione

1. Aumentare la versione in `js/versione.js` **e** in `sw.js` (devono coincidere).
2. Se si aggiunge un file JS o CSS, elencarlo in `FILE_APP` dentro `sw.js`.
3. Eseguire i controlli: `node strumenti/controlla.mjs`

## Struttura

| Percorso | Contenuto |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | Pagina, dati per l'installazione, copia offline |
| `css/app.css` | Aspetto grafico |
| `js/archivio.js` | Struttura dei dati e regole per modificarli |
| `js/tmdb.js`, `js/servizi.js` | Collegamento a TMDb e aggiornamenti automatici |
| `js/sincronizzazione.js` | Salvataggio online nel repository GitHub privato |
| `js/esporta.js` | Copie scaricabili (JSON e CSV) |
| `js/notion.js` | Lettura del CSV di Notion |
| `js/viste/` | Le schermate: libreria (Home, Visti), mensola, aggiungi, film, film a mano, persona, impostazioni, importa, recensioni da scrivere |
| `strumenti/` | Generatore delle icone e controlli |
