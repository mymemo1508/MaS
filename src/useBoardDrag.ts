import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { moveItem, type Board } from './model'

type Preview = { board: Board; note?: string; column?: string }
type Point = { x: number; y: number }

function floatingCopy(source: HTMLElement, scale: number) {
  const wrap = document.createElement('div')
  wrap.className = 'drag-preview'
  wrap.inert = true
  wrap.setAttribute('aria-hidden', 'true')
  const copy = source.cloneNode(true) as HTMLElement
  // A detached note still needs the category's palette.
  if (source.dataset.note) {
    const column = source.closest('.column')!
    for (const name of column.classList) if (name !== 'column') wrap.classList.add(name)
  }
  wrap.style.width = source.getBoundingClientRect().width / scale + 'px'

  wrap.append(copy)
  document.body.append(wrap)
  return wrap
}

function edgeSpeed(pos: number, low: number, high: number) {
  const edge = 44
  const amount = Math.max(0, Math.min(1, (edge - Math.min(pos - low, high - pos)) / edge))
  return Math.sign(pos - (low + high) / 2) * amount * 16
}

export function useBoardDrag(tab: number) {
  const [preview, setPreview] = useState<Preview>()
  const cancel = useRef<(() => void) | undefined>(undefined)
  useEffect(() => () => cancel.current?.(), [tab])

  function begin(
    e: ReactPointerEvent<HTMLDivElement>,
    original: Board,
    save: (b: Board) => void,
    scale: number,
  ) {
    if (tab !== 0 || e.button !== 0 || !e.isPrimary || cancel.current) return
    const board = e.currentTarget
    const target = e.target as HTMLElement
    if (target.closest('label,input,button:not(.paper-title),a')) return
    const column = target.closest<HTMLElement>('.col-head')?.closest<HTMLElement>('.column')
    const note = target.closest<HTMLElement>('.paper')
    const source = column ?? note
    if (!source || (e.pointerType === 'touch' && note && !target.closest('.paper-head'))) return
    const id = e.pointerId
    const origin = { x: e.clientX, y: e.clientY }
    const start = source.getBoundingClientRect()
    let mouse: Point = origin
    let ghost: HTMLElement | undefined
    let draft = original
    let frame = 0
    let previousTime = 0
    const listeners = new AbortController()
    const options = { signal: listeners.signal }
    const snapshot = () =>
      setPreview({ board: draft, column: column?.dataset.column, note: note?.dataset.note })

    function inside() {
      const r = board.getBoundingClientRect()
      return (
        mouse.x >= r.left - 10 &&
        mouse.x <= r.right + 10 &&
        mouse.y >= r.top - 10 &&
        mouse.y <= Math.max(r.bottom + 24, window.innerHeight - 10)
      )
    }

    function locate() {
      if (!ghost) return
      ghost.style.transform =
        'translate3d(' +
        (start.left + mouse.x - origin.x) +
        'px,' +
        (start.top + mouse.y - origin.y) +
        'px,0) scale(' +
        scale +
        ')'
      ghost.classList.toggle('outside', !inside())
      if (!inside()) return
      const columns = Array.from(board.querySelectorAll<HTMLElement>('.column'))
      const centers = columns.map((c) => {
        const r = c.getBoundingClientRect()
        return r.x + r.width / 2
      })
      const index = centers.reduce(
        (best, x, i) => (Math.abs(x - mouse.x) < Math.abs(centers[best] - mouse.x) ? i : best),
        0,
      )
      if (column) {
        const list = draft.columns.slice()
        const from = list.findIndex((c) => c.id === column.dataset.column)
        if (from < 0 || from === index) return
        list.splice(index, 0, ...list.splice(from, 1))
        draft = { ...original, columns: list }
      } else if (note) {
        const dest = columns[index]
        const items = Array.from(dest.querySelectorAll<HTMLElement>('.paper'))
        const moving = note.dataset.note!
        const current = items.findIndex((n) => n.dataset.note === moving)
        const others = items.filter((n) => n.dataset.note !== moving)
        const before = others.find((n) => {
          const r = n.getBoundingClientRect()
          return mouse.y < r.y + r.height / 2
        })
        if (current >= 0 && (before ? others.indexOf(before) : others.length) === current) return
        draft = moveItem(original, moving, dest.dataset.column!, before?.dataset.note)
      }
      snapshot()
    }

    function scroll(time: number) {
      const dt = previousTime ? Math.min(2, (time - previousTime) / 16.67) : 1
      previousTime = time
      if (inside()) {
        const r = board.getBoundingClientRect()
        const dx = edgeSpeed(mouse.x, r.left, r.right)
        const dy = edgeSpeed(mouse.y, 0, window.innerHeight)
        const left = board.scrollLeft,
          top = window.scrollY
        if (dx) board.scrollLeft += (dx * dt) / scale
        if (dy) window.scrollBy(0, dy * dt)
        if (left !== board.scrollLeft || top !== window.scrollY) locate()
      }
      frame = requestAnimationFrame(scroll)
    }

    function finish(drop = false) {
      listeners.abort()
      cancel.current = undefined
      if (!ghost) return
      cancelAnimationFrame(frame)
      ghost.remove()
      document.body.classList.remove('dragging')
      if (board.hasPointerCapture(id)) board.releasePointerCapture(id)
      setPreview(undefined)
      if (!drop || !inside() || draft === original) return
      const moved = column
        ? draft.columns.some((c, i) => original.columns[i] !== c)
        : draft.notes.some(
            (n, i) => original.notes[i].id !== n.id || original.notes[i].column !== n.column,
          )
      if (moved) save(draft)
    }
    const abort = () => finish()
    cancel.current = abort
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId !== id) return
        mouse = { x: event.clientX, y: event.clientY }
        if (!ghost) {
          if (Math.hypot(mouse.x - origin.x, mouse.y - origin.y) < 6) return
          board.setPointerCapture(id)
          ghost = floatingCopy(source, scale)
          document.body.classList.add('dragging')
          snapshot()
          frame = requestAnimationFrame(scroll)
        }
        event.preventDefault()
        locate()
      },
      options,
    )
    window.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId !== id) return
        mouse = { x: event.clientX, y: event.clientY }
        locate()
        finish(true)
      },
      options,
    )
    window.addEventListener('pointercancel', abort, options)
    window.addEventListener('blur', abort, options)
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') abort()
      },
      options,
    )
  }
  return { preview, begin }
}
