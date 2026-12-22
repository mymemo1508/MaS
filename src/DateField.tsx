import { useId, useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { isCalendarDate } from '../shared.mjs'

const empty = '----년 --월 --일'
const slots = [0, 1, 2, 3, 6, 7, 10, 11]
const digitsOnly = (s: string) => s.normalize('NFKC').replace(/\D/g, '')
function formatted(date: string) {
  return date ? date.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$1년 $2월 $3일') : empty
}
function pastedDigits(text: string) {
  const parts = text.trim().match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/)
  return parts ? parts[1] + parts[2].padStart(2, '0') + parts[3].padStart(2, '0') : digitsOnly(text)
}

type Props = { label: string; value: string; change: (value: string) => void }
export function DateField({ label, value, change }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const calendar = useRef<HTMLInputElement>(null)
  const [entry, setEntry] = useState<{ mask: string; cursor?: number }>({ mask: formatted(value) })
  const [showError, report] = useState(false)
  const { mask, cursor } = entry
  const error =
    mask === empty || value
      ? ''
      : mask.includes('-')
        ? '날짜를 끝까지 입력해 주세요.'
        : '1900~2199년 사이의 올바른 날짜를 입력해 주세요.'

  useLayoutEffect(() => {
    const field = input.current!
    field.setCustomValidity(error)
    if (cursor !== undefined && field === document.activeElement)
      field.setSelectionRange(cursor, cursor)
  }, [entry, error])

  // Only digit slots are editable. Deleting a digit leaves the other fields in place.
  function edit(from: number, to: number, digits: string, backspace = false) {
    if (digits.length >= 8) {
      from = 0
      to = empty.length
    }
    let index = slots.filter((pos) => pos < from).length
    if (from === to && backspace) index--
    if (index < 0 || index >= slots.length) return
    const chars = Array.from(mask)
    for (const pos of slots) if (pos >= from && pos < to) chars[pos] = '-'
    if (digits) {
      for (const digit of digits) {
        if (index >= slots.length) break
        chars[slots[index++]] = digit
      }
    } else if (from === to) chars[slots[index]] = '-'
    const next = chars.join('')
    const iso = next.slice(0, 4) + '-' + next.slice(6, 8) + '-' + next.slice(10, 12)
    setEntry({ mask: next, cursor: slots[index] ?? empty.length })
    report(false)
    change(isCalendarDate(iso) ? iso : '')
  }

  return (
    <div className="date-control">
      <label htmlFor={id}>{label}</label>
      <div className="date-field">
        <input
          ref={input}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={mask === empty ? '' : mask}
          placeholder={empty}
          aria-invalid={showError && !!error}
          aria-describedby={showError && error ? id + '-error' : undefined}
          onBlur={() => report(true)}
          onInvalid={() => report(true)}
          onClick={(e) => {
            const field = e.currentTarget
            const hole = mask.indexOf('-')
            if (
              hole >= 0 &&
              field.selectionStart === field.selectionEnd &&
              (field.selectionStart ?? 0) > hole
            )
              field.setSelectionRange(hole, hole)
          }}
          onKeyDown={(e) => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return
            if (!/^\d$/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete') return
            e.preventDefault()
            const field = e.currentTarget
            edit(
              field.selectionStart ?? 0,
              field.selectionEnd ?? 0,
              digitsOnly(e.key),
              e.key === 'Backspace',
            )
          }}
          onPaste={(e) => {
            e.preventDefault()
            const digits = pastedDigits(e.clipboardData.getData('text'))
            if (digits)
              edit(e.currentTarget.selectionStart ?? 0, e.currentTarget.selectionEnd ?? 0, digits)
          }}
          onChange={(e) => {
            // Virtual keyboards and autofill can deliver an input event without keydown.
            const raw = e.currentTarget.value
            const event = e.nativeEvent as InputEvent
            const position = e.currentTarget.selectionStart ?? raw.length
            if (!raw) {
              edit(0, empty.length, '')
              return
            }
            if (event.inputType?.startsWith('delete')) {
              const removed = mask.length - raw.length
              if (removed === 1 && event.inputType === 'deleteContentBackward')
                edit(position + 1, position + 1, '', true)
              else edit(position, position + Math.max(1, removed), '')
              return
            }
            const inserted = event.data ?? raw
            const digits = pastedDigits(inserted)
            if (!digits) return
            const start = Math.max(0, position - inserted.length)
            edit(start, start + Math.max(0, mask.length + inserted.length - raw.length), digits)
          }}
        />
        <input
          type="date"
          ref={calendar}
          min="1900-01-01"
          max="2199-12-31"
          aria-hidden="true"
          tabIndex={-1}
          value={value}
          onChange={(e) => {
            setEntry({ mask: formatted(e.target.value) })
            change(e.target.value)
            report(false)
          }}
        />
        <button
          type="button"
          className="icon"
          aria-label={label + ' 달력 열기'}
          onClick={() => {
            const picker = calendar.current!
            if (picker.showPicker) picker.showPicker()
            else picker.click()
          }}
        >
          <CalendarDays size={16} />
        </button>
      </div>
      {showError && error && (
        <small id={id + '-error'} className="danger-text">
          {error}
        </small>
      )}
    </div>
  )
}
