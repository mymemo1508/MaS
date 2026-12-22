import assert from 'node:assert/strict'
import { test } from 'node:test'
import { brief, ratio, distance, shift, validBoards } from '../shared.mjs'

const base = {
  id: '1',
  column: 'a',
  title: '시험 접수',
  kind: '접수',
  body: '비공개 본문',
  sticker: '',
  start: '2026-12-31',
  due: '2027-01-05',
  steps: [],
  total: 0,
  current: 0,
  unit: '강',
  done: false,
  sample: false,
  notify: true,
  updated: '2026-12-28',
}
const make = (...notes) => [
  {
    id: 'b',
    title: '취업',
    columns: [{ id: 'a', color: 'mint', icon: 'cap', title: '자격증' }],
    notes: notes.map((n, i) => ({ ...base, ...n, id: String(i) })),
  },
]
test('leap day, year crossings and date ranges', () => {
  assert.equal(distance('2026-12-31', '2027-01-01'), 1)
  assert.equal(shift('2024-02-28', 1), '2024-02-29')
  assert.equal(shift('2024-03-01', -1), '2024-02-29')
  assert.equal(validBoards(make({})), true)
  const startOnly = make({ due: '' })
  assert.equal(validBoards(startOnly), true)
  assert.deepEqual(brief(startOnly, base.start)[0].reasons, ['오늘 시작'])
  for (const bad of [
    { due: '2027-02-29' },
    { start: '2027-03-31' },
    { column: 'x' },
    { current: 4, total: 3 },
    { steps: [null] },
  ])
    assert.equal(validBoards(make(bad)), false)
})
test('only active, opted-in personal notes are included, without body or checklist data', () => {
  const output = brief(
    make(
      {},
      { done: true },
      { notify: false },
      { sample: true },
      { steps: [{ text: '비공개 체크', checked: false }] },
    ),
    '2026-12-30',
  )
  assert.equal(output.length, 2)
  assert.equal(output[0].daysLeft, 6)
  assert.deepEqual(output[1].reasons, ['마감 임박', '시작 예정'])
  assert.doesNotMatch(JSON.stringify(output), /비공개/)
})
test('open registrations, overdue deadlines, stale courses and undated notes', () => {
  const study = { kind: '학습', updated: '2026-12-25', total: 20, current: 5, start: '', due: '' }
  const output = brief(
    make(
      study,
      { start: '', due: '2026-12-31' },
      {},
      { ...study, current: 20 },
      { start: '', due: '', kind: '할 일' },
    ),
    '2027-01-01',
    1,
  )
  assert.deepEqual(
    output.map((t) => t.reasons[0]),
    ['기한 지남', '접수 중', '7일 이상 미갱신'],
  )
  assert.equal(output[2].progress, 25)
  assert.equal(ratio({ ...base, done: true }), 1)
  assert.equal(ratio({ ...base, steps: [{ checked: true }, { checked: false }] }), 0.5)
})
