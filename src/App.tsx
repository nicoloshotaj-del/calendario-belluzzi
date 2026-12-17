import { useState } from 'react'
import { useSalvato, type Circolare, type Evento } from './archivio'
import Calendario from './Calendario'
import Carica from './Carica'
import ElencoCircolari from './ElencoCircolari'

const PAGINE = ['Calendario', 'Carica', 'Circolari'] as const

export default function App() {
  const [pagina, setPagina] = useState<(typeof PAGINE)[number]>('Calendario')
  const [eventi, setEventi] = useSalvato<Evento[]>('eventi', [])
  const [circolari, setCircolari] = useSalvato<Circolare[]>('circolari', [])

  return (
    <>
      <header>
        <h1>Calendario Belluzzi da Vinci</h1>
        <nav>
          {PAGINE.map((p) => (
            <button key={p} aria-current={p === pagina ? 'page' : undefined} onClick={() => setPagina(p)}>{p}</button>
          ))}
        </nav>
      </header>
      <main>
        {pagina === 'Calendario' && (
          <Calendario eventi={eventi} circolari={circolari}
            salva={(n) => setEventi((v) => [...v.filter((e) => e.id !== n.id), n])}
            elimina={(id) => setEventi((v) => v.filter((e) => e.id !== id))} />
        )}
        {pagina === 'Carica' && (
          <Carica pubblica={(c, nuovi) => {
            setCircolari((v) => [c, ...v])
            setEventi((v) => [...v, ...nuovi])
            setPagina('Calendario')
          }} />
        )}
        {pagina === 'Circolari' && (
          <ElencoCircolari circolari={circolari} eventi={eventi}
            elimina={(id) => {
              setCircolari((v) => v.filter((c) => c.id !== id))
              setEventi((v) => v.filter((e) => e.circolareId !== id))
            }} />
        )}
      </main>
    </>
  )
}
