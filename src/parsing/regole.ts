// Estrazione degli impegni con regole fisse: nessuna intelligenza artificiale.

export type Bozza = {
  titolo: string
  tipo: string
  data: string // AAAA-MM-GG
  dataFine?: string // solo per periodi di più giorni
  inizio?: string // HH:MM
  fine?: string
  classi: string[]
  fonte: string // testo da cui è stato ricavato l'evento
}

export type Analisi = { numero?: string; oggetto?: string; eventi: Bozza[] }

export const TIPI: [string, RegExp][] = [
  ['Scrutinio', /scrutini/i],
  ['Consiglio di classe', /consigli?o? di classe|\bc\.d\.c\b/i],
  ['Collegio docenti', /collegio (dei )?docenti/i],
  ['Dipartimento', /dipartiment/i],
  ['Colloqui', /colloqui|ricevimento/i],
  ['Assemblea', /assemblea/i],
  ['Uscita didattica', /uscita didattica|visita (guidata|d'istruzione)|viaggio d'istruzione/i],
  ['Verifica', /verifica|simulazione|prova (scritta|invalsi)|invalsi/i],
  ['Corso', /\bcorso\b|formazione|sportello|laboratorio/i],
  ['Riunione', /riunione|incontro/i],
  ['Sospensione lezioni', /sospensione|vacanze|chiusura/i],
]

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
  'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
const M = MESI.join('|')
const G = '(\\d{1,2})[°º]?'

const due = (n: number) => String(n).padStart(2, '0')

function iso(g: number, m: number, a: number): string | null {
  const d = new Date(Date.UTC(a, m - 1, g))
  if (d.getUTCMonth() !== m - 1 || d.getUTCDate() !== g) return null
  return `${a}-${due(m)}-${due(g)}`
}

/** Anno mancante: si deduce dall'anno scolastico (settembre-agosto). */
function annoScolastico(mese: number, rif: Date): number {
  const avvio = rif.getMonth() >= 8 ? rif.getFullYear() : rif.getFullYear() - 1
  return mese >= 9 ? avvio : avvio + 1
}

type DataTrovata = { pos: number; fine: number; data: string; dataFine?: string }

function trovaDate(testo: string, rif: Date): DataTrovata[] {
  const trovate: DataTrovata[] = []
  let libero = testo
  const occupa = (da: number, lung: number) => {
    libero = libero.slice(0, da) + ' '.repeat(lung) + libero.slice(da + lung)
  }
  const aggiungi = (m: RegExpMatchArray, g: number, mese: number, anno?: number, gFine?: number) => {
    const a = anno ? (anno < 100 ? 2000 + anno : anno) : annoScolastico(mese, rif)
    const data = iso(g, mese, a)
    if (!data) return
    const dataFine = gFine ? iso(gFine, mese, a) ?? undefined : undefined
    trovate.push({ pos: m.index!, fine: m.index! + m[0].length, data, dataFine })
    occupa(m.index!, m[0].length)
  }
  const mese = (nome: string) => MESI.indexOf(nome.toLowerCase()) + 1
  const cerca = (re: string, fn: (m: RegExpMatchArray) => void) => {
    for (const m of [...libero.matchAll(new RegExp(re, 'gi'))]) fn(m)
  }

  // dal 18 al 22 gennaio
  cerca(`\\bdal(?:\\s+giorno)?\\s+${G}\\s+al(?:\\s+giorno)?\\s+${G}\\s+(${M})(?:\\s+(\\d{4}))?`,
    (m) => aggiungi(m, +m[1], mese(m[3]), m[4] ? +m[4] : undefined, +m[2]))
  // 18 e 19 gennaio
  cerca(`\\b${G}\\s+e\\s+${G}\\s+(${M})(?:\\s+(\\d{4}))?`, (m) => {
    aggiungi(m, +m[1], mese(m[3]), m[4] ? +m[4] : undefined)
    aggiungi(m, +m[2], mese(m[3]), m[4] ? +m[4] : undefined)
  })
  // 18 gennaio 2027
  cerca(`\\b${G}\\s+(${M})\\b(?:\\s+(\\d{4}))?`,
    (m) => aggiungi(m, +m[1], mese(m[2]), m[3] ? +m[3] : undefined))
  // 18/01/2027, 18-01-27, 18.01.2027
  cerca('\\b(\\d{1,2})([/.-])(\\d{1,2})\\2(\\d{4}|\\d{2})\\b',
    (m) => aggiungi(m, +m[1], +m[3], +m[4]))
  // 18/01
  cerca('(?<![\\d/])(\\d{1,2})/(\\d{1,2})(?![\\d/])',
    (m) => aggiungi(m, +m[1], +m[2]))

  return trovate.sort((a, b) => a.pos - b.pos)
}

type Orario = { pos: number; inizio: string; fine?: string }

function ora(h: string, m?: string): string | null {
  return +h <= 23 && +(m ?? 0) <= 59 ? `${due(+h)}:${due(+(m ?? 0))}` : null
}

function trovaOrari(testo: string): Orario[] {
  const trovati: Orario[] = []
  let libero = testo
  const H = '(\\d{1,2})(?:[:.](\\d{2}))?'
  const cerca = (re: string) => {
    for (const m of [...libero.matchAll(new RegExp(re, 'gi'))]) {
      const inizio = ora(m[1], m[2])
      if (!inizio) continue
      const fine = m[3] ? ora(m[3], m[4]) ?? undefined : undefined
      trovati.push({ pos: m.index!, inizio, fine })
      libero = libero.slice(0, m.index!) + ' '.repeat(m[0].length) + libero.slice(m.index! + m[0].length)
    }
  }
  cerca(`\\bdalle(?:\\s+ore)?\\s+${H}\\s+alle(?:\\s+ore)?\\s+${H}`)
  cerca(`(?:\\bore\\s+)?\\b(\\d{1,2})[:.](\\d{2})\\s*[-–—/]\\s*(\\d{1,2})[:.](\\d{2})\\b`)
  cerca(`\\b(?:ore|h\\.)\\s*${H}(?:\\s*[-–—]\\s*${H})?`)
  cerca(`\\balle\\s+${H}\\b`)
  cerca(`\\b(\\d{1,2}):(\\d{2})\\b`)
  return trovati.sort((a, b) => a.pos - b.pos)
}

export function trovaClassi(testo: string): string[] {
  const classi = [...testo.matchAll(/(?<![\w/])([1-5])\s?[\^ª]?([A-Z]{1,4})(?![\wÀ-ú])/g)]
    .map((m) => m[1] + m[2])
  return [...new Set(classi)]
}

/** Unisce le righe che appartengono alla stessa frase. */
function blocchi(testo: string): string[] {
  const nuovaVoce = new RegExp(
    `^([-•*]\\s|\\d{1,2}[/.]\\d{1,2}|(?:ore|dalle)\\s+\\d|\\d{1,2}[:.]\\d{2}|[1-5][\\^ª]?[A-Z]{1,4}\\b|` +
    `(?:luned|marted|mercoled|gioved|venerd|sabato|domenica)|\\d{1,2}\\s+(?:${M})|oggetto|circolare)`, 'i')
  const out: string[] = []
  let chiuso = true
  for (const riga of testo.split('\n').map((r) => r.replace(/\s+/g, ' ').trim())) {
    if (!riga) { chiuso = true; continue }
    const precedente = out[out.length - 1]
    // una riga che finisce con "alle", "ore", "il"... continua sicuramente
    const sospesa = precedente && /\b(il|al|alle|dalle|ore|giorno|e|di|del)$/i.test(precedente)
    if (!sospesa && (chiuso || nuovaVoce.test(riga))) out.push(riga)
    else out[out.length - 1] += ' ' + riga
    chiuso = /[.;:]$/.test(riga) && !/\b(n|nr|prot|art|h)\.$/i.test(riga)
  }
  return out
}

const RIF_NORMATIVO = /\b(d\.?\s?lgs|d\.?p\.?r|d\.\s?m\.|d\.\s?l\.|legge|decreto|nota|prot(?:ocollo|\.)|delibera|circolare)[^;:]{0,40}$/i
const LUOGO_E_DATA = /^\s*(bologna|casalecchio[\w ]*),?\s*(l[iì]\s*)?$/i

const tipoDi = (t: string) => TIPI.find(([, re]) => re.test(t))?.[0]

export function analizza(testo: string, oggi = new Date()): Analisi {
  const numero = testo.match(/circolare\s*(?:n(?:\.|r\.?|umero)?)?\s*[°º]?\s*(\d{1,4})\b/i)?.[1]
  const oggetto = testo.match(/oggetto\s*:\s*([^\n]+)/i)?.[1].trim()

  // La data della circolare ("Bologna, 10 dicembre 2026") fa da riferimento, non è un evento.
  let rif = oggi
  const intestazione = testo.match(new RegExp(
    `(?:bologna|casalecchio[\\w ]*),?\\s*(?:l[iì]\\s*)?(\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{4}|\\d{1,2}\\s+(?:${M})\\s+\\d{4})`, 'i'))
  if (intestazione) {
    const d = trovaDate(intestazione[1], oggi)[0]
    if (d) rif = new Date(d.data + 'T12:00')
  }

  const eventi: Bozza[] = []
  let contesto: DataTrovata[] = [] // ultima data letta, per le righe di tabella

  for (const blocco of blocchi(testo)) {
    if (/^oggetto\s*:/i.test(blocco)) continue
    const date = trovaDate(blocco, rif).filter((d) => {
      const prima = blocco.slice(0, d.pos)
      return !RIF_NORMATIVO.test(prima) && !LUOGO_E_DATA.test(prima)
    })
    // Cancella le date prima di cercare gli orari (18.01 non è un orario)
    let senzaDate = blocco
    for (const d of trovaDate(blocco, rif)) {
      senzaDate = senzaDate.slice(0, d.pos) + ' '.repeat(d.fine - d.pos) + senzaDate.slice(d.fine)
    }
    const orari = trovaOrari(senzaDate)
    const classi = trovaClassi(blocco)
    const eRiga = orari.length > 0 && (classi.length > 0 || orari[0].pos < 3)
    const usate = date.length ? date : eRiga ? contesto : []
    if (date.length) contesto = date
    if (!usate.length) continue

    const tipo = tipoDi(blocco) ?? tipoDi(oggetto ?? '') ?? 'Altro'
    const base = tipo !== 'Altro' ? tipo : oggetto ?? 'Impegno'
    const crea = (d: DataTrovata, o?: Orario) => eventi.push({
      titolo: classi.length ? `${base} ${classi.join(', ')}` : base,
      tipo, data: d.data, dataFine: d.dataFine, inizio: o?.inizio, fine: o?.fine,
      classi, fonte: blocco,
    })

    for (const d of usate) {
      // ogni orario va alla data che lo precede (o alla prima, se viene prima di tutte)
      const suoi = orari.filter((o) => {
        if (!date.length) return true
        const precedente = [...usate].reverse().find((x) => x.pos < o.pos) ?? usate[0]
        return precedente.pos === d.pos
      })
      if (suoi.length) suoi.forEach((o) => crea(d, o))
      else crea(d)
    }
  }

  // Una data usata come titolo di una tabella non genera un evento a sé
  const puliti = eventi.filter((e) =>
    e.inizio || e.classi.length || !eventi.some((x) => x !== e && x.data === e.data && x.inizio))

  return { numero, oggetto, eventi: puliti }
}
