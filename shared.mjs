/** Local calendar days. UTC arithmetic avoids DST shifts and timezone-dependent parsing. */
export function iso(day = new Date()) {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}
export function shift(day, delta) {
  return new Date(Date.parse(day) + delta * 86400000).toISOString().slice(0, 10)
}
export function distance(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000)
}
export function ratio(note) {
  if (note.done) return 1
  if (note.steps.length) return note.steps.filter((s) => s.checked).length / note.steps.length
  return note.total ? note.current / note.total : 0
}

const str = (value, max = 100) => typeof value === 'string' && value.length <= max
const name = (value) => str(value) && !!value.trim()
export const isCalendarDate = (value) =>
  str(value, 10) &&
  /^(19|20|21)\d\d-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  shift(value, 0) === value
const date = (value) => value === '' || isCalendarDate(value)
const int = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 99999
const unique = (rows) =>
  Array.isArray(rows) &&
  rows.every((r) => r && name(r.id)) &&
  new Set(rows.map((r) => r.id)).size === rows.length

export const colors = ['lemon', 'mint', 'sky', 'lilac', 'rose', 'peach']
export const icons = ['award', 'cap', 'book', 'code', 'heart', 'star']
export const stickers = ['', 'pencil', 'books', 'keyboard', 'target', 'planet', 'coffee']
export const kinds = ['할 일', '접수', '학습', '시험', '메모']

export function validBoards(boards) {
  return (
    unique(boards) &&
    boards.length > 0 &&
    boards.every(
      (b) =>
        name(b.title) &&
        (b.imported === undefined || typeof b.imported === 'boolean') &&
        unique(b.columns) &&
        b.columns.length > 0 &&
        b.columns.every(
          (c) => name(c.title) && colors.includes(c.color) && icons.includes(c.icon),
        ) &&
        unique(b.notes) &&
        b.notes.every(
          (n) =>
            name(n.title) &&
            b.columns.some((c) => c.id === n.column) &&
            kinds.includes(n.kind) &&
            str(n.body, 4000) &&
            stickers.includes(n.sticker) &&
            date(n.start) &&
            date(n.due) &&
            (!n.start || !n.due || n.start <= n.due) &&
            ['done', 'notify', 'sample'].every((key) => typeof n[key] === 'boolean') &&
            int(n.current) &&
            int(n.total) &&
            n.current <= n.total &&
            str(n.unit, 12) &&
            Array.isArray(n.steps) &&
            !(n.steps.length && n.total) &&
            n.steps.every((s) => s && name(s.text) && typeof s.checked === 'boolean') &&
            date(n.updated) &&
            n.updated,
        ),
    )
  )
}

/** A minimal read-only handoff. Never include descriptions, links or checklist text. */
export function brief(boards, today = iso(), days = 7) {
  const tasks = []
  for (const board of boards) {
    for (const n of board.notes) {
      if (n.sample || n.done || !n.notify) continue
      const left = n.due ? distance(today, n.due) : null
      const opening = n.start ? distance(today, n.start) : null
      const idle = distance(n.updated, today)
      const why = []
      if (left !== null && left <= days)
        why.push(left < 0 ? '기한 지남' : left === 0 ? '오늘 마감' : '마감 임박')
      if (opening !== null && opening >= 0 && opening <= days)
        why.push(opening === 0 ? '오늘 시작' : '시작 예정')
      if (n.kind === '접수' && opening !== null && opening < 0 && left > 0) why.push('접수 중')
      if ((n.kind === '학습' || n.total || n.steps.length) && idle >= 7 && ratio(n) < 1)
        why.push('7일 이상 미갱신')
      if (why.length)
        tasks.push({
          board: board.title,
          category: board.columns.find((c) => c.id === n.column).title,
          title: n.title,
          type: n.kind,
          start: n.start,
          due: n.due,
          daysLeft: left,
          progress: Math.round(ratio(n) * 100),
          lastUpdated: n.updated,
          reasons: why,
        })
    }
  }
  return tasks.sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity))
}
