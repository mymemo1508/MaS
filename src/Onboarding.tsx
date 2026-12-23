import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Check, CirclePlay, FolderPlus, Image, Plus, Upload, X } from 'lucide-react'
import { iso, ratio } from '../shared.mjs'
import { emptyBoard, newColumn, newNote, type Board, type Note } from './model'
import { Art } from './Art'
import { Card } from './Card'
import { Editor, NameForm } from './Editor'
import { Meter, ViewTabs } from './ui'
import { Year } from './Year'
import './onboarding.css'

function Brand() {
  return (
    <div className="brand inline">
      <img src="./mars.svg" alt="" />
      <span>MaS</span>
    </div>
  )
}

type StartProps = {
  account: ReactNode
  synced: boolean
  local: boolean
  finished: boolean
  existing: boolean
  begin: () => void
  create: () => void
  restore: () => void
  wallpaper: () => void
  back: () => void
}
export function Welcome({
  local,
  finished,
  existing,
  begin,
  create,
  restore,
  wallpaper,
  back,
  account,
  synced,
}: StartProps) {
  return (
    <main className="welcome">
      <section className="welcome-panel">
        <Brand />
        <img className="welcome-orbit" src="./orbit.svg" alt="" />
        <h1>{finished ? '이제 실제로 사용해 볼까요?' : '나만의 공간을 만들어 보세요'}</h1>
        <p>
          {finished
            ? '연습용 보드와 노트를 모두 지웠어요.'
            : '포스트잇에 할 일을 적고 연간 일정표에서 한눈에 확인하세요.'}
        </p>
        {!finished && <p>튜토리얼에서는 직접 보드와 노트를 만들어 볼 수 있어요.</p>}
        <div className="welcome-actions">
          {!finished && (
            <button className="btn primary" onClick={begin}>
              <CirclePlay />
              튜토리얼 시작
            </button>
          )}
          {existing && (
            <button className="btn primary" onClick={back}>
              내 보드로 돌아가기
              <ArrowRight />
            </button>
          )}
          <button className={'btn' + (finished && !existing ? ' primary' : '')} onClick={create}>
            <FolderPlus />
            {existing ? '새 보드 만들기' : '첫 보드 만들기'}
          </button>
        </div>
        {!existing && (
          <button className="welcome-import" onClick={restore}>
            <Upload size={15} />
            백업 가져오기
          </button>
        )}
        <button className="welcome-import" onClick={wallpaper}>
          <Image size={15} />
          배경화면 변경
        </button>
        <div className="welcome-storage">
          {synced
            ? '같은 Google 계정으로 로그인한 기기에서 내 보드를 볼 수 있어요.'
            : local
              ? '이 PC에 저장됩니다.'
              : '이 브라우저에만 저장됩니다. 시크릿 창을 모두 닫으면 기록이 사라져요.'}
          {!synced && account && (
            <span className="guest-sync">로그인하면 PC와 모바일에서 함께 쓸 수 있어요.</span>
          )}
          {account}
        </div>
      </section>
    </main>
  )
}

// Neither step is persisted until the first category has been named.
export function CreateBoard({
  save,
  close,
  practice = false,
}: {
  save: (board: Board) => void
  close: () => void
  practice?: boolean
}) {
  const [title, setTitle] = useState('')
  const [category] = useState(() => newColumn())
  if (!title)
    return (
      <NameForm
        key="board"
        title="새 보드"
        value=""
        placeholder="예) 취업 준비"
        submit="다음"
        tip={
          practice
            ? {
                step: 1,
                text: '보드는 하나의 목표를 담는 공간이에요. 연습할 보드 이름을 입력하세요. 연습 내용은 종료하면 사라져요.',
                example: '취업 준비',
              }
            : undefined
        }
        save={setTitle}
        close={close}
      />
    )
  return (
    <NameForm
      key="category"
      title="첫 카테고리 만들기"
      value={category}
      placeholder="예) 자격증"
      tip={
        practice
          ? {
              step: 2,
              text: '카테고리로 할 일을 나눠 보세요. 이름을 적고 원하는 아이콘과 색상을 선택한 뒤 저장하세요.',
              example: '자격증',
            }
          : undefined
      }
      save={(_, column) => save(emptyBoard(title, column!))}
      close={close}
    />
  )
}

