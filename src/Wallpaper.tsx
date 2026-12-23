import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, ImagePlus, Trash2, Upload } from 'lucide-react'
import { Modal } from './ui'
import sky from './sky.webp'
import bubbles from './bubbles.webp'
import './wallpaper.css'

const labels = { sky: '하늘과 언덕', bubbles: '비눗방울', custom: '내 사진' }
type Choice = keyof typeof labels
type Wallpaper = { choice: Choice; photo?: Blob }
const initial: Wallpaper = { choice: 'sky' }
const formats = ['image/jpeg', 'image/png', 'image/webp']

// Keep the photo out of board backups and localStorage. Commit it and the choice together.
function wallpaperStore(key: string, next?: Wallpaper) {
  return new Promise<Wallpaper>((resolve, reject) => {
    const open = indexedDB.open('mas-wallpaper', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('settings')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('settings', next ? 'readwrite' : 'readonly')
      const store = tx.objectStore('settings')
      const request = next ? store.put(next, key) : store.get(key)
      tx.onabort = () => reject(tx.error)
      tx.oncomplete = () => resolve(next ?? request.result ?? initial)
      db.close()
    }
  })
}

function usePhotoUrl(photo?: Blob) {
  const [src, setSrc] = useState<string>()
  useLayoutEffect(() => {
    const url = photo && URL.createObjectURL(photo)
    setSrc(url)
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [photo])
  return src
}

export function useWallpaper(uid?: string) {
  const key = uid ? 'user-' + uid : 'guest'
  const [current, setCurrent] = useState<Wallpaper>()
  useEffect(() => {
    wallpaperStore(key).then(setCurrent, () => setCurrent(initial))
  }, [key])
  const choice = current?.choice
  const custom = usePhotoUrl(choice === 'custom' ? current?.photo : undefined)
  useLayoutEffect(() => {
    if (!choice) return
    const src = { sky, bubbles, custom }[choice]
    if (!src) return
    document.body.dataset.wallpaper = choice
    document.body.style.setProperty('--wallpaper', 'url("' + src + '")')
    return () => {
      delete document.body.dataset.wallpaper
      document.body.style.removeProperty('--wallpaper')
    }
  }, [choice, custom])
  async function save(next: Wallpaper) {
    setCurrent(await wallpaperStore(key, next))
  }
  return [current, save] as const
}

export function WallpaperDialog({
  current,
  close,
  apply,
}: {
  current: Wallpaper
  close: () => void
  apply: (next: Wallpaper) => Promise<void>
}) {
  const [choice, select] = useState(current.choice)
  const [photo, setPhoto] = useState(current.photo)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const custom = usePhotoUrl(photo)
  const images = { sky, bubbles, custom }

  async function upload(file: File) {
    if (!formats.includes(file.type)) return setError('JPG, PNG, WebP 파일을 선택해 주세요.')
    if (file.size > 20 * 1024 * 1024) return setError('20MB 이하의 사진을 선택해 주세요.')
    setError('')
    setBusy(true)
    const image = new Image()
    image.src = URL.createObjectURL(file)
    try {
      await image.decode()
      setPhoto(file)
      select('custom')
    } catch {
      setError('사진을 열 수 없습니다. 다른 파일을 선택해 주세요.')
    } finally {
      URL.revokeObjectURL(image.src)
      setBusy(false)
    }
  }

  async function save() {
    setBusy(true)
    try {
      await apply({ choice, photo })
    } catch {
      setError('배경화면을 저장하지 못했습니다. 브라우저의 저장 공간과 권한을 확인해 주세요.')
      setBusy(false)
    }
  }

  return (
    <Modal title="배경화면 변경" wide close={close}>
      <div className="wallpaper-picker">
        <img
          className="wallpaper-preview"
          src={images[choice]}
          alt={labels[choice] + ' 미리보기'}
        />
        <div className="wallpaper-options" role="group" aria-label="배경화면 선택">
          {(['sky', 'bubbles', 'custom'] as const).map((key) => (
            <button
              key={key}
              disabled={busy}
              aria-pressed={images[key] ? choice === key : undefined}
              onClick={() => {
                setError('')
                if (images[key]) select(key)
                else input.current?.click()
              }}
            >
              <span>
                {images[key] ? <img src={images[key]} alt="" /> : <ImagePlus size={22} />}
                {choice === key && <Check size={19} strokeWidth={3} />}
              </span>
              {images[key] ? labels[key] : '사진 업로드'}
            </button>
          ))}
        </div>
        <input
          type="file"
          hidden
          ref={input}
          accept={formats.join(',')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void upload(file)
          }}
        />
        {photo && (
          <div className="wallpaper-photo">
            <button disabled={busy} onClick={() => input.current?.click()}>
              <Upload size={15} />
              사진 교체
            </button>
            <button
              disabled={busy}
              className="danger-text"
              onClick={() => {
                setPhoto(undefined)
                if (choice === 'custom') select('sky')
                setError('')
              }}
            >
              <Trash2 size={15} />
              사진 삭제
            </button>
          </div>
        )}
        <p className="hint">
          JPG, PNG, WebP · 최대 20MB
          <br />
          현재 공간의 모든 보드에 적용되며 이 브라우저에만 저장됩니다.
        </p>
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
      </div>
      <footer>
        <button className="btn" onClick={close}>
          취소
        </button>
        <button className="btn primary" disabled={busy} onClick={save}>
          적용
        </button>
      </footer>
    </Modal>
  )
}
