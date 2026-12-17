// Archivio locale (localStorage). In seguito si potrà sostituire con un database.
import { useEffect, useState } from 'react'
import type { Bozza } from './parsing/regole'

export type Evento = Omit<Bozza, 'fonte'> & { id: string; circolareId?: string; fonte?: string }
export type Circolare = { id: string; numero?: string; oggetto: string; file: string; caricata: string; testo: string }

export function useSalvato<T>(chiave: string, iniziale: T) {
  const [valore, setValore] = useState<T>(() => {
    try {
      const s = localStorage.getItem(chiave)
      return s ? (JSON.parse(s) as T) : iniziale
    } catch {
      return iniziale
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(chiave, JSON.stringify(valore))
    } catch {
      alert('Memoria del browser piena: elimina qualche circolare.')
    }
  }, [chiave, valore])
  return [valore, setValore] as const
}

export const giornoDopo = (data: string) => {
  const d = new Date(data + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Formato standard .ics, importabile in Google Calendar. */
export function creaIcs(eventi: Evento[]): string {
  const num = (s: string) => s.replace(/[-:]/g, '')
  const testo = (s: string) => s.replace(/([\;,])/g, '\\$1').replace(/\n/g, '\\n')
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')
  const righe = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calendario Belluzzi//IT']
  for (const e of eventi) {
    righe.push('BEGIN:VEVENT', `UID:${e.id}@calendario-belluzzi`, `DTSTAMP:${stamp}`, `SUMMARY:${testo(e.titolo)}`)
    if (e.inizio) {
      const fine = e.fine ?? `${String(Math.min(+e.inizio.slice(0, 2) + 1, 23)).padStart(2, '0')}:${e.inizio.slice(3)}`
      righe.push(`DTSTART:${num(e.data)}T${num(e.inizio)}00`, `DTEND:${num(e.data)}T${num(fine)}00`)
    } else {
      righe.push(`DTSTART;VALUE=DATE:${num(e.data)}`, `DTEND;VALUE=DATE:${num(giornoDopo(e.dataFine ?? e.data))}`)
    }
    righe.push('END:VEVENT')
  }
  righe.push('END:VCALENDAR')
  return righe.join('\r\n')
}