const lessons = {
  note: {
    step: 3,
    title: '노트 한 장 붙이기',
    text: '새 노트를 눌러 첫 번째 할 일을 적어 보세요.',
    tab: 0,
    target: -1,
  },
  calendar: {
    step: 4,
    title: '일정표에서 찾기',
    text: '상단의 연간 일정을 눌러 방금 만든 노트를 찾아보세요.',
    tab: 0,
    target: 1,
  },
  return: {
    step: 5,
    title: '보드로 돌아가기',
    text: '날짜에 맞춰 노트가 표시됐어요. 상단의 보드를 눌러 돌아가세요.',
    tab: 1,
    target: 0,
  },
  check: {
    step: 6,
    title: '할 일 완료하기',
    text: '노트 오른쪽 아래 동그라미를 눌러 완료해 보세요.',
    tab: 0,
    target: -1,
  },
  archive: {
    step: 7,
    title: '완료한 노트 확인하기',
    text: '전체 진도가 100%가 됐어요. 상단의 완료함을 눌러 보세요.',
    tab: 0,
    target: 2,
  },
  finish: {
    step: 7,
    title: '완료함에 잘 도착했어요',
    text: '실제 보드에서는 ↶ 버튼으로 노트를 복원할 수 있어요.',
    tab: 2,
    target: -1,
  },
}
type Lesson = keyof typeof lessons
type TutorialProps = { exit: () => void; finish: () => void }

// Only this component owns the practice data. Unmounting it discards the entire session.
export function Tutorial({ exit, finish }: TutorialProps) {
  const [board, setBoard] = useState<Board>()
  const [draft, setDraft] = useState<Note>()
  const [stage, setStage] = useState<Lesson>('note')
  const lesson = lessons[stage]
  const { step, tab, target } = lesson
  const ready = !!board
  useEffect(() => {
    if (!ready) return
    window.scrollTo(0, 0)
    if (stage === 'return') {
      const event = document.querySelector<HTMLElement>('.practice .event')
      const scroller = event?.closest('.calendar-scroll')
      if (event && scroller) {
        scroller.scrollTop =
          event.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top +
          scroller.scrollTop -
          scroller.clientHeight / 2
      }
    }
    if (stage === 'check')
      document.querySelector('.practice .complete')?.scrollIntoView({ block: 'nearest' })
  }, [stage, ready])
  if (!board)
    return (
      <div className="practice-start">
        <img src="./orbit.svg" alt="" />
        <CreateBoard practice close={exit} save={setBoard} />
      </div>
    )
  const [category] = board.columns
  const [note] = board.notes
  const progress = note ? Math.round(ratio(note) * 100) : 0
  const put = (next: Note) => setBoard({ ...board, notes: [next] })
  const create = () => setDraft({ ...newNote(category.id), start: iso(), notify: false })
  return (
    <div className="practice" data-lesson={stage}>
      <header className="top">
        <div className="wrap top-inner">
          <Brand />
          <ViewTabs
            tab={tab}
            target={target}
            change={() =>
              setStage(stage === 'calendar' ? 'return' : stage === 'return' ? 'check' : 'finish')
            }
          />
          <button className="exit-practice" onClick={exit}>
            <X size={17} />
            연습 종료
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="lesson" aria-live="polite">
          <div className="lesson-count">
            튜토리얼 {step} / 7
            <Meter value={Math.round((step / 7) * 100)} />
          </div>
          <div>
            <h2>{lesson.title}</h2>
            <p>{lesson.text}</p>
          </div>
          {stage === 'finish' && (
            <button className="btn primary" onClick={finish}>
              <Check />
              연습 데이터 지우고 마치기
            </button>
          )}
        </section>
        <div className="hero">
          <div className="board-info">
            <div className="board-title">
              <h1>{board.title}</h1>
            </div>
            <div className="summary">
              전체 진도 <Meter value={progress} />
              <strong>{progress}%</strong>
            </div>
          </div>
          <img className="orbit" src="./orbit.svg" alt="" />
          {stage === 'note' && (
            <div className="tools">
              <button className="btn primary guide-focus" onClick={create}>
                <Plus size={19} />새 노트
              </button>
            </div>
          )}
        </div>
        {stage === 'return' ? (
          <Year board={board} notes={board.notes} initialDate={note.start || note.due} />
        ) : (
          <div className="board">
            <section className={'column ' + category.color}>
              <div className="col-head">
                <Art name={category.icon} />
                <h2>{category.title}</h2>
                <span className="count">{stage === 'archive' ? 0 : board.notes.length}</span>
              </div>
              <div className="stack">
                {note && stage !== 'archive' && (
                  <Card
                    n={note}
                    lifted={false}
                    actions={{
                      practice: true,
                      day: iso(),
                      change: put,
                      finish:
                        stage === 'check'
                          ? () => {
                              put({ ...note, done: true })
                              setStage('archive')
                            }
                          : undefined,
                    }}
                  />
                )}
                {!note && (
                  <button className="add-note" onClick={create}>
                    <Plus size={17} />
                    노트 추가
                  </button>
                )}
                {stage === 'archive' && <p className="empty">완료함으로 이동했어요.</p>}
              </div>
            </section>
          </div>
        )}
      </main>
      {draft && (
        <Editor
          practice
          note={draft}
          board={board}
          close={() => setDraft(undefined)}
          save={(n) => {
            put(n)
            setDraft(undefined)
            setStage('calendar')
          }}
        />
      )}
    </div>
  )
}
