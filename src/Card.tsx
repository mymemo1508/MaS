import {
  Bell,
  CalendarDays,
  Check,
  CircleCheck,
  Copy,
  Ellipsis,
  Minus,
  Plus,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { Art } from './Art'
import { Menu, Meter } from './ui'
import { badge, percent, range, type Note } from './model'
import { distance } from '../shared.mjs'

export type Actions = {
  edit: (n: Note) => void
  change: (n: Note) => void
  remove: (n: Note) => void
  copy: (n: Note) => void
  finish: (n: Note) => void
  day: string
}
type PracticeActions = Pick<Actions, 'day' | 'change'> & { practice: true; finish?: () => void }
export function Card({
  n,
  actions: a,
  lifted,
}: {
  n: Note
  actions: Actions | PracticeActions
  lifted: boolean
}) {
  const practice = 'practice' in a
  const p = percent(n)
  const adjust = (amount: number) => a.change({ ...n, current: n.current + amount })
  return (
    <article
      className={'paper' + (n.done ? ' done' : '')}
      data-note={n.id}
      data-lifted={lifted || undefined}
      onClick={(e) => {
        if (!practice && !(e.target as HTMLElement).closest('button,input,label')) a.edit(n)
      }}
    >
      <div className="paper-head">
        {practice ? (
          <span className="paper-title">{n.title}</span>
        ) : (
          <>
            <button className="paper-title" onClick={() => a.edit(n)}>
              {n.title}
            </button>
            <Menu label={n.title + ' 메뉴'} trigger={<Ellipsis size={20} />}>
              <button onClick={() => a.edit(n)}>
                <Pencil />
                노트 편집
              </button>
              <button onClick={() => a.finish(n)}>
                {n.done ? <RotateCcw /> : <CircleCheck />}
                {n.done ? '보드로 복원' : '완료함으로 이동'}
              </button>
              <button onClick={() => a.copy(n)}>
                <Copy />
                노트 복제
              </button>
              <hr />
              <button className="danger-text" onClick={() => a.remove(n)}>
                <Trash2 />
                삭제
              </button>
            </Menu>
          </>
        )}
      </div>
      {(n.body || n.sticker) && (
        <div className="note-body">
          {n.sticker && (
            <span className="sticker">
              <Art name={n.sticker} size={40} />
            </span>
          )}
          {n.body}
        </div>
      )}
      {!!n.steps.length && (
        <div className="steps">
          {n.steps.map((s, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={s.checked}
                disabled={n.done}
                onChange={() =>
                  a.change({
                    ...n,
                    steps: n.steps.map((t, j) => (j === i ? { ...t, checked: !t.checked } : t)),
                  })
                }
              />
              <span className="box">
                <Check size={13} strokeWidth={3.1} />
              </span>
              <span>{s.text}</span>
            </label>
          ))}
        </div>
      )}
      {n.total > 0 && (
        <div className="counter">
          <div className="numbers">
            <span>
              <strong>{n.current}</strong> / {n.total}
              {n.unit}
            </span>
            {!n.done && (
              <span>
                <button
                  className="adjust"
                  disabled={!n.current}
                  onClick={() => adjust(-1)}
                  aria-label="진도 빼기"
                >
                  <Minus />
                </button>
                <button
                  className="adjust"
                  disabled={n.current === n.total}
                  onClick={() => adjust(1)}
                  aria-label="진도 더하기"
                >
                  <Plus />
                </button>
              </span>
            )}
          </div>
          <div className="level">
            <Meter value={p} />
            <b>{p}%</b>
          </div>
        </div>
      )}
      <div className="paper-foot">
        {n.due || n.start ? (
          <>
            <span className="date" title={n.due || n.start}>
              <CalendarDays size={15} />
              {range(n)}
            </span>
            {n.due && !n.done && (
              <span className={'due ' + (distance(a.day, n.due) <= 3 ? 'urgent' : '')}>
                {badge(n.due, a.day)}
              </span>
            )}
          </>
        ) : (
          <span>{n.kind}</span>
        )}
        {n.notify && !n.sample && !n.done && <Bell size={13} />}
        <button
          className="complete"
          title={n.done ? '보드로 복원' : '완료하기'}
          aria-label={n.title + (n.done ? ' 복원' : ' 완료')}
          disabled={!a.finish}
          onClick={() => a.finish?.(n)}
        >
          {n.done ? <RotateCcw size={16} /> : <Check size={14} strokeWidth={3} />}
        </button>
      </div>
    </article>
  )
}
