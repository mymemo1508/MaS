import { iso, ratio, distance } from '../shared.mjs'
export type Step = { text: string; checked: boolean }
export type Note = {
  id: string
  title: string
  column: string
  body: string
  kind: string
  sticker: string
  start: string
  due: string
  steps: Step[]
  total: number
  current: number
  unit: string
  done: boolean
  sample: boolean
  notify: boolean
  updated: string
}
export type Column = { id: string; title: string; color: string; icon: string }
export type Board = {
  id: string
  title: string
  columns: Column[]
  notes: Note[]
  imported?: boolean
}
export const uid = () => crypto.randomUUID()
export const newNote = (column: string): Note => ({
  id: uid(),
  column,
  title: '',
  body: '',
  kind: '할 일',
  sticker: '',
  start: '',
  due: '',
  steps: [],
  total: 0,
  current: 0,
  unit: '강',
  done: false,
  sample: false,
  notify: true,
  updated: iso(),
})
export const newColumn = (i = 0): Column => ({
  id: uid(),
  title: '',
  color: ['lemon', 'mint', 'sky', 'lilac', 'rose', 'peach'][i % 6],
  icon: ['award', 'cap', 'book', 'code', 'heart', 'star'][i % 6],
})
export const emptyBoard = (title: string, category: Column): Board => ({
  id: uid(),
  title,
  columns: [category],
  notes: [],
})
export const percent = (n: Note) => Math.round(ratio(n) * 100)
export function range(n: Note) {
  const short = (s: string) => s.slice(5).replace('-', '.')
  if (!n.due) return n.start ? short(n.start) + ' 시작' : ''
  return n.start && n.start !== n.due
    ? short(n.start) + ' – ' + short(n.due)
    : short(n.due) + ' (' + '일월화수목금토'[new Date(n.due).getUTCDay()] + ')'
}
export const badge = (due: string, day = iso()) => {
  const d = distance(day, due)
  return d === 0 ? 'D-Day' : d < 0 ? 'D+' + -d : 'D-' + d
}
export function moveItem(board: Board, id: string, column: string, before?: string) {
  const mover = board.notes.find((n) => n.id === id)
  if (!mover || id === before) return board
  const notes = board.notes.filter((n) => n.id !== id)
  const pos = notes.findIndex((n) => n.id === before)
  notes.splice(pos < 0 ? notes.length : pos, 0, { ...mover, column })
  return { ...board, notes }
}
