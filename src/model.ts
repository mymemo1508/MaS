import { iso, shift, ratio, distance } from '../shared.mjs'
export type Step = { text: string; checked: boolean }
export type Note = {
  id: string
  title: string
  column: string
  body: string
  kind: string
  sticker: string
  start: string
  due: string
  steps: Step[]
  total: number
  current: number
  unit: string
  done: boolean
  sample: boolean
  notify: boolean
  updated: string
}
export type Column = { id: string; title: string; color: string; icon: string }
export type Board = { id: string; title: string; columns: Column[]; notes: Note[] }
export const uid = () => crypto.randomUUID()
export const newNote = (column: string): Note => ({
  id: uid(),
  column,
  title: '',
  body: '',
  kind: '할 일',
  sticker: '',
  start: '',
  due: '',
  steps: [],
  total: 0,
  current: 0,
  unit: '강',
  done: false,
  sample: false,
  notify: true,
  updated: iso(),
})
export const newColumn = (i = 0): Column => ({
  id: uid(),
  title: '',
  color: ['lemon', 'mint', 'sky', 'lilac', 'rose', 'peach'][i % 6],
  icon: ['award', 'cap', 'book', 'code', 'heart', 'star'][i % 6],
})
export const emptyBoard = (title: string): Board => ({
  id: uid(),
  title,
  columns: [{ ...newColumn(), title: '할 일' }],
  notes: [],
})
export const percent = (n: Note) => Math.round(ratio(n) * 100)
export function range(n: Note) {
  const short = (s: string) => s.slice(5).replace('-', '.')
  if (!n.due) return n.start ? short(n.start) + ' 시작' : ''
  return n.start && n.start !== n.due
    ? short(n.start) + ' – ' + short(n.due)
    : short(n.due) + ' (' + '일월화수목금토'[new Date(n.due).getUTCDay()] + ')'
}
export const badge = (due: string, day = iso()) => {
  const d = distance(day, due)
  return d === 0 ? 'D-Day' : d < 0 ? 'D+' + -d : 'D-' + d
}
export function initial(): Board {
  const columns = ['자격증', '학점은행제', 'NCS · 전공필기', '코딩테스트'].map((title, i) => ({
    ...newColumn(i),
    title,
  }))
  const at = (d: number) => shift(iso(), d)
  const steps = (texts: string[], count: number) =>
    texts.map((text, i) => ({ text, checked: i < count }))
  const note = (i: number, title: string, extra: Partial<Note>): Note => ({
    ...newNote(columns[i].id),
    title,
    sample: true,
    notify: false,
    ...extra,
  })
  return {
    id: uid(),
    title: '취업 준비',
    columns,
    notes: [
      note(0, '정보처리기사 필기 접수', {
        kind: '접수',
        start: at(0),
        due: at(3),
        body: '큐넷에서 원서 접수하기\n증명사진 미리 준비해 두기!',
        sticker: 'pencil',
      }),
      note(0, '한국사능력검정시험 1급', {
        kind: '학습',
        steps: steps(['개념 강의 완강하기', '기출문제 5회분 풀기', '오답 노트 정리하기'], 1),
        due: at(14),
      }),
      note(0, 'SQLD 시험 일정 확인', {
        kind: '시험',
        body: '데이터자격검정 사이트 확인',
        due: at(29),
      }),
      note(1, '학위 취득 요건 확인', {
        steps: steps(['전공 60학점 확인', '교양 30학점 확인', '일반선택 학점 계산'], 2),
        due: at(5),
      }),
      note(1, '학점인정 신청', {
        kind: '접수',
        body: '국가평생교육진흥원에서\n이수 과목 등록하기',
        start: at(7),
        due: at(21),
      }),
      note(1, '경영학개론 수강', { kind: '학습', current: 6, total: 15, unit: '강', due: at(32) }),
      note(2, 'NCS 기본서 1회독', {
        kind: '학습',
        body: '하루에 한 단원씩 꾸준히!',
        current: 12,
        total: 20,
        unit: '단원',
        due: at(8),
      }),
      note(2, '전공 필기 핵심 정리', {
        kind: '학습',
        body: '운영체제 & 데이터베이스\n빈출 개념 위주로 정리',
        sticker: 'books',
        due: at(12),
      }),
      note(2, '실전 모의고사 풀기', {
        kind: '학습',
        steps: steps(['60분 시간 재고 풀기', '취약 영역 분석하기'], 0),
        due: at(18),
      }),
      note(3, '매일 알고리즘 2문제', {
        kind: '학습',
        steps: steps(['백준 실버 1문제', '프로그래머스 Lv.2 1문제'], 1),
        due: at(0),
      }),
      note(3, '알고리즘 유형별 공부', {
        kind: '학습',
        steps: steps(['정렬 · 이분 탐색', 'DFS / BFS', '동적 계획법 (DP)'], 1),
        due: at(16),
      }),
      note(3, '코딩테스트 응시', { kind: '시험', body: '온라인 테스트 환경 점검', due: at(24) }),
      note(0, '큐넷 회원가입', { done: true, due: at(-124) }),
      note(1, '학습자 등록', { done: true, due: at(-278) }),
      note(2, 'NCS 교재 선정', { done: true, due: at(-57) }),
      note(3, '코딩테스트 언어 선택', { done: true, due: at(-197) }),
    ],
  }
}
export function moveItem(board: Board, id: string, column: string, before?: string) {
  const mover = board.notes.find((n) => n.id === id)
  if (!mover || id === before) return board
  const notes = board.notes.filter((n) => n.id !== id)
  const pos = notes.findIndex((n) => n.id === before)
  notes.splice(pos < 0 ? notes.length : pos, 0, { ...mover, column })
  return { ...board, notes }
}
