// Lettura dei file direttamente nel browser: PDF, DOCX, testo e immagini.
import type { PDFPageProxy } from 'pdfjs-dist'

type Avanzamento = (messaggio: string) => void

export async function leggiFile(file: File, avanza: Avanzamento): Promise<string> {
  const nome = file.name.toLowerCase()
  if (nome.endsWith('.pdf')) return leggiPdf(file, avanza)
  if (nome.endsWith('.docx')) return leggiDocx(file)
  if (/\.(png|jpe?g|webp|bmp)$/.test(nome)) return ocr([file], avanza)
  if (/\.(txt|eml)$/.test(nome)) return file.text()
  throw new Error('Formato non supportato. Usa PDF, DOCX, PNG, JPG o TXT (i vecchi .doc vanno salvati come .docx).')
}

async function leggiDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })
  // Ogni riga di tabella diventa una riga di testo, così data, ora e classe restano unite
  const doc = new DOMParser().parseFromString(value, 'text/html')
  const righe: string[] = []
  for (const el of doc.body.querySelectorAll('h1,h2,h3,h4,p,li,tr')) {
    if (el.tagName !== 'TR' && el.closest('tr')) continue
    const testo = el.tagName === 'TR'
      ? [...el.children].map((c) => c.textContent?.trim()).join(' ')
      : el.textContent ?? ''
    righe.push(testo, el.tagName === 'TR' ? '' : '')
  }
  return righe.join('\n')
}

async function leggiPdf(file: File, avanza: Avanzamento): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pagine: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    avanza(`Lettura pagina ${i} di ${pdf.numPages}`)
    pagine.push(await testoPagina(await pdf.getPage(i)))
  }
  const testo = pagine.join('\n\n')
  if (testo.replace(/\s/g, '').length > 30) return testo

  // PDF scansionato: le pagine diventano immagini da passare all'OCR
  const immagini: HTMLCanvasElement[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const pagina = await pdf.getPage(i)
    const viewport = pagina.getViewport({ scale: 2.5 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await pagina.render({ canvas, viewport }).promise
    immagini.push(canvas)
  }
  return ocr(immagini, avanza)
}

/** Ricostruisce le righe in base alla posizione dei frammenti nella pagina. */
async function testoPagina(pagina: PDFPageProxy): Promise<string> {
  const { items } = await pagina.getTextContent()
  const righe: { y: number; h: number; pezzi: { x: number; s: string }[] }[] = []
  for (const item of items) {
    if (!('str' in item) || !item.str.trim()) continue
    const [, , , , x, y] = item.transform
    let riga = righe.find((r) => Math.abs(r.y - y) < 3)
    if (!riga) righe.push((riga = { y, h: item.height, pezzi: [] }))
    riga.pezzi.push({ x, s: item.str })
  }
  righe.sort((a, b) => b.y - a.y)
  return righe.map((r, i) => {
    const spazio = i > 0 && righe[i - 1].y - r.y > r.h * 1.8 ? '\n' : ''
    return spazio + r.pezzi.sort((a, b) => a.x - b.x).map((p) => p.s).join(' ')
  }).join('\n')
}

async function ocr(immagini: (File | HTMLCanvasElement)[], avanza: Avanzamento): Promise<string> {
  const { createWorker, OEM } = await import('tesseract.js')
  const base = new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href
  avanza('Avvio del riconoscimento del testo')
  // OEM.TESSERACT_ONLY = motore classico "Legacy", senza reti neurali
  const worker = await createWorker('ita', OEM.TESSERACT_ONLY, {
    workerPath: base + 'worker.min.js',
    corePath: base + 'core',
    langPath: base.slice(0, -1),
    legacyCore: true,
    legacyLang: true,
  })
  try {
    let testo = ''
    for (const [i, immagine] of immagini.entries()) {
      avanza(`Riconoscimento immagine ${i + 1} di ${immagini.length}`)
      testo += (await worker.recognize(immagine)).data.text + '\n\n'
    }
    return testo
  } finally {
    await worker.terminate()
  }
}
