# Calendario Belluzzi da Vinci

PWA che legge circolari (PDF, DOCX, PNG, JPG, TXT) e crea gli impegni in calendario, senza intelligenza artificiale.

## Avvio (serve Node.js 22 o successivo)

    npm install
    npm run dev       # sviluppo: http://localhost:5173
    npm test          # prove delle regole di estrazione
    npm run build     # versione finale (la PWA e l'offline si provano con: npm run preview)

Nella cartella `esempi/` ci sono tre circolari inventate da caricare per la prova.

## Pubblicazione

1. Crea su GitHub un repository vuoto `calendario-belluzzi`.
2. `git init && git add . && git commit -m "Prima versione" && git branch -M main`
3. `git remote add origin https://github.com/TUO-UTENTE/calendario-belluzzi.git && git push -u origin main`
4. Su Vercel: Add New → Project → scegli il repository → Deploy.

## Struttura

| File | Contenuto |
| --- | --- |
| `src/parsing/leggiFile.ts` | pdf.js, mammoth, Tesseract (motore classico, non neurale) |
| `src/parsing/regole.ts` | espressioni regolari per date, orari, classi, tipo |
| `src/Calendario.tsx` | viste, filtri, modifica eventi, esportazione .ics |
| `src/Carica.tsx` | caricamento e revisione prima della pubblicazione |
| `src/ElencoCircolari.tsx` | archivio e ricerca delle circolari |
| `src/archivio.ts` | salvataggio nel browser |

## Limiti di questa versione

- I dati restano nel browser di chi li inserisce: non sono condivisi tra utenti.
- Non ci sono login e ruoli.
- Gmail non è collegata: il testo delle mail si incolla a mano.
- Le regole non coprono ogni impaginazione: controllare sempre gli eventi proposti.
