import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ReactElement,
  type CSSProperties,
} from 'react'
import { createPortal } from 'react-dom'
import { X, Columns3, CalendarDays, CircleCheckBig } from 'lucide-react'
const tabs = ['보드', '연간 일정', '완료함']
export function ViewTabs({
  tab,
  change,
  target,
}: {
  tab: number
  change: (index: number) => void
  target?: number
}) {
  return (
    <nav data-tab={tab}>
      {[Columns3, CalendarDays, CircleCheckBig].map((Icon, i) => (
        <button
          key={i}
          onClick={() => change(i)}
          disabled={target !== undefined && i !== target}
          className={i === target ? 'guide-focus' : undefined}
          aria-current={i === tab ? 'page' : undefined}
        >
          <Icon size={18} strokeWidth={i === tab ? 2.4 : 2} />
          {tabs[i]}
        </button>
      ))}
    </nav>
  )
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => {
      el.close()
      document.body.style.overflow = old
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <header>
          <h2>{title}</h2>
          <button className="icon" aria-label="닫기" onClick={close}>
            <X size={21} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Menu({
  label,
  trigger,
  children,
  className = 'icon',
}: {
  label: string
  trigger: ReactNode
  children: ReactElement | ReactNode
  className?: string
}) {
  const [pos, setPos] = useState<CSSProperties>()
  const anchor = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!pos) return
    function hide() {
      setPos(undefined)
    }
    function outside(e: Event) {
      if (!anchor.current?.contains(e.target as Node) && !popup.current?.contains(e.target as Node))
        hide()
    }
    function esc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        hide()
        anchor.current?.focus()
      }
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('resize', hide)
    window.addEventListener('scroll', outside, true)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', hide)
      window.removeEventListener('scroll', outside, true)
      window.removeEventListener('keydown', esc)
    }
  }, [pos])
  return (
    <>
      <button
        ref={anchor}
        aria-label={label}
        aria-expanded={!!pos}
        title={label}
        className={className}
        onClick={(e) => {
          e.stopPropagation()
          const r = e.currentTarget.getBoundingClientRect()
          const flip = r.bottom > innerHeight - 285 && r.top > innerHeight / 2
          setPos(
            pos
              ? undefined
              : {
                  left: Math.max(10, Math.min(innerWidth - 236, r.left)),
                  ...(flip ? { bottom: innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
                  maxHeight: flip ? r.top - 16 : innerHeight - r.bottom - 16,
                },
          )
        }}
      >
        {trigger}
      </button>
      {pos &&
        createPortal(
          <div
            ref={popup}
            className="popup"
            style={pos}
            onClick={(e) => {
              e.stopPropagation()
              if ((e.target as HTMLElement).closest('button')) setPos(undefined)
            }}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  )
}
export function Confirm({
  title,
  description,
  close,
  confirm,
  label = '삭제',
}: {
  title: string
  description: string
  close: () => void
  confirm: () => void
  label?: string
}) {
  return (
    <Modal title={title} close={close}>
      <p>{description}</p>
      <footer>
        <button className="btn" onClick={close}>
          취소
        </button>
        <button
          className="btn danger"
          onClick={() => {
            confirm()
            close()
          }}
        >
          {label}
        </button>
      </footer>
    </Modal>
  )
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="meter" role="progressbar" aria-label="진도" aria-valuenow={value}>
      <i style={{ width: value + '%' }} />
    </span>
  )
}
export function Download({
  data,
  children,
  className,
}: {
  data: unknown
  children: ReactNode
  className?: string
}) {
  return (
    <button
      className={className}
      onClick={() => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        )
        a.download = 'MaS-backup.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      }}
    >
      {children}
    </button>
  )
}
