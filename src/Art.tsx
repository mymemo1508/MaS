import { useId } from 'react'
import { Award, BookOpen, CodeXml, GraduationCap, Heart, Star } from 'lucide-react'

const symbols = {
  award: Award,
  cap: GraduationCap,
  book: BookOpen,
  code: CodeXml,
  heart: Heart,
  star: Star,
}

function Folder({ name, size }: { name: keyof typeof symbols; size: number }) {
  const id = useId()
  const Glyph = symbols[name]
  return (
    <svg className="folder" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id={id + '-front'} x1=".32" x2=".48" y2="1">
          <stop stopColor="var(--gleam)" />
          <stop offset=".55" stopColor="var(--fill)" />
          <stop offset="1" stopColor="var(--shade)" />
        </linearGradient>
        <linearGradient id={id + '-glass'} x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".95" />
          <stop offset="1" stopColor="white" stopOpacity=".09" />
        </linearGradient>
      </defs>
      <path
        d="M3 31 1.5 8Q1.4 5 4 5L14 4Q16 4 17 6L19 8 32 7Q35 7 35 10L36 28Q35 32 30 32L6 35Q3 35 3 31Z"
        fill={'url(#' + id + '-front)'}
        stroke="var(--shade)"
      />
      <path d="m4 8 10-1" stroke="white" strokeLinecap="round" />
      <path d="M5 13 32 9 34 22 6 25Z" fill="#ebf3ff" stroke="#9caab7" strokeWidth=".7" />
      <path d="M6 15 34 11 34 22 6 25Z" fill="white" />
      <path
        d="M3 32 6 18Q6.5 16 9 16L36 12Q39 12 38.5 15L35 30Q34 32 32 32L6 35Q3 35 3 32Z"
        fill={'url(#' + id + '-front)'}
        stroke="var(--shade)"
        strokeWidth=".95"
      />
      <path
        d="M5 28 7 18Q7 17 10 17L36 13Q38 13 37 15L36 19Q12 20 5 28Z"
        fill={'url(#' + id + '-glass)'}
        opacity=".82"
      />
      <path d="M6 33.4 31 30.8Q34 30 34 28" fill="none" stroke="#ffffff75" strokeWidth="1" />
      <Glyph
        x="14"
        y="16"
        width="15"
        height="15"
        strokeWidth="2.7"
        color="white"
        transform="skewX(-8) translate(3 0)"
      />
    </svg>
  )
}

export function Art({ name, size = 34 }: { name: string; size?: number }) {
  const id = useId()
  if (name in symbols) return <Folder name={name as keyof typeof symbols} size={size} />
  if (name === 'planet') return <img src="./mars.svg" alt="" width={size} />
  const gloss = (color: string) => 'url(#' + id + '-' + color + ')'
  const faces: Record<string, React.ReactNode> = {
    pencil: (
      <g transform="rotate(38 20 20)">
        <rect x="15.5" y="1" width="10" height="10" rx="3" fill={gloss('pink')} stroke="#df6a52" />
        <path d="M15 30 20.5 40 26 30" fill="#f6cb91" stroke="#ce9556" />
        <path d="M18 35 20.5 40 23 35Z" fill="#2e435a" />
        <path d="M15 10H26V31L23 30 20 31 17 30 15 31Z" fill={gloss('gold')} stroke="#cc8207" />
        <rect x="14.5" y="7" width="12" height="5" rx="1" fill={gloss('silver')} stroke="#788da1" />
        <path d="M17 14v14" stroke="white" strokeWidth="1.1" />
      </g>
    ),
    books: (
      <g transform="rotate(-6 20 20)">
        {[
          ['blue', '#0363ad'],
          ['green', '#499907'],
          ['gold', '#d78600'],
        ].map(([fill, stroke], i) => (
          <g
            key={i}
            transform={'translate(' + (i === 1 ? 2 : -1) + ' ' + (23 - i * 9) + ')'}
            stroke={stroke}
          >
            <path d="M3 6 13 1H37L31 6 31 15H6Q1 15 3 6Z" fill={gloss(fill)} />
            <path fill="#fff" d="M31 8 37 3V10L31 14Z" />
            <path d="M4 8H30M7 2.8h25" stroke="#ffffffad" />
            <path d="M8 9v5m2-5v5m16-5v5" stroke="#fbffd3" strokeWidth="1.1" />
          </g>
        ))}
      </g>
    ),
    keyboard: (
      <>
        <rect x="4" y="6" width="32" height="23" rx="3" fill={gloss('blue')} stroke="#487695" />
        <path fill={gloss('silver')} d="m4 29-3 5h38l-3-5Z" stroke="#637783" />
        <path d="m13 13-5 4 5 4m14-8 5 4-5 4m-5-10-4 12" stroke="white" strokeWidth="2" />
      </>
    ),
    target: (
      <>
        <circle cx="18" cy="22" r="16" fill={gloss('pink')} />
        <circle cx="18" cy="22" r="10" fill="white" />
        <circle cx="18" cy="22" r="5" fill={gloss('pink')} />
        <path d="M18 22 36 4m-6 6V5m0 5h6" stroke="#21446d" strokeWidth="2.5" />
      </>
    ),
    coffee: (
      <>
        <path d="M9 16h22l-3 20H12Z" fill={gloss('silver')} stroke="#7d8da6" />
        <path d="M6 12h28v5H6Z" fill={gloss('gold')} />
        <path d="M10 21h20l-1 9H11Z" fill={gloss('green')} />
        <path d="M15 8q-4-2 1-5m7 5q-4-2 1-5" stroke="#649eb2" strokeWidth="2.1" />
      </>
    ),
  }
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      strokeWidth=".65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        {[
          ['gold', '#ffe552', '#ffc017', '#d77c02'],
          ['silver', '#dbe3ee', '#edf6ff', '#8097aa'],
          ['pink', '#ff8973', '#ff576d', '#c92c55'],
          ['blue', '#91e3ff', '#409cf4', '#1356bc'],
          ['green', '#99f232', '#78c72b', '#3b9523'],
        ].map(([name, light, mid, dark]) => (
          <linearGradient
            key={name}
            id={id + '-' + name}
            x2={name === 'green' || name === 'blue' ? '0' : '1'}
            y2={name === 'green' || name === 'blue' ? '1' : '0'}
          >
            <stop stopColor={light} />
            <stop offset=".25" stopColor="white" />
            <stop offset=".4" stopColor={light} />
            <stop offset=".44" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        ))}
      </defs>
      {faces[name]}
    </svg>
  )
}

export function Dot() {
  const id = useId()
  return (
    <svg viewBox="0 0 24 24" width={21} height={21} aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#699bd0" />
          <stop offset=".5" stopColor="#153568" />
          <stop offset="1" stopColor="#38619f" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.6" fill={'url(#' + id + ')'} />
      <ellipse cx="11.8" cy="6" rx="6.5" ry="3.5" fill="#ffffff4d" />
      <path d="M10 11v3m6-3v3" stroke="white" strokeLinecap="round" strokeWidth="2.3" />
    </svg>
  )
}
