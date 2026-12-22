import { useState, useEffect, useRef } from 'react'
import type { Board } from './model'
import { validBoards } from '../shared.mjs'

const localKey = 'mas-boards-v1'
const endpoint = './api/boards'
type Snapshot = { boards: Board[] | null; revision: number; project: string }
const readLocal = (): Snapshot =>
  JSON.parse(localStorage.getItem(localKey) || '{"revision":0,"project":"","boards":null}')

// Previously the first visit wrote a sample board as revision 1. Never discard edits
// or hide mixed workspaces. Opening the welcome screen must not trigger a write.
function isOriginalDemo({ boards, revision }: Snapshot) {
  if (revision !== 1 || boards?.length !== 1) return false
  const [board] = boards
  return (
    !board.imported &&
    board.title === '취업 준비' &&
    board.columns.map((c) => c.title).join('|') === '자격증|학점은행제|NCS · 전공필기|코딩테스트' &&
    board.notes.length === 16 &&
    board.notes.every((note) => note.sample && !note.notify)
  )
}
async function open(): Promise<Snapshot> {
  // A Pages deployment has no local server. Skip the API probe entirely.
  if (import.meta.env.MODE === 'pages') return readLocal()
  const res = await fetch(endpoint, { cache: 'no-store' })
  if (res.status === 404 || (res.ok && res.headers.get('content-type')?.includes('text/html')))
    return readLocal()
  if (!res.ok) throw Error()
  return res.json()
}
async function save({ project, boards, revision }: Snapshot) {
  if (!validBoards(boards)) throw Error('노트 입력값을 확인해 주세요.')
  if (!project) {
    if (readLocal().revision !== revision) throw Error('conflict')
    localStorage.setItem(localKey, JSON.stringify({ project, boards, revision: revision + 1 }))
    return revision + 1
  }
  const res = await fetch(endpoint, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revision, boards }),
  })
  if (res.status === 409) throw Error('conflict')
  if (!res.ok) throw Error()
  return (await res.json()).revision
}
export function useBoards() {
  const [boards, set] = useState<Board[]>([])
  const [status, setStatus] = useState('loading')
  const state = useRef<Snapshot>({ boards: null, project: '', revision: 0 })
  const writing = useRef(false)
  const dirty = useRef(false)
  async function flush() {
    if (writing.current) return
    writing.current = true
    setStatus('saving')
    try {
      do {
        const payload = { ...state.current }
        state.current.revision = await save(payload)
        dirty.current = payload.boards !== state.current.boards
      } while (dirty.current)
      setStatus('saved')
    } catch (e) {
      setStatus(e instanceof Error && e.message === 'conflict' ? 'conflict' : 'error')
    } finally {
      writing.current = false
    }
  }
  function update(boards: Board[]) {
    state.current.boards = boards
    dirty.current = true
    set(boards)
    void flush()
  }
  useEffect(() => {
    open()
      .then((s) => {
        if (s.boards && !validBoards(s.boards)) throw Error()
        state.current = s
        set(isOriginalDemo(s) ? [] : (s.boards ?? []))
        setStatus('saved')
      })
      .catch(() => setStatus('failed'))
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
  return { boards, update, status, project: state.current.project, retry: flush }
}
