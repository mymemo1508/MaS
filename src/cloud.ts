import { useEffect, useRef, useState } from 'react'
import { collection, doc, onSnapshot, runTransaction, type Firestore } from 'firebase/firestore'
import { validBoards } from '../shared.mjs'
import type { Board } from './model'
import { db } from './firebase'

type Row = { version: number; position: number; payload: string }
type Rows = Map<string, Row>
type Status =
  | 'loading'
  | 'saved'
  | 'saving'
  | 'offline'
  | 'conflict'
  | 'error'
  | 'failed'
  | 'oversize'
  | 'quota'
const ordered = (rows: Rows): Board[] => {
  const result = Array.from(rows, ([id, row]) => {
    const board = JSON.parse(row.payload)
    if (board.id !== id || !Number.isSafeInteger(row.version)) throw Error('invalid')
    return { board, position: row.position }
  })
    .sort((a, b) => a.position - b.position || a.board.id.localeCompare(b.board.id))
    .map((r) => r.board)
  if (result.length && !validBoards(result)) throw Error('invalid')
  return result
}

// One document per board. Only changed boards participate in a transaction.
async function commit(database: Firestore, uid: string, before: Rows, boards: Board[]) {
  if (!validBoards(boards)) throw Error('invalid')
  const next: Rows = new Map()
  const changed = new Set(before.keys())
  for (const [position, board] of boards.entries()) {
    const payload = JSON.stringify(board)
    if (new TextEncoder().encode(payload).length > 1024 * 1000) throw Error('oversize')
    const old = before.get(board.id)
    if (old && old.payload === payload && old.position === position) {
      changed.delete(board.id)
      next.set(board.id, old)
    } else {
      changed.add(board.id)
      next.set(board.id, { payload, position, version: (old?.version ?? 0) + 1 })
    }
  }
  if (!changed.size) return next
  const refs = Array.from(changed, (id) => doc(database, 'users', uid, 'boards', id))
  await runTransaction(
    database,
    async (tx) => {
      const persisted = await Promise.all(refs.map((ref) => tx.get(ref)))
      for (const snap of persisted) {
        const expected = before.get(snap.id)
        if (
          snap.data()?.version !== expected?.version ||
          snap.data()?.payload !== expected?.payload
        )
          throw Error('conflict')
      }
      for (const ref of refs) {
        const row = next.get(ref.id)
        if (row) tx.set(ref, row)
        else tx.delete(ref)
      }
    },
    { maxAttempts: 3 },
  )
  return next
}

export function useCloudBoards(uid: string) {
  const [boards, setBoards] = useState<Board[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [generation, reconnect] = useState(0)
  const baseline = useRef<Rows>(new Map())
  const pending = useRef<Board[] | null>(null)
  const writing = useRef(false)
  const alive = useRef(false)
  const buffered = useRef<Rows | null>(null)
  const paused = useRef(false)
  const hasLoaded = useRef(false)
  function receive(rows: Rows) {
    if (pending.current || paused.current) {
      buffered.current = rows
      return
    }
    try {
      const values = ordered(rows)
      baseline.current = rows
      hasLoaded.current = true
      setBoards((prev) => (JSON.stringify(prev) === JSON.stringify(values) ? prev : values))
      setStatus('saved')
    } catch {
      setStatus('failed')
    }
  }
  function pause(value: boolean) {
    paused.current = value
    if (!value && !pending.current && buffered.current) {
      const latest = buffered.current
      buffered.current = null
      receive(latest)
    }
  }

  useEffect(() => {
    alive.current = true
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      alive.current = false
      window.removeEventListener('beforeunload', warn)
    }
  }, [])
  useEffect(() => {
    if (!db) return
    let listening = true
    const stop = onSnapshot(
      collection(db, 'users', uid, 'boards'),
      { includeMetadataChanges: true },
      (snap) => {
        if (!listening || snap.metadata.hasPendingWrites) return
        if (snap.metadata.fromCache) {
          if (hasLoaded.current && !pending.current) setStatus('offline')
          return
        }
        receive(new Map(snap.docs.map((d) => [d.id, d.data() as Row])))
      },
      (err) => {
        if (listening) setStatus(err.code === 'resource-exhausted' ? 'quota' : 'failed')
      },
    )
    const timer = setTimeout(() => {
      if (!hasLoaded.current) setStatus((s) => (s === 'loading' ? 'failed' : s))
    }, 15000)
    return () => {
      listening = false
      stop()
      clearTimeout(timer)
    }
  }, [uid, generation])

  async function flush() {
    if (!db || writing.current || !pending.current || !alive.current) return
    setStatus('saving')
    writing.current = true
    try {
      while (pending.current && alive.current) {
        const batch: Board[] = pending.current
        const before = baseline.current
        const saved = await commit(db, uid, before, batch)
        if (!alive.current) return
        baseline.current = saved
        if (batch === pending.current) pending.current = null
      }
      if (alive.current) {
        setStatus('saved')
        // A snapshot may have arrived before the commit was acknowledged. Never
        // replace our newer version with an older snapshot.
        const remote = buffered.current
        buffered.current = null
        if (remote) {
          const saved = baseline.current
          const matches =
            remote.size === saved.size &&
            [...saved].every(
              ([id, row]) =>
                remote.get(id)?.version === row.version && remote.get(id)?.payload === row.payload,
            )
          if (!matches) reconnect((v) => v + 1)
        }
      }
    } catch (error) {
      if (!alive.current) return
      const code = (error as { code?: string }).code
      const reason = (error as Error).message
      setStatus(
        reason === 'conflict' || reason === 'oversize'
          ? reason
          : code === 'resource-exhausted'
            ? 'quota'
            : 'error',
      )
    } finally {
      writing.current = false
    }
  }
  function update(values: Board[]) {
    if (!alive.current || !hasLoaded.current) return
    pending.current = values
    setBoards(values)
    void flush()
  }
  function retry() {
    if (pending.current) void flush()
    else reconnect((v) => v + 1)
  }
  return { boards, update, status, project: '', retry, pause }
}
