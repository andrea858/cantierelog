# CantiereLog — Verbali & Foto di Cantiere

App **mobile-first e offline-first** (PWA) per sopralluoghi in cantiere: gestisci cantieri, crea verbali, **scatta foto direttamente**, **disegna annotazioni** sopra le immagini (frecce, cerchi, testo), **collegale alle note**, raccogli le **firme** e stampa/salva il **verbale in PDF A4**.

## Funzionalità principali

- **Verbali di sopralluogo completi**: numero progressivo automatico (`VS-AAAA-NNN`), cantiere, data/ora, tipologia, stato (`Bozza`, `In corso`, `Completato`, `Firmato`), condizioni meteo, temperatura, presenti e conclusioni.
- **Note strutturate (anche a voce)**: categorie (`Osservazione`, `Non conformità`, `Prescrizione`, `Sicurezza`, `Avanzamento`, `Materiali`, `Impianti`), priorità (`Bassa`, `Media`, `Alta / Urgente`), modifica rapida e dettatura vocale in italiano (`it-IT`) sui browser supportati.
- **Fotocamera integrata + galleria**: scatto continuo in cantiere con griglia, cambio fotocamera anteriore/posteriore, fallback automatico alla fotocamera nativa (`capture="environment"`) e caricamento multiplo da galleria. Compressione automatica JPEG lato client e tag **GPS opzionale**.
- **Annotazioni sulle foto**: penna libera, freccia, cerchio, rettangolo ed etichetta di testo colorata direttamente sopra la foto con tasto annulla.
- **Collegamento foto ↔ note**: ogni foto può essere collegata a una nota specifica del verbale (oppure lasciata come allegato generale).
- **Firme touch/mouse**: riquadri firma per Direttore Lavori / Tecnico e Impresa / Referente di cantiere.
- **Esportazione PDF / Stampa A4 & Condivisione**: anteprima professionale pronta per `Stampa → Salva come PDF` con note, foto numerate (`Foto 1`, `Foto 2`...), riferimenti e firme; pulsante per condividere/copiare il riepilogo testuale.
- **Offline-first & Invio diretto Backup**: tutto viene salvato localmente sul dispositivo in `IndexedDB` (zero account, zero dipendenze esterne). Dalla sezione **Archivio & Backup** puoi **inviare direttamente il backup `.json`** (Drive, WhatsApp, Email, Telegram, AirDrop su smartphone tramite Web Share API), preparare una bozza email con destinatario predefinito, scaricare/importare il file `.json` e vedere data/ora dell'ultimo backup.

## Come avviarla

### Sul PC (veloce)
1. Doppio click su `index.html`, **oppure** per abilitare anche PWA/Service Worker e fotocamera live:
   ```powershell
   cd C:\Users\andre\.gemini\antigravity\scratch\cantiere-verbali
   python -m http.server 8080
   ```
   Poi apri `http://localhost:8080` nel browser.

### Sullo smartphone (in cantiere)
- I browser mobili consentono lo stream **live** della fotocamera (`getUserMedia`) e il **GPS** solo su **HTTPS** (o `localhost`).
- Puoi pubblicare la cartella su qualsiasi hosting statico HTTPS (es. GitHub Pages, Netlify, Cloudflare Pages) e poi usare **"Aggiungi a schermata Home"** per installarla come app offline.
- Anche senza HTTPS funziona comunque il tasto **"Fotocamera nativa"** / **"Carica Galleria"** su smartphone.

## Struttura file

- `index.html` — Shell principale e navigazione mobile/desktop
- `css/styles.css` — Design system ad alto contrasto + layout di stampa A4 (`@media print`)
- `js/utils.js` — Helper, compressione immagini, GPS, etichette e dati demo
- `js/db.js` — Database `IndexedDB` (`cantieri`, `verbali`, `foto`, `meta`) e backup JSON
- `js/camera.js` — Fotocamera live fullscreen con griglia e fallback nativo
- `js/annotator.js` — Editor annotazioni canvas sulle foto
- `js/signature.js` — Pad firma touch/mouse
- `js/print.js` — Generatore verbale A4 stampabile e riepilogo testuale
- `js/app.js` — Controller SPA
- `manifest.json`, `sw.js`, `icons/icon.svg` — Supporto PWA e cache offline
