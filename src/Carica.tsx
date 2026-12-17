import { useState } from 'react'
import { analizza, type Bozza } from './parsing/regole'
import { leggiFile } from './parsing/leggiFile'
import type { Circolare, Evento } from './archivio'
import CampiEvento from './CampiEvento'

type Riga = Bozza & { chiave: string; incluso: boolean }
type Lettura = { circolare: Circolare; righe: Riga[] }

export default function Carica({ pubblica }: { pubblica: (c: Circolare, e: Evento[]) => void }) {
  const [stato, setStato] = useState('')
  const [errore, setErrore] = useState('')
  const [mail, setMail] = useState('')
  const [lettura, setLettura] = useState<Lettura | null>(null)

  const elabora = (testo: string, file: string) => {
    const a = analizza(testo)
    setLettura({
      circolare: {
        id: crypto.randomUUID(), numero: a.numero, oggetto: a.oggetto ?? file, file,
        caricata: new Date().toISOString(), testo,
      },
      righe: a.eventi.map((e) => ({ ...e, chiave: crypto.randomUUID(), incluso: true })),
    })
  }

  const scegli = async (file?: File) => {
    if (!file) return
    setErrore('')
    setLettura(null)
    setStato('Lettura del file')
    try {
      elabora(await leggiFile(file, setStato), file.name)
    } catch (e) {
      console.error(e)
      setErrore(e instanceof Error ? e.message : 'Impossibile leggere il file.')
    } finally {
      setStato('')
    }
  }

  const cambia = (chiave: string, p: Partial<Riga>) =>
    setLettura((l) => l && { ...l, righe: l.righe.map((r) => (r.chiave === chiave ? { ...r, ...p } : r)) })

  const conferma = () => {
    if (!lettura) return
    const eventi = lettura.righe.filter((r) => r.incluso).map(({ chiave, incluso: _, ...e }) => ({
      ...e, id: chiave, circolareId: lettura.circolare.id,
    }))
    pubblica(lettura.circolare, eventi)
  }

  return (
    <section>
      <h2>Carica una circolare</h2>
      <label className="zona">
        Scegli un file PDF, DOCX, PNG, JPG o TXT
        <input type="file" accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.bmp,.txt,.eml"
          onChange={(e) => { scegli(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <details>
        <summary>Oppure incolla il testo di una mail</summary>
        <textarea aria-label="Testo della mail" rows={6} value={mail} onChange={(e) => setMail(e.target.value)} />
        <button onClick={() => elabora(mail, 'Mail incollata')} disabled={!mail.trim()}>Cerca gli impegni</button>
      </details>

      {stato && <p role="status">{stato}…</p>}
      {errore && <p role="alert" className="errore">{errore}</p>}

      {lettura && (
        <>
          <h2>Controlla gli eventi trovati ({lettura.righe.length})</h2>
          <p className="nota">{lettura.circolare.numero ? `Circolare n. ${lettura.circolare.numero} · ` : ''}{lettura.circolare.oggetto}</p>
          {!lettura.righe.length && <p>Nessuna data riconosciuta. Salva la circolare e aggiungi l'evento a mano.</p>}
          {lettura.righe.map((r) => (
            <article key={r.chiave} className={r.incluso ? 'bozza' : 'bozza esclusa'}>
              <label className="includi">
                <input type="checkbox" checked={r.incluso}
                  onChange={(e) => cambia(r.chiave, { incluso: e.target.checked })} /> Includi
              </label>
              <CampiEvento evento={r} cambia={(p) => cambia(r.chiave, p)} />
              <blockquote>{r.fonte}</blockquote>
            </article>
          ))}
          <details>
            <summary>Testo letto dal file</summary>
            <pre>{lettura.circolare.testo}</pre>
          </details>
          <button className="primario" onClick={conferma}>Conferma e pubblica</button>
        </>
      )}
    </section>
  )
}
