# PonciFilm: istruzioni per Claude

Decisioni, fasi e struttura del progetto sono nel `README.md`: leggilo prima di cambiare qualcosa.

## Regole del progetto

- JavaScript semplice, nessuna compilazione né framework, nessuna libreria nuova senza chiedere.
- Ogni versione nuova: aumentare la versione in `js/versione.js` **e** in `sw.js` (devono coincidere), elencare i file nuovi in `FILE_APP` di `sw.js`, poi `node strumenti/controlla.mjs`.
- Mai dati inventati (date di visione, trame…): se un dato manca, resta vuoto.
- Le modifiche ai dati personali passano da pannelli, non da controlli esposti nella scheda (per evitare tocchi involontari).
- Testi dell'interfaccia in italiano, frasi naturali (attenzione ai plurali: niente «1 abbandonati» o «i 8 film»).

## Cose da non pubblicare mai

Il repository è pubblico (GitHub Pages). Restano solo su questo computer, esclusi da Git:
- `Ex Notion/` (dati personali);
- `richiesta-claude-code-cineteca.md`;
- `laboratorio/`.

Prima di ogni commit: `git status` per controllare che non ci siano.

## Provare

Gli strumenti di prova (telefono simulato, finti TMDb e GitHub, prove automatiche) sono in `laboratorio/`: vedi `laboratorio/LEGGIMI.md`. Le prove fatte con i finti servizi vanno dichiarate come tali all'utente.

## Pubblicare

Commit con Git, poi `git push`: lo lancia l'utente con `! git push`, oppure lo lancio io se me lo chiede. Dopo il push si controlla che `https://lcponci.github.io/poncifilm/js/versione.js` mostri la versione nuova.
