import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Bell,
  Check,
  ChevronDown,
  Download as Down,
  Ellipsis,
  Image as ImageIcon,
  ListFilter,
  Maximize,
  Minus,
  Plus,
  Search,
  Settings2,
  Trash2,
  Upload,
  Pencil,
  X,
  CircleHelp,
  CirclePlay,
  ArrowLeft,
  ArrowRight,
  Layers,
  RotateCw,
  FilePlus2,
} from 'lucide-react'
import { iso, ratio, brief, distance, kinds, validBoards } from '../shared.mjs'
import { type Board, type Column, type Note, newNote, newColumn, uid, range } from './model'
import { CreateBoard, Tutorial, Welcome } from './Onboarding'
import { Modal, Menu, Meter, Confirm, Download, ViewTabs } from './ui'
import { Editor, NameForm } from './Editor'
import { Card, type Actions } from './Card'
import { Year } from './Year'
import { Art, Dot } from './Art'
import DotPanel from './DotPanel'
import { Alerts, useNotifications } from './Alerts'
import { useBoards } from './store'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth, login, logout } from './firebase'
import { Account, Login, Transfer } from './Account'
import { useCloudBoards } from './cloud'
import { useBoardDrag } from './useBoardDrag'
import { useWallpaper, WallpaperDialog } from './Wallpaper'
import './style.css'

type Panel =
  | 'search'
  | 'dot'
  | 'alerts'
  | 'help'
  | 'transfer'
  | 'wallpaper'
  | 'board-new'
  | 'board-edit'
  | 'note'
  | 'column'
  | 'confirm'
  | ''
