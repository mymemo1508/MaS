import { readStore } from './server.mjs'
import { brief, iso } from './shared.mjs'

const days = Number(process.argv[2] ?? 7)
if (!Number.isInteger(days) || days < 0 || days > 90)
  throw Error('조회 기간은 0~90일 사이로 입력해 주세요.')
const { boards } = readStore()
const date = iso()
console.log(
  JSON.stringify(
    { date, days, initialized: !!boards, tasks: brief(boards ?? [], date, days) },
    null,
    2,
  ),
)
