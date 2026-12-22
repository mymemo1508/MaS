import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Art } from './Art'
import { type Board, type Note, range } from './model'
import { iso } from '../shared.mjs'

type Props = {
  board: Board
  notes: Note[]
  edit?: (n: Note) => void
  create?: (column: string, date: string) => void
  initialDate?: string
}
export function Year({ board, notes, edit, create, initialDate }: Props) {
  const [year, setYear] = useState(
    initialDate ? Number(initialDate.slice(0, 4)) : new Date().getFullYear(),
  )
  const [month, select] = useState<number>()
  const months = Array.from({ length: 12 }, (_, i) => year + '-' + String(i + 1).padStart(2, '0'))
  const now = iso().slice(0, 7)
  const inMonth = (n: Note, m: string) =>
    (n.due || n.start).slice(0, 7) >= m && (n.start || n.due).slice(0, 7) <= m
  const sorted = notes
    .filter((n) => months.some((m) => inMonth(n, m)))
    .sort((a, b) => (a.start || a.due).localeCompare(b.start || b.due))
  const list = sorted.filter((n) => month === undefined || inMonth(n, months[month]))
  function move(amount: number) {
    setYear(year + amount)
    select(undefined)
  }
  return (
    <section className="year">
      <div className="year-head">
        {create && (
          <button
            className="icon"
            aria-label="이전 연도"
            disabled={year <= 1900}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
        )}
        <h2>{year}년</h2>
        {create && (
          <>
            <button
              className="icon"
              aria-label="다음 연도"
              disabled={year >= 2199}
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
            <button
              className="btn"
              onClick={() => {
                setYear(new Date().getFullYear())
                select(undefined)
              }}
            >
              올해
            </button>
          </>
        )}
        <span>월을 선택하면 아래에서 일정을 모아 볼 수 있어요.</span>
      </div>
      <div className="calendar-scroll">
        <table style={{ minWidth: 80 + board.columns.length * 218 }}>
          <thead>
            <tr>
              <th>월</th>
              {board.columns.map((c) => (
                <th key={c.id}>
                  <div className="inline">
                    <span className={c.color}>
                      <Art name={c.icon} size={26} />
                    </span>
                    {c.title}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {months.map((m, i) => (
              <tr key={m} className={month === i ? 'selected' : m === now ? 'now' : ''}>
                <th>
                  <button
                    onClick={() => select(month === i ? undefined : i)}
                    aria-pressed={month === i}
                  >
                    {i + 1}월
                  </button>
                </th>
                {board.columns.map((c) => {
                  const events = sorted.filter((n) => n.column === c.id && inMonth(n, m))
                  return (
                    <td key={c.id} className={c.color}>
                      {events.map((n) => (
                        <button
                          key={n.id}
                          className={'event' + (n.done ? ' struck' : '')}
                          title={range(n) + ' ' + n.title}
                          disabled={!edit}
                          onClick={() => edit?.(n)}
                        >
                          <span>{n.title}</span>
                          <small>{range(n)}</small>
                        </button>
                      ))}
                      {create && (
                        <button
                          className="new-event"
                          aria-label={c.title + ' ' + (i + 1) + '월 일정 추가'}
                          onClick={() => create(c.id, m === now ? iso() : m + '-01')}
                        >
                          <Plus size={16} />
                        </button>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="list-heading">
        <h3>
          {month === undefined ? '연간 일정' : month + 1 + '월 일정'} · {list.length}
        </h3>
        {month !== undefined && (
          <button className="btn" onClick={() => select(undefined)}>
            전체 보기
          </button>
        )}
      </div>
      {list.map((n) => (
        <button
          key={n.id}
          className={'list-row ' + board.columns.find((c) => c.id === n.column)!.color}
          disabled={!edit}
          onClick={() => edit?.(n)}
        >
          <span className="kind">{n.kind}</span>
          <strong className={n.done ? 'struck' : ''}>{n.title}</strong>
          <span>{range(n)}</span>
        </button>
      ))}
      {!list.length && (
        <div className="empty">등록된 일정이 없어요. 표의 ＋를 눌러 일정을 추가하세요.</div>
      )}
    </section>
  )
}
