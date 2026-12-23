import { useState } from 'react'
import { Cloud, CloudUpload, LogOut } from 'lucide-react'
import type { User } from 'firebase/auth'
import type { Board } from './model'
import { Modal } from './ui'
import './account.css'

export function Login({ start, disabled }: { start: () => void; disabled: boolean }) {
  return (
    <button className="google-login" disabled={disabled} onClick={start}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path
          fill="#4285f4"
          d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.56 2.69-3.88 2.69-6.62Z"
        />
        <path
          fill="#34a853"
          d="M9 18c2.43 0 4.47-.81 5.95-2.18l-2.91-2.26c-.81.54-1.84.86-3.04.86a5.4 5.4 0 0 1-5.08-3.73H.91v2.33A9 9 0 0 0 9 18Z"
        />
        <path fill="#fbbc05" d="M3.92 10.69a5.41 5.41 0 0 1 0-3.38V4.98H.91a9 9 0 0 0 0 8.04Z" />
        <path
          fill="#ea4335"
          d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .91 4.98l3.01 2.33A5.4 5.4 0 0 1 9 3.58Z"
        />
      </svg>
      Google로 로그인
    </button>
  )
}

export function Account({
  user,
  migrate,
  leave,
  disabled,
  status,
}: {
  user: User
  migrate?: () => void
  leave: () => void
  disabled: boolean
  status: string
}) {
  return (
    <div className="account">
      <strong>{user.email || user.displayName}</strong>
      <span>
        <Cloud size={15} />
        {status === 'saved'
          ? '동기화 완료'
          : status === 'saving'
            ? '동기화 중…'
            : status === 'offline'
              ? '연결 대기 중'
              : '동기화 확인 필요'}
      </span>
      {migrate && (
        <button disabled={disabled} onClick={migrate}>
          <CloudUpload size={17} />
          기기 보드 가져오기
        </button>
      )}
      <button disabled={disabled} onClick={leave}>
        <LogOut size={16} />
        로그아웃
      </button>
    </div>
  )
}

export function Transfer({
  source,
  existing,
  local,
  email,
  close,
  copy,
}: {
  source: Board[]
  existing: Board[]
  local: boolean
  email: string
  close: () => void
  copy: (boards: Board[]) => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const isNew = (id: string) => !existing.some((b) => b.id === id)
  const items = source.filter((b) => isNew(b.id) && selected.includes(b.id))
  return (
    <Modal title="기기 보드 가져오기" close={close}>
      <p>
        {local ? 'PC에' : '이 브라우저에'} 저장된 보드 중{' '}
        <strong className="transfer-account">{email}</strong> 계정에 복사할 보드를 선택하세요.
      </p>
      <div className="transfer-list">
        {source.map((board) => (
          <label key={board.id}>
            <input
              type="checkbox"
              checked={isNew(board.id) && selected.includes(board.id)}
              disabled={!isNew(board.id)}
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? [...selected, board.id]
                    : selected.filter((id) => id !== board.id),
                )
              }
            />
            <span>{board.title}</span>
            <small>{isNew(board.id) ? '노트 ' + board.notes.length + '개' : '이미 가져옴'}</small>
          </label>
        ))}
      </div>
      <p className="notice">
        기기 원본은 그대로 남아요. 이후에는 로그인 상태에서 편집한 내용만 다른 기기와 동기화됩니다.
      </p>
      <footer>
        <button className="btn" onClick={close}>
          나중에
        </button>
        <button
          className="btn primary"
          disabled={!items.length}
          onClick={() => copy(items.map((b) => ({ ...b, imported: true })))}
        >
          {items.length}개 가져오기
        </button>
      </footer>
    </Modal>
  )
}
