import { describe, expect, it } from 'vitest'
import { analizza } from '../src/parsing/regole'

const oggi = new Date('2026-12-10T12:00')

describe('analizza', () => {
  it('legge una circolare con tabella di orari', () => {
    const a = analizza(`Circolare n. 145
Bologna, 10 dicembre 2026
Oggetto: Consigli di classe di gennaio

Ai sensi del D.Lgs. 16/04/1994 n. 297, i consigli sono convocati come segue.

Lunedì 18 gennaio 2027
ore 14.30 - 15.30 classe 4A
ore 15.30 - 16.30 classe 5B`, oggi)
    expect(a.numero).toBe('145')
    expect(a.oggetto).toBe('Consigli di classe di gennaio')
    expect(a.eventi.map((e) => [e.data, e.inizio, e.fine, e.classi.join()])).toEqual([
      ['2027-01-18', '14:30', '15:30', '4A'],
      ['2027-01-18', '15:30', '16:30', '5B'],
    ])
    expect(a.eventi[0].tipo).toBe('Consiglio di classe')
  })

  it("unisce una frase spezzata e deduce l'anno scolastico", () => {
    const a = analizza(`Il collegio docenti è convocato il giorno 19 gennaio alle
ore 15:00 in aula magna.`, oggi)
    expect(a.eventi).toHaveLength(1)
    expect(a.eventi[0]).toMatchObject({ data: '2027-01-19', inizio: '15:00', tipo: 'Collegio docenti' })
  })

  it('riconosce periodi, date numeriche e intervalli', () => {
    const a = analizza(`Sospensione delle attività dal 23 al 31 dicembre.

La verifica della 3^C è il 14/01 dalle 9 alle 11.`, oggi)
    expect(a.eventi[0]).toMatchObject({ data: '2026-12-23', dataFine: '2026-12-31' })
    expect(a.eventi[1]).toMatchObject({ data: '2027-01-14', inizio: '09:00', fine: '11:00', classi: ['3C'] })
  })

  it('non inventa eventi', () => {
    expect(analizza('Vista la nota prot. n. 4521 del 02/12/2026, si comunica quanto segue.', oggi).eventi).toEqual([])
    expect(analizza('Il 31/02/2027 non esiste.', oggi).eventi).toEqual([])
  })
})
