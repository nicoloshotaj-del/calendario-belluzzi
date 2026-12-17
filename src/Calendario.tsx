import { useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import itLocale from '@fullcalendar/core/locales/it'
import { creaIcs, giornoDopo, type Circolare, type Evento } from './archivio'
import { TIPI } from './parsing/regole'
import CampiEvento from './CampiEvento'

type Props = {
  eventi: Evento[]
  circolari: Circolare[]
  salva: (e: Evento) => void
  elimina: (id: string) => void
}

export default function Calendario({ eventi, circolari, salva, elimina }: Props) {
  const [classe, setClasse] = useState('')
  const [tipo, setTipo] = useState('')
  const [aperto, setAperto] = useState<Evento | null>(null)
  const stretto = window.innerWidth < 640

  const classi = [...new Set(eventi.flatMap((e) => e.classi))].sort()
  // Gli eventi senza classi riguardano tutto l'istituto
  const visibili = eventi.filter((e) =>
    (!classe || !e.classi.length || e.classi.includes(classe)) && (!tipo || e.tipo === tipo))

  const scarica = () => {
    const url = URL.createObjectURL(new Blob([creaIcs(visibili)], { type: 'text/calendar' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'impegni.ics' })
    a.click()
    URL.revokeObjectURL(url)
  }

  const nuovo = (data = new Date().toLocaleDateString('sv-SE')) =>
    setAperto({ id: crypto.randomUUID(), titolo: '', tipo: 'Riunione', data, classi: [] })

  const circolare = circolari.find((c) => c.id === aperto?.circolareId)

  return (
    <section>
      <div className="barra">
        <select aria-label="Classe" value={classe} onChange={(e) => setClasse(e.target.value)}>
          <option value="">Tutte le classi</option>
          {classi.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Tutti i tipi</option>
          {[...TIPI.map(([t]) => t), 'Altro'].map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="primario" onClick={() => nuovo()}>Nuovo evento</button>
        <button onClick={scarica} disabled={!visibili.length}>Esporta .ics</button>
      </div>

      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, listPlugin]}
        initialView={stretto ? 'listMonth' : 'dayGridMonth'}
        locale={itLocale}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' }}
        height="auto"
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        eventDisplay="block"
        events={visibili.map((e) => ({
          id: e.id,
          title: e.titolo,
          start: e.inizio ? `${e.data}T${e.inizio}` : e.data,
          end: e.inizio ? (e.fine ? `${e.data}T${e.fine}` : undefined) : giornoDopo(e.dataFine ?? e.data),
          allDay: !e.inizio,
        }))}
        eventClick={(info) => setAperto(eventi.find((e) => e.id === info.event.id) ?? null)}
      />

      {aperto && (
        <div className="sfondo" onClick={() => setAperto(null)}>
          <form className="finestra" onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); salva(aperto); setAperto(null) }}>
            <CampiEvento evento={aperto} cambia={(p) => setAperto({ ...aperto, ...p })} />
            {circolare && <p className="nota">Dalla circolare {circolare.numero ?? ''}: {circolare.oggetto}</p>}
            {aperto.fonte && <blockquote>{aperto.fonte}</blockquote>}
            <div className="barra">
              <button className="primario">Salva</button>
              <button type="button" onClick={() => setAperto(null)}>Chiudi</button>
              {eventi.some((e) => e.id === aperto.id) && (
                <button type="button" className="pericolo"
                  onClick={() => { elimina(aperto.id); setAperto(null) }}>Elimina</button>
              )}
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