const filters = ['전체', '7일 이내 마감', '기한 지남', '알림 켜짐', ...kinds]
function App() {
  const [user, identify] = useState<User | null | undefined>(auth ? undefined : null)
  useEffect(() => {
    if (auth) return onAuthStateChanged(auth, identify, () => identify(null))
  }, [])
  if (user === undefined) return <div className="loading">MaS를 여는 중…</div>
  return user ? <SignedIn key={user.uid} user={user} /> : <Guest />
}
function Guest() {
  const store = useBoards()
  return <Workspace store={store} />
}
function SignedIn({ user }: { user: User }) {
  const guest = useBoards()
  const cloud = useCloudBoards(user.uid)
  return <Workspace store={cloud} guest={guest} user={user} />
}
type GuestStore = ReturnType<typeof useBoards>
function Workspace({
  store,
  guest,
  user,
}: {
  store: GuestStore | ReturnType<typeof useCloudBoards>
  guest?: GuestStore
  user?: User
}) {
  const { boards, update, project, status, retry } = store
  const selectedKey = user ? 'mas-active-' + user.uid : 'mas-active'
  const [tour, setTour] = useState<'off' | 'practice' | 'finished'>('off')
  const [active, choose] = useState(() => localStorage.getItem(selectedKey))
  const [panel, show] = useState<Panel>('')
  const [wallpaper, saveWallpaper] = useWallpaper(user?.uid)
  const [tab, view] = useState(0)
  const drag = useBoardDrag(tab)
  useLayoutEffect(() => {
    if ('pause' in store)
      store.pause(
        !!drag.preview || ['note', 'board-new', 'board-edit', 'column', 'confirm'].includes(panel),
      )
  }, [store, panel, drag.preview])
  const [direction, setDirection] = useState<'forward' | 'back'>()
  const [term, search] = useState('')
  const [filter, apply] = useState('전체')
  const [draft, write] = useState<Note>()
  const [column, configure] = useState<Column>()
  const [question, ask] = useState<{
    title: string
    description: string
    confirm: () => void
    label?: string
  }>()
  const [message, toast] = useState('')
  const [connecting, setConnecting] = useState(false)
  const offered = useRef(false)
  useEffect(() => {
    if (!user || !guest || offered.current || status !== 'saved' || guest.status !== 'saved') return
    offered.current = true
    if (guest.boards.some((b) => !boards.some((other) => other.id === b.id))) show('transfer')
  }, [guest, user, status, boards])
  async function authenticate() {
    if (connecting) return
    setConnecting(true)
    try {
      if (user) await logout()
      else await login()
    } catch (error) {
      const code = (error as { code?: string }).code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request')
        toast(
          code === 'auth/popup-blocked'
            ? '브라우저에서 팝업을 허용한 뒤 다시 시도하세요.'
            : 'Google 계정 연결을 확인하고 다시 시도하세요.',
        )
    } finally {
      setConnecting(false)
    }
  }
  const account = user ? (
    <Account
      user={user}
      leave={authenticate}
      status={status}
      disabled={connecting || status === 'saving'}
      migrate={guest?.boards.length && status === 'saved' ? () => show('transfer') : undefined}
    />
  ) : auth ? (
    <Login start={authenticate} disabled={connecting || status !== 'saved'} />
  ) : null
  const [zoom, scale] = useState(100)
  const [day, today] = useState(iso)
  const notifications = useNotifications(boards, day, status === 'saved', user?.uid)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const t = setInterval(() => today(iso()), 30000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    const t = setTimeout(() => toast(''), 2600)
    return () => clearTimeout(t)
  }, [message])
  useEffect(() => {
    function hotkey(e: KeyboardEvent) {
      if (
        !boards.length ||
        tour !== 'off' ||
        panel ||
        (e.target as HTMLElement)?.matches('input,textarea,select')
      )
        return
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key === 'k')) {
        e.preventDefault()
        show('search')
      }
      if (e.key === 'Escape') search('')
    }
    window.addEventListener('keydown', hotkey)
    return () => window.removeEventListener('keydown', hotkey)
  }, [panel, tour, boards.length])
  if (status === 'loading' || (!boards.length && ['failed', 'quota'].includes(status)))
    return (
      <div className="loading">
        {status !== 'loading' ? (
          <>
            {user
              ? status === 'quota'
                ? '무료 사용 한도에 도달했습니다. 잠시 후 다시 시도하세요.'
                : '계정 보드를 불러오지 못했습니다. 네트워크 연결을 확인하세요.'
              : '데이터를 불러오지 못했습니다. 저장 파일과 서버를 확인해 주세요.'}
            <button className="btn" onClick={() => location.reload()}>
              다시 시도
            </button>
            {user && (
              <button className="btn" onClick={authenticate}>
                로그아웃
              </button>
            )}
          </>
        ) : (
          'MaS를 여는 중…'
        )}
      </div>
    )
  const close = () => show('')
  const confirm = (title: string, description: string, run: () => void, label?: string) => {
    ask({ title, description, confirm: run, label })
    show('confirm')
  }
  const changeTab = (index: number) => {
    if (index !== tab) setDirection(index > tab ? 'forward' : 'back')
    view(index)
    apply('전체')
    search('')
    window.scrollTo(0, 0)
  }
  const activate = (id: string) => {
    choose(id)
    localStorage.setItem(selectedKey, id)
    changeTab(0)
    close()
  }
  function beginTutorial() {
    close()
    toast('')
    window.scrollTo(0, 0)
    setTour('practice')
  }
  if (tour === 'practice')
    return <Tutorial exit={() => setTour('off')} finish={() => setTour('finished')} />
  const addBoards = (items: Board[]) => {
    update([...boards, ...items])
    setTour('off')
    activate(items[0].id)
  }
  const sharedDialogs = (
    <>
      {panel === 'transfer' && guest && user && (
        <Transfer
          source={guest.boards}
          existing={boards}
          email={user.email || user.displayName || 'Google'}
          local={!!guest.project}
          close={close}
          copy={(items) => addBoards(items)}
        />
      )}
      <input
        hidden
        ref={file}
        type="file"
        accept=".json"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            if (f.size > 4 * 1024 * 1024) throw Error()
            const data: Board[] = JSON.parse(await f.text())
            if (!validBoards(data)) throw Error()
            const imported = data.map((v) => ({ ...v, id: uid(), imported: true }))
            confirm(
              '백업을 가져올까요?',
              imported.length + '개 보드를 추가합니다. 기존 보드는 유지됩니다.',
              () => addBoards(imported),
              '가져오기',
            )
          } catch {
            toast('올바른 MaS 백업 파일을 선택해 주세요.')
          }
        }}
      />
      {panel === 'board-new' && <CreateBoard close={close} save={(next) => addBoards([next])} />}
      {panel === 'wallpaper' && wallpaper && (
        <WallpaperDialog
          current={wallpaper}
          close={close}
          apply={async (next) => {
            await saveWallpaper(next)
            close()
            toast('배경화면을 변경했습니다.')
          }}
        />
      )}
      {panel === 'confirm' && question && <Confirm {...question} close={close} />}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </>
  )
  if (!boards.length || tour === 'finished')
    return (
      <>
        <Welcome
          account={account}
          synced={!!user}
          local={!!project}
          finished={tour === 'finished'}
          existing={!!boards.length}
          create={() => show('board-new')}
          begin={beginTutorial}
          restore={() => file.current?.click()}
          wallpaper={() => show('wallpaper')}
          back={() => setTour('off')}
        />
        {sharedDialogs}
      </>
    )
  const b = drag.preview?.board ?? boards.find((x) => x.id === active) ?? boards[0]
  const { notes, columns } = b
  const total = notes.length
  const progress = total
    ? Math.round((notes.reduce((sum, n) => sum + ratio(n), 0) / total) * 100)
    : 0
  const alerts = brief([b], day)
  const save = (changes: Partial<Board>) =>
    update(boards.map((x) => (x.id === b.id ? { ...b, ...changes } : x)))
  const edit = (n: Note) => {
    write(n)
    show('note')
  }
  const create = (id = columns[0].id, date = '') =>
    edit({ ...newNote(id), start: date || iso(), due: date, kind: date ? '접수' : '할 일' })
  const change = (n: Note) => {
    const exists = notes.some((x) => x.id === n.id)
    const value = { ...n, sample: false, updated: day }
    save({ notes: exists ? notes.map((x) => (x.id === n.id ? value : x)) : [value, ...notes] })
    if (!exists) {
      changeTab(tab === 1 && (n.start || n.due) ? 1 : 0)
      toast('노트를 추가했습니다.')
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>('[data-note="' + CSS.escape(n.id) + '"]')
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
      )
    }
  }
  function finish(n: Note) {
    save({ notes: notes.map((x) => (x.id === n.id ? { ...x, done: !n.done, updated: day } : x)) })
    toast(n.done ? '보드로 복원했습니다.' : '완료함으로 옮겼습니다.')
  }
  const remove = (n: Note) =>
    confirm('노트를 삭제할까요?', n.title, () =>
      save({ notes: notes.filter((x) => x.id !== n.id) }),
    )
  const actions: Actions = {
    edit,
    change,
    remove,
    finish,
    day,
    copy: (n) =>
      edit({
        ...n,
        id: uid(),
        done: false,
        sample: false,
        title: (n.title + ' 복사본').slice(0, 100),
      }),
  }
  const editCol = (c = newColumn(columns.length)) => {
    configure(c)
    show('column')
  }
  const shiftCol = (i: number, by: number) => {
    const next = columns.slice()
    next.splice(i + by, 0, ...next.splice(i, 1))
    save({ columns: next })
  }
  const matches = (n: Note) =>
    [
      n.title,
      n.body,
      ...n.steps.map((s) => s.text),
      n.kind,
      columns.find((c) => c.id === n.column)?.title,
    ]
      .join(' ')
      .toLowerCase()
      .includes(term.trim().toLowerCase())
  const visible = notes.filter((n) => {
    if ((tab !== 1 && n.done !== (tab === 2)) || !matches(n)) return false
    const days = n.due ? distance(day, n.due) : Infinity
    switch (filter) {
      case '전체':
        return true
      case '7일 이내 마감':
        return days >= 0 && days <= 7
      case '기한 지남':
        return days < 0 && !n.done
      case '알림 켜짐':
        return n.notify
      default:
        return n.kind === filter
    }
  })
  const clearing = () =>
    confirm(
      '예시 노트를 지울까요?',
      '직접 추가하거나 편집한 노트와 카테고리는 남습니다.',
      () => save({ notes: notes.filter((n) => !n.sample) }),
      '예시 지우기',
    )
  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <button className="brand" onClick={() => changeTab(0)}>
            <img src="./mars.svg" alt="" />
            <span>MaS</span>
          </button>
          <ViewTabs tab={tab} change={changeTab} />
          <div className="controls">
            <button className="dot" onClick={() => show('dot')} aria-label="ChatGPT Dot 연동">
              <Dot />
              <span>Dot 연동</span>
            </button>
            <button
              className="icon"
              onClick={() => show('search')}
              aria-label="검색"
              title="검색 (Ctrl+K)"
            >
              <Search />
            </button>
            <button
              className="icon bell"
              onClick={() => show('alerts')}
              aria-label="알림"
              title="알림"
            >
              <Bell />
              {alerts.length > 0 && <i />}
            </button>
            <Menu
              trigger={
                user ? (
                  user.photoURL ? (
                    <img src={user.photoURL} referrerPolicy="no-referrer" alt="" />
                  ) : (
                    <span>{(user.displayName || user.email || 'G').charAt(0)}</span>
                  )
                ) : (
                  <img src="./avatar.svg" alt="" />
                )
              }
              className={
                user ? 'avatar cloud-account' + (status === 'saved' ? '' : ' busy') : 'avatar'
              }
              label="내 공간 설정"
            >
              {account}
              {!user && (
                <div className="sub">
                  {status === 'saved'
                    ? project
                      ? '이 PC에 저장됨'
                      : '이 브라우저에 저장됨'
                    : '저장 상태 확인 중'}
                </div>
              )}
              <hr />
              <button onClick={() => show('dot')}>
                <Dot />
                ChatGPT Dot 연동
              </button>
              <button onClick={() => show('wallpaper')}>
                <ImageIcon />
                배경화면 변경
              </button>
              <Download data={boards}>
                <Down />
                백업 내려받기
              </Download>
              <button onClick={() => file.current?.click()}>
                <Upload />
                백업 가져오기
              </button>
              <button onClick={beginTutorial}>
                <CirclePlay />
                튜토리얼 시작
              </button>
              <button onClick={() => show('help')}>
                <CircleHelp />
                사용 안내
              </button>
              {notes.some((n) => n.sample) && (
                <>
                  <hr />
                  <button onClick={clearing}>
                    <Trash2 />
                    예시 노트 지우기
                  </button>
                </>
              )}
            </Menu>
          </div>
        </div>
      </header>
      <main className="wrap" data-direction={direction}>
        <div className="hero">
          <div className="board-info">
            <div className="inline title-group">
              <Menu
                label="보드 선택"
                className="board-title"
                trigger={
                  <>
                    <h1>{b.title}</h1>
                    <ChevronDown strokeWidth={2.4} size={23} />
                  </>
                }
              >
                <div className="sub">나의 스페이스</div>
                {boards.map((x) => (
                  <button key={x.id} onClick={() => activate(x.id)}>
                    <Layers />
                    {x.title}
                    {x.id === b.id && <Check className="end" />}
                  </button>
                ))}
                <hr />
                <button onClick={() => show('board-new')}>
                  <FilePlus2 />새 보드
                </button>
                <button onClick={() => show('board-edit')}>
                  <Pencil />
                  보드 이름 변경
                </button>
                <button onClick={() => editCol()}>
                  <Plus />
                  카테고리 추가
                </button>
                {boards.length > 1 && (
                  <button
                    className="danger-text"
                    onClick={() =>
                      confirm(
                        '보드를 삭제할까요?',
                        b.title + ' 보드의 모든 노트가 삭제됩니다.',
                        () => {
                          const left = boards.filter((x) => x.id !== b.id)
                          update(left)
                          activate(left[0].id)
                        },
                      )
                    }
                  >
                    <Trash2 />
                    보드 삭제
                  </button>
                )}
              </Menu>
              {notes.some((n) => n.sample) && (
                <button className="sample" title="예시 노트 관리" onClick={() => show('help')}>
                  예시 포함
                </button>
              )}
            </div>
            <div
              className="summary"
              title={
                '노트별 진도의 평균 · ' +
                notes.filter((n) => n.done).length +
                '/' +
                total +
                '개 완료'
              }
            >
              전체 진도 <Meter value={progress} />
              <strong>{progress}%</strong>
            </div>
          </div>
          <img className="orbit" src="./orbit.svg" alt="" />
          <div className="tools">
            <Menu
              label="필터"
              className={'btn filter' + (filter === '전체' ? '' : ' filtered')}
              trigger={
                <>
                  <ListFilter size={18} />
                  필터
                </>
              }
            >
              {filters.map((f, i) => (
                <button key={f} onClick={() => apply(f)}>
                  {i === 4 && <Settings2 />}
                  {f}
                  {filter === f && <Check className="end" />}
                </button>
              ))}
            </Menu>
            <button className="btn primary" onClick={() => create()}>
              <Plus size={19} strokeWidth={2.5} />새 노트
            </button>
          </div>
        </div>
        {(filter !== '전체' || term) && (
          <div className="active-filters">
            {filter !== '전체' && (
              <button onClick={() => apply('전체')}>
                {filter}
                <X />
              </button>
            )}
            {term && (
              <button onClick={() => search('')}>
                “{term}”<X />
              </button>
            )}{' '}
            {visible.length}개
          </div>
        )}
        {tab === 1 ? (
          <Year board={b} notes={visible} edit={edit} create={create} />
        ) : (
          <>
            <div
              key={tab}
              className="board"
              style={{ zoom: zoom / 100 }}
              data-sortable={tab === 0 || undefined}
              onPointerDown={(event) => drag.begin(event, b, save, zoom / 100)}
              onDragStart={(event) => event.preventDefault()}
            >
              {columns.map((c, i) => {
                const stack = visible.filter((n) => n.column === c.id)
                return (
                  <section
                    className={'column ' + c.color}
                    key={c.id}
                    data-column={c.id}
                    data-lifted={drag.preview?.column === c.id || undefined}
                  >
                    <div
                      className="col-head"
                      title={tab === 0 ? '드래그해서 카테고리 이동' : undefined}
                    >
                      <Art name={c.icon} />
                      <h2>{c.title}</h2>
                      <span className="count">{stack.length}</span>
                      {tab === 0 && (
                        <button
                          className="icon"
                          aria-label={c.title + ' 노트 추가'}
                          onClick={() => create(c.id)}
                        >
                          <Plus size={20} />
                        </button>
                      )}
                      <Menu label={c.title + ' 설정'} trigger={<Ellipsis size={20} />}>
                        <button onClick={() => editCol(c)}>
                          <Pencil />
                          카테고리 편집
                        </button>
                        <button onClick={() => editCol()}>
                          <Plus />
                          카테고리 추가
                        </button>
                        <button disabled={!i} onClick={() => shiftCol(i, -1)}>
                          <ArrowLeft />
                          왼쪽으로 이동
                        </button>
                        <button disabled={i === columns.length - 1} onClick={() => shiftCol(i, 1)}>
                          <ArrowRight />
                          오른쪽으로 이동
                        </button>
                        <button
                          className="danger-text"
                          disabled={columns.length === 1}
                          onClick={() =>
                            confirm(
                              '카테고리를 삭제할까요?',
                              c.title +
                                '의 노트 ' +
                                notes.filter((n) => n.column === c.id).length +
                                '개도 함께 삭제됩니다.',
                              () =>
                                save({
                                  columns: columns.filter((x) => x !== c),
                                  notes: notes.filter((n) => n.column !== c.id),
                                }),
                            )
                          }
                        >
                          <Trash2 />
                          삭제
                        </button>
                      </Menu>
                    </div>
                    <div className="stack">
                      {stack.map((n) => (
                        <Card
                          n={n}
                          key={n.id}
                          actions={actions}
                          lifted={drag.preview?.note === n.id}
                        />
                      ))}
                      {!stack.length &&
                        (tab === 0 ? (
                          <button className="add-note" onClick={() => create(c.id)}>
                            <Plus size={17} />
                            노트 추가
                          </button>
                        ) : (
                          <p className="empty">완료한 노트가 없어요.</p>
                        ))}
                    </div>
                  </section>
                )
              })}
              {columns.length < 4 && tab === 0 && (
                <button className="add-note col-add" onClick={() => editCol()}>
                  <Plus size={17} />
                  카테고리 추가
                </button>
              )}
            </div>
            <div className="zoom">
              <button aria-label="축소" disabled={zoom <= 60} onClick={() => scale(zoom - 10)}>
                <Minus />
              </button>
              <button title="원래 크기" onClick={() => scale(100)}>
                {zoom}%
              </button>
              <button aria-label="확대" disabled={zoom >= 140} onClick={() => scale(zoom + 10)}>
                <Plus />
              </button>
              <i />
              <button
                aria-label="화면에 맞추기"
                onClick={() =>
                  scale(
                    Math.min(
                      100,
                      Math.max(
                        60,
                        Math.floor(((innerWidth * 0.89) / (columns.length * 280)) * 10) * 10,
                      ),
                    ),
                  )
                }
              >
                <Maximize />
              </button>
            </div>
          </>
        )}
      </main>
      {panel === 'note' && draft && (
        <Editor
          note={draft}
          board={b}
          save={(n) => {
            change(n)
            close()
          }}
          close={close}
          remove={() => remove(draft)}
        />
      )}
      {sharedDialogs}
      {panel === 'column' && column && (
        <NameForm
          title={column.title ? '카테고리 편집' : '카테고리 추가'}
          value={column}
          close={close}
          save={(_, c) => {
            save({
              columns: columns.includes(column)
                ? columns.map((v) => (v === column ? c! : v))
                : [...columns, c!],
            })
            if (!columns.includes(column))
              requestAnimationFrame(() =>
                document
                  .querySelector('.column:last-of-type')
                  ?.scrollIntoView({ block: 'nearest', inline: 'end' }),
              )
            close()
          }}
        />
      )}
      {panel === 'board-edit' && (
        <NameForm
          title="보드 이름 변경"
          value={b.title}
          close={close}
          save={(title) => {
            save({ title })
            close()
          }}
        />
      )}
      {panel === 'dot' && <DotPanel project={project} close={close} cloud={!!user} />}
      {panel === 'search' && (
        <Modal
          title="노트 검색"
          close={() => {
            search('')
            close()
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              close()
            }}
          >
            <input
              data-focus
              value={term}
              onChange={(e) => search(e.target.value)}
              placeholder="제목, 메모, 체크리스트 검색"
            />
            <div className="results">
              {notes.filter(matches).map((n) => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => {
                    search('')
                    edit(n)
                  }}
                >
                  <Search size={15} />
                  {n.title}
                  <small>{n.done ? '완료' : range(n)}</small>
                </button>
              ))}
              {!notes.some(matches) && <p>일치하는 노트가 없습니다.</p>}
            </div>
            <button className="btn primary">현재 화면에서 검색</button>
          </form>
        </Modal>
      )}
      {panel === 'alerts' && (
        <Alerts
          board={b}
          day={day}
          notifications={notifications}
          edit={edit}
          close={close}
          setup={() => show('dot')}
        />
      )}
      {panel === 'help' && (
        <Modal title="MaS 사용 안내" close={close}>
          <p>
            제목 옆 ∨로 새 보드와 카테고리를 만드세요. 노트를 끌면 위치가 바뀌고, 클릭하면 내용과
            카테고리를 편집할 수 있습니다.
          </p>
          <p>
            체크리스트와 수량으로 진도를 기록하세요. 노트 오른쪽 아래의 동그라미를 누르면 완료함으로
            이동합니다. 전체 진도는 완료 노트를 100%로 계산한 평균입니다.
          </p>
          <p>
            연간 일정에는 날짜를 입력한 노트만 표시됩니다. 알림을 켠 노트는 종 아이콘과 Dot 요약에서
            확인할 수 있습니다.
          </p>
          <p className="notice">
            {user
              ? '로그인한 계정으로 PC와 모바일에서 보드를 동기화합니다.'
              : project
                ? '이 PC의 .data/boards.json에 저장됩니다.'
                : '현재 브라우저에만 저장됩니다. 사이트 데이터를 지우면 보드도 사라집니다.'}{' '}
            다른 환경으로 옮기려면 내 공간 설정에서 백업을 내려받으세요.
          </p>
          <button className="btn primary" onClick={beginTutorial}>
            <CirclePlay size={17} />
            튜토리얼 시작
          </button>
          {notes.some((n) => n.sample) && (
            <footer>
              <button className="btn" onClick={clearing}>
                예시 노트 지우기
              </button>
            </footer>
          )}
        </Modal>
      )}

      {['conflict', 'error', 'failed', 'oversize', 'quota', 'offline'].includes(status) && (
        <div className="save-error" role="alert">
          {status === 'conflict'
            ? '다른 기기나 창에서 변경됐습니다. 현재 내용을 백업하고 새로고침하세요.'
            : status === 'quota'
              ? '무료 한도에 도달했습니다. 백업 후 나중에 다시 시도하세요.'
              : status === 'offline'
                ? '네트워크 연결을 기다리는 중입니다.'
                : status === 'oversize'
                  ? '보드 한 개의 크기가 1,000KiB를 넘습니다. 보드를 나눠 주세요.'
                  : status === 'failed'
                    ? '계정 보드를 새로 읽지 못했습니다.'
                    : '저장하지 못했습니다.'}
          <Download data={boards}>백업</Download>
          <button onClick={() => (status === 'conflict' ? location.reload() : retry())}>
            <RotateCw size={15} />
            {status === 'conflict' ? '새로고침' : '다시 시도'}
          </button>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
