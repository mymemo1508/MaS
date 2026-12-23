import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { Modal } from './ui'
import { Dot } from './Art'
import { range, type Board, type Note } from './model'
import { brief } from '../shared.mjs'

const available = () => typeof Notification !== 'undefined' && window.isSecureContext
export function useNotifications(boards: Board[], day: string, saved: boolean, uid?: string) {
  const suffix = uid ? '-' + uid : ''
  const optIn = 'mas-desktop-alerts' + suffix
  const last = 'mas-last-alert' + suffix
  const enabled = () =>
    available() && Notification.permission === 'granted' && localStorage.getItem(optIn) === 'on'
  const [active, set] = useState(enabled)
  const [notice, report] = useState('')
  async function toggle() {
    if (active) {
      localStorage.removeItem(optIn)
      set(false)
      report('')
      return
    }
    try {
      if (available() && (await Notification.requestPermission()) === 'granted') {
        localStorage.setItem(optIn, 'on')
        set(true)
        report('')
      } else report('브라우저의 사이트 설정에서 알림을 허용해 주세요.')
    } catch {
      report('이 브라우저에서는 알림을 켤 수 없습니다.')
    }
  }
  useEffect(() => {
    if (!active || !saved || !enabled()) return
    const tasks = brief(boards, day)
    if (!tasks.length || localStorage.getItem(last) === day) return
    try {
      const note = new Notification('MaS · 확인할 일정 ' + tasks.length + '개', {
        body: '진행 중인 접수와 마감일, 학습 진도를 확인하세요.',
        icon: './mars.svg',
        tag: 'mas-summary',
      })
      note.onclick = () => {
        window.focus()
        note.close()
      }
      localStorage.setItem(last, day)
    } catch {
      localStorage.removeItem(optIn)
      set(false)
      report('이 브라우저에서는 알림을 표시할 수 없습니다.')
    }
  }, [day, boards, active, saved])
  return { active, toggle, notice }
}

type Props = {
  board: Board
  day: string
  edit: (n: Note) => void
  close: () => void
  setup: () => void
  notifications: ReturnType<typeof useNotifications>
}
export function Alerts({ board, day, edit, close, setup, notifications }: Props) {
  const items = board.notes.flatMap((note) =>
    brief([{ ...board, notes: [note] }], day).map((row) => ({ note, row })),
  )
  items.sort((a, b) => (a.row.daysLeft ?? Infinity) - (b.row.daysLeft ?? Infinity))
  return (
    <Modal title="알림" close={close}>
      <p className="hint">
        {board.title} · 7일 안에 시작하거나 마감하는 일정, 기한이 지난 일, 진행 중인 접수와 한 주
        이상 갱신하지 않은 학습을 표시합니다.
      </p>
      {items.map(({ note, row }) => (
        <button className="alert" onClick={() => edit(note)} key={note.id}>
          <Bell size={17} />
          <div>
            <strong>{note.title}</strong>
            <small>
              {row.reasons.join(' · ')} {range(note)}
            </small>
          </div>
        </button>
      ))}
      {!items.length && (
        <div className="empty">
          확인할 알림이 없어요.
          <br />
          예시 노트는 알림에서 제외됩니다.
        </div>
      )}
      {available() && (
        <>
          <hr />
          <label className="line">
            브라우저 알림
            <input
              type="checkbox"
              role="switch"
              checked={notifications.active}
              onChange={notifications.toggle}
            />
          </label>
          <p className="hint">
            {notifications.notice ||
              'MaS가 열린 동안 모든 보드에서 확인할 일정이 있으면 하루 한 번 알려 드려요.'}
          </p>
        </>
      )}
      <footer>
        <button className="btn primary" onClick={setup}>
          <Dot />
          Dot 연동 설정
        </button>
      </footer>
    </Modal>
  )
}
