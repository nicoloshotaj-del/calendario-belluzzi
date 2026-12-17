import { useState } from 'react'
import type { Circolare, Evento } from './archivio'

type Props = { circolari: Circolare[]; eventi: Evento[]; elimina: (id: string) => void }

export default function ElencoCircolari({ circolari, eventi, elimina }: Props) {
  const [cerca, setCerca] = useState('')
  const q = cerca.toLowerCase()
  const trovate = circolari.filter((c) => `${c.numero} ${c.oggetto} ${c.testo}`.toLowerCase().includes(q))

  return (
    <section>
      <h2>Archivio circolari</h2>
      <input type="search" aria-label="Cerca" placeholder="Cerca per numero, oggetto o testo"
        value={cerca} onChange={(e) => setCerca(e.target.value)} />
      {!trovate.length && <p>{circolari.length ? 'Nessun risultato.' : 'Non hai ancora caricato circolari.'}</p>}
      {trovate.map((c) => (
        <article key={c.id} className="bozza">
          <h3>{c.numero ? `n. ${c.numero} · ` : ''}{c.oggetto}</h3>
          <p className="nota">{c.file} · {eventi.filter((e) => e.circolareId === c.id).length} eventi</p>
          <details><summary>Leggi il testo</summary><pre>{c.testo}</pre></details>
          <button className="pericolo"
            onClick={() => confirm('Eliminare la circolare e i suoi eventi?') && elimina(c.id)}>Elimina</button>
        </article>
      ))}
    </section>
  )
}
