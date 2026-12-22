import { useState } from 'react'
import { Bell, Check, Plus, X, Trash2 } from 'lucide-react'
import { icons, colors, kinds, stickers } from '../shared.mjs'
import { Art } from './Art'
import { Modal } from './ui'
import type { Board, Column, Note } from './model'

import { DateField } from './DateField'

type Tip = {
  step: number
  text: string
  example: string
}
function PracticeTip({ tip, fill }: { tip: Tip; fill: (text: string) => void }) {
  return (
    <div className="practice-tip">
      <strong>튜토리얼 {tip.step} / 7</strong>
      <p>{tip.text}</p>
      <button type="button" onClick={() => fill(tip.example)}>
        <Plus size={15} /> ‘{tip.example}’ 입력
      </button>
    </div>
  )
}

export function Editor({
  note,
  board,
  save,
  close,
  remove,
  practice = false,
}: {
  note: Note
  board: Board
  save: (n: Note) => void
  close: () => void
  remove?: () => void
  practice?: boolean
}) {
  const [n, set] = useState(note)
  const [mode, select] = useState(n.total ? '수량' : n.steps.length ? '체크리스트' : '없음')
  const exists = board.notes.some((t) => t.id === n.id)
  const patch = (p: Partial<Note>) => set({ ...n, ...p })
  const changeStep = (index: number, fields: Partial<Note['steps'][number]>) =>
    patch({ steps: n.steps.map((s, i) => (i === index ? { ...s, ...fields } : s)) })
  const addStep = () => patch({ steps: [...n.steps, { text: '', checked: false }] })
  const labels = ['없음', '연필', '책', '노트북', '과녁', '화성', '커피']
  const invalid = !!n.start && !!n.due && n.start > n.due
  const missingDate = practice && !n.start && !n.due
  return (
    <Modal wide title={exists ? '노트 편집' : '새 노트'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!n.title.trim() || invalid || missingDate) return
          const steps =
            mode === '체크리스트'
              ? n.steps.map((s) => ({ ...s, text: s.text.trim() })).filter((s) => s.text)
              : []
          save({
            ...n,
            title: n.title.trim(),
            body: n.body.trim(),
            steps,
            total: mode === '수량' ? n.total : 0,
            current: mode === '수량' ? n.current : 0,

            sample: false,
          })
        }}
      >
        {practice && (
          <PracticeTip
            tip={{
              step: 3,
              text: '제목을 적고 저장하세요. 시작일은 오늘로 채워져 있어요. 날짜가 있는 노트는 연간 일정에도 보여요.',
              example: '필기시험 접수',
            }}
            fill={(title) => patch({ title })}
          />
        )}
        {n.sample && (
          <small className="notice">예시 노트입니다. 저장하면 내 노트로 전환됩니다.</small>
        )}
        <label>
          제목
          <input
            data-focus
            required
            maxLength={100}
            placeholder="해야 할 일을 적어 보세요"
            value={n.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
        <div className="fields">
          <label>
            카테고리
            <select value={n.column} onChange={(e) => patch({ column: e.target.value })}>
              {board.columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            유형
            <select value={n.kind} onChange={(e) => patch({ kind: e.target.value })}>
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          메모
          <textarea
            maxLength={4000}
            rows={2}
            placeholder="준비물, 접수처, 공부할 내용 등"
            value={n.body}
            onChange={(e) => patch({ body: e.target.value })}
          />
        </label>
        <div className="fields">
          <DateField label="시작일" value={n.start} change={(start) => patch({ start })} />
          <DateField label="마감일" value={n.due} change={(due) => patch({ due })} />
        </div>
        {invalid && <small className="danger-text">마감일이 시작일보다 앞섭니다.</small>}
        {missingDate && (
          <small className="danger-text">연습을 위해 시작일이나 마감일을 입력하세요.</small>
        )}
        <div className="line">
          <b>진도 관리</b>
          <div className="segment">
            {['없음', '체크리스트', '수량'].map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={t === mode}
                onClick={() => {
                  select(t)
                  if (t === '체크리스트' && !n.steps.length) addStep()
                  if (t === '수량' && !n.total) patch({ total: 10 })
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        {mode === '수량' && (
          <div className="fields">
            <label>
              완료 수량
              <input
                type="number"
                min={0}
                max={n.total}
                value={n.current || ''}
                placeholder="0"
                onChange={(e) => patch({ current: +e.target.value })}
              />
            </label>
            <label>
              목표 수량
              <input
                type="number"
                min={1}
                max={99999}
                required
                value={n.total || ''}
                onChange={(e) => patch({ total: +e.target.value })}
              />
            </label>
            <label>
              단위
              <input
                maxLength={12}
                value={n.unit}
                onChange={(e) => patch({ unit: e.target.value })}
              />
            </label>
          </div>
        )}
        {mode === '체크리스트' && (
          <div className="editor-steps">
            {n.steps.map((s, i) => (
              <div className="line" key={i}>
                <input
                  type="checkbox"
                  aria-label="항목 완료"
                  checked={s.checked}
                  onChange={() => changeStep(i, { checked: !s.checked })}
                />
                <input
                  placeholder="체크할 일"
                  maxLength={100}
                  value={s.text}
                  onChange={(e) => changeStep(i, { text: e.target.value })}
                />
                <button
                  type="button"
                  aria-label="항목 제거"
                  className="icon"
                  onClick={() => patch({ steps: n.steps.filter((_, j) => i !== j) })}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            <button className="add-item" type="button" onClick={addStep}>
              <Plus size={16} /> 항목 추가
            </button>
          </div>
        )}
        <div className="line">
          <b>스티커</b>
          <div className="swatches">
            {stickers.map((s, i) => (
              <button
                key={s}
                type="button"
                title={labels[i]}
                aria-label={labels[i]}
                aria-pressed={s === n.sticker}
                onClick={() => patch({ sticker: s })}
              >
                {s ? <Art name={s} size={24} /> : <X size={17} />}
              </button>
            ))}
          </div>
        </div>
        {!practice && (
          <label className="line">
            <span className="inline">
              <Bell size={16} /> 마감 · 진도 알림
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={n.notify}
              onChange={() => patch({ notify: !n.notify })}
            />
          </label>
        )}
        <footer>
          {exists && remove && (
            <button
              type="button"
              className="icon danger-text"
              aria-label="노트 삭제"
              onClick={remove}
            >
              <Trash2 size={19} />
            </button>
          )}
          <button type="button" className="btn" onClick={close}>
            취소
          </button>
          <button className="btn primary" disabled={!n.title.trim() || invalid || missingDate}>
            저장
          </button>
        </footer>
      </form>
    </Modal>
  )
}

export function NameForm({
  title,
  value,
  close,
  save,
  tip,
  submit = '저장',
  placeholder,
}: {
  title: string
  value: string | Column
  close: () => void
  save: (name: string, column?: Column) => void
  tip?: Tip
  submit?: string
  placeholder?: string
}) {
  const [name, setName] = useState(typeof value === 'string' ? value : value.title)
  const [col, set] = useState(typeof value === 'string' ? undefined : value)
  return (
    <Modal title={title} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) save(name.trim(), col && { ...col, title: name.trim() })
        }}
      >
        {tip && <PracticeTip tip={tip} fill={setName} />}
        <label>
          이름
          <input
            data-focus
            value={name}
            placeholder={placeholder}
            required
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {col && (
          <>
            <div className="line">
              <b>아이콘</b>
              <div className="swatches">
                {icons.map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    aria-label={['메달', '학사모', '책', '코드', '하트', '별'][i]}
                    aria-pressed={v === col.icon}
                    onClick={() => set({ ...col, icon: v })}
                  >
                    <span className={col.color}>
                      <Art name={v} size={29} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="line">
              <b>색상</b>
              <div className="swatches">
                {colors.map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    aria-label={['노랑', '민트', '하늘', '보라', '분홍', '주황'][i]}
                    className={v}
                    style={{ background: 'var(--paper)' }}
                    onClick={() => set({ ...col, color: v })}
                  >
                    {col.color === v && <Check size={17} />}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        <footer>
          <button type="button" className="btn" onClick={close}>
            취소
          </button>
          <button className="btn primary" disabled={!name.trim()}>
            {submit}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
