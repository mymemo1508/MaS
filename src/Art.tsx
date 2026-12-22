import { Heart, Star } from 'lucide-react'

export function Art({ name, size = 32 }: { name: string; size?: number }) {
  const draws: Record<string, React.ReactNode> = {
    award: (
      <>
        <path fill="#ff966d" d="M11 18 6 34l7-2 4 6 4-16 4 15 4-6 7 2-7-17Z" />
        <path
          fill="#ffda62"
          d="M15 4q5-5 10 0 7-1 8 6 5 5 0 10 0 6-7 7-5 5-10 1-7 0-8-7-6-5-1-10 0-7 8-7Z"
        />
        <path
          fill="white"
          d="m20 8 2.5 5 5 .6-3.8 4L25 23l-5-2.6-5 2.6 1-5-4-4.4 5.5-.6Z"
          strokeWidth="1.8"
        />
      </>
    ),
    cap: (
      <>
        <path fill="#7dd9b7" d="M8 17v11q12 10 24-1V16Z" />
        <path fill="#98e7c4" d="M2 15 20 6l18 8-17 10Z" />
        <path d="m21 15 14 4 1 10" />
        <path fill="#ffcd5d" d="M33 33q2-11 5-1l-5 1Z" />
      </>
    ),
    book: (
      <g transform="rotate(-9 20 20)">
        <path fill="#fff" d="M6 10q5-3 14 2 9-5 15-2v21q-8-1-14 3-7-4-15-3Z" />
        <path fill="#91c8ff" d="M3 7q8-2 17 3 9-5 17-3v20q-9-1-17 4-9-5-17-4Z" />
        <path d="M20 10v20M8 14l7 1m-7 4 5 1m12-5 7-2m-7 7 6-2" strokeWidth="1.7" />
      </g>
    ),
    code: (
      <g transform="rotate(6 20 20)">
        <rect x="3" y="6" width="34" height="28" rx="5" fill="#c1abff" />
        <path d="M3 14h34M9 10h.3m4 0h.3m4 0h.3m-3 9-5 4 5 4m11-8 5 4-5 4m-4-9-4 10" />
      </g>
    ),
    heart: <Heart x={3} y={3} size={34} fill="#ffabb6" />,
    star: <Star x={3} y={3} size={34} fill="#ffd074" />,
    pencil: (
      <g strokeWidth="1.7">
        <path d="M6 33c-6 6 12-1 15 1s-7 4-2 4l14-3" strokeWidth="1.2" />
        <g transform="rotate(39 21 19)">
          <path fill="#ffd75e" d="M16 5h9v24l-4.5 8-4.5-8Z" />
          <path fill="#ffa49e" d="M16 8V4q0-2 2-2h5q2 0 2 2v4Z" />
          <path fill="#fff" d="M16 8h9v4h-9Z" />
          <path d="M20 13v15" strokeWidth="1" />
          <path fill="#ffebc4" d="m16 29 3-1 2 1 2-1 2 1-4.5 8Z" />
          <path d="m20 36-1-2h3Z" fill="currentColor" />
        </g>
        <path d="M9 5v7m-3-4h6m18 13v5m-2-2h5" />
      </g>
    ),
    books: (
      <g strokeWidth="1.7" transform="rotate(7 20 20)">
        <path fill="#fff" d="M6 22h29v12H7q-5-6-1-12Z" />
        <path fill="#88afff" d="M35 22H8Q1 29 8 34h27v-3H10q-3-4 0-6h25Z" />
        <path fill="#ffad86" d="M4 15h28q5 4 0 9H4Z" />
        <path fill="#fff" d="M4 17h24q3 3 0 5H4Z" />
        <path fill="#ffe073" d="M37 6H11q-6 4 0 10h26Z" />
        <path fill="#fff" d="M37 8H14q-3 3 0 6h23Z" />
        <path fill="#ff8366" d="M20 11v9l3-3 3 2v-8Z" />
      </g>
    ),
    keyboard: (
      <>
        <rect x="4" y="6" width="32" height="23" rx="3" fill="#d3c1ff" />
        <path fill="white" d="m4 29-3 5h38l-3-5Z" />
        <path d="m13 13-5 4 5 4m14-8 5 4-5 4m-5-10-4 12" />
      </>
    ),
    target: (
      <>
        <circle cx="18" cy="22" r="15" fill="#ff8768" />
        <circle cx="18" cy="22" r="10" fill="white" />
        <circle cx="18" cy="22" r="4" fill="#ff8768" />
        <path d="M18 22 36 4m-6 6V5m0 5h6" />
      </>
    ),
    coffee: (
      <>
        <path d="M9 16h22l-3 20H12Z" fill="#fff" />
        <path d="M6 12h28v5H6Z" fill="#e7af79" />
        <path d="M10 21h20l-1 9H11Z" fill="#e7af79" />
        <path d="M15 8q-4-2 1-5m7 5q-4-2 1-5" />
      </>
    ),
  }
  if (name === 'planet') return <img src="./mars.svg" alt="" width={size} />
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {draws[name]}
    </svg>
  )
}
export function Dot() {
  return (
    <svg viewBox="0 0 24 24" width={21} height={21} aria-hidden="true">
      <path d="M2 13C2 7 5 2 12 2s10 5 10 11c0 5-4 9-10 9S2 19 2 13Z" fill="currentColor" />
      <path d="M10 11v3m6-3v3" stroke="white" strokeLinecap="round" strokeWidth="2.3" />
    </svg>
  )
}
