// Copia in public/ocr i file dell'OCR, così l'app non dipende da server esterni.
import { cpSync, mkdirSync, readdirSync } from 'node:fs'

mkdirSync('public/ocr/core', { recursive: true })
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
cpSync('node_modules/@tesseract.js-data/ita/4.0.0/ita.traineddata.gz', 'public/ocr/ita.traineddata.gz')
// Solo i core che contengono anche il motore classico (non neurale)
for (const f of readdirSync('node_modules/tesseract.js-core')) {
  if (f.startsWith('tesseract-core') && !f.includes('lstm') && /\.(js|wasm)$/.test(f)) {
    cpSync(`node_modules/tesseract.js-core/${f}`, `public/ocr/core/${f}`)
  }
}
