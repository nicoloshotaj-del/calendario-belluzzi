import { TIPI, type Bozza } from './parsing/regole'

type Campi = Omit<Bozza, 'fonte'>

export default function CampiEvento({ evento: e, cambia }: { evento: Campi; cambia: (p: Partial<Campi>) => void }) {
  return (
    <div className="campi">
      <label className="largo">Titolo
        <input required value={e.titolo} onChange={(x) => cambia({ titolo: x.target.value })} />
      </label>
      <label>Tipo
        <select value={e.tipo} onChange={(x) => cambia({ tipo: x.target.value })}>
          {[...TIPI.map(([t]) => t), 'Altro'].map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label>Data
        <input type="date" required value={e.data}
          onChange={(x) => cambia({ data: x.target.value, dataFine: undefined })} />
      </label>
      <label>Inizio
        <input type="time" value={e.inizio ?? ''} onChange={(x) => cambia({ inizio: x.target.value || undefined })} />
      </label>
      <label>Fine
        <input type="time" value={e.fine ?? ''} min={e.inizio}
          onChange={(x) => cambia({ fine: x.target.value || undefined })} />
      </label>
      <label className="largo">Classi (separate da virgola, vuoto = tutto l'istituto)
        <input defaultValue={e.classi.join(', ')}
          onChange={(x) => cambia({ classi: x.target.value.toUpperCase().split(/[,;\s]+/).filter(Boolean) })} />
      </label>
      {e.dataFine && <p className="nota largo">Periodo fino al {e.dataFine.split('-').reverse().join('/')}</p>}
    </div>
  )
}
