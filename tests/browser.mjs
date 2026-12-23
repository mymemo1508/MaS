import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { iso, shift } from '../shared.mjs'
import { importFixture } from './fixture.mjs'
import { checkWallpaper } from './wallpaper.mjs'
import { walkthrough, createFirstBoard } from './onboarding.mjs'
mkdirSync('test-output', { recursive: true })
process.env.MAS_DATA_DIR = mkdtempSync('test-output/session-')
const { makeServer, readStore } = await import('../server.mjs')
const server = makeServer().listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: process.env.MAS_BROWSER || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1360, height: 880 } })
page.setDefaultTimeout(5000)
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const button = (name) => page.getByRole('button', { name, exact: true })
const click = (name) => button(name).click()
const loc = (s) => page.locator(s)
const shot = (name) => page.screenshot({ path: 'test-output/' + name + '.png' })
const field = (name) => page.getByLabel(name, { exact: true })
const displayDate = (isoDate) =>
  isoDate
    .split('-')
    .join(' ')
    .replace(/(\d+) (\d+) (\d+)/, '$1년 $2월 $3일')
const title = (name) => page.getByPlaceholder('해야 할 일을 적어 보세요').fill(name)
const save = async (action = () => click('저장')) => {
  const res = page.waitForResponse(
    (r) => r.url().endsWith('/api/boards') && r.request().method() === 'PUT',
  )
  await action()
  assert.equal((await res).status(), 200)
}
const prompt = () => JSON.parse(execFileSync(process.execPath, ['brief.mjs'], { encoding: 'utf8' }))
try {
  // Simulate notification permission in the isolated browser. Never alert the real desktop.
  await page.addInitScript(() => {
    window.Notification = class {
      static permission = 'granted'
      static requestPermission() {
        return Promise.resolve('granted')
      }
      constructor(title) {
        window.testNotice = title
      }
    }
  })
  await page.goto(url)
  await page.locator('.welcome').waitFor()
  await shot('welcome')
  assert.deepEqual(readStore(), { revision: 0, boards: null })
  await walkthrough(page, { capture: 'desktop' })
  assert.equal(prompt().initialized, false)
  await page.reload()
  await save(() => importFixture(page))
  await page.waitForSelector('.paper')
  assert.equal(await loc('.paper').count(), 12)
  assert.equal(prompt().tasks.length, 0)
  const headings = () => loc('.board .col-head h2').allTextContents()
  const original = await headings()
  const revision = readStore().revision
  await checkWallpaper(page, { capture: true })
  assert.equal(readStore().revision, revision)
  const from = await loc('.board .col-head h2').first().boundingBox()
  const target = await loc('.board .col-head h2').nth(1).boundingBox()
  await page.mouse.move(from.x + 10, from.y + 10)
  await page.mouse.down()
  await page.mouse.move(target.x + 30, target.y + 55, { steps: 9 })
  await loc('.drag-preview .column').waitFor({ state: 'attached' })
  assert.equal(await loc('.board .column[data-lifted] h2').textContent(), original[0])
  assert.equal((await headings())[1], original[0])
  assert.equal(readStore().revision, revision)
  await shot('column-drag')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await loc('.drag-preview').waitFor({ state: 'detached' })
  assert.deepEqual(await headings(), original)
  assert.equal(readStore().revision, revision)
  await save(() => loc('.col-head').first().dragTo(loc('.col-head').nth(2)))
  const reordered = [original[1], original[2], original[0], original[3]]
  await page.reload()
  await page.waitForSelector('.paper')
  assert.deepEqual(await headings(), reordered)
  await save(() => loc('.col-head').nth(2).dragTo(loc('.col-head').first()))
  assert.deepEqual(await headings(), original)
  console.log('OK category preview, Escape, persistence and reordering')
  const firstStack = loc('.board .column').first()
  const titles = () => firstStack.locator('.paper-title').allTextContents()
  const before = await titles()
  await save(() =>
    firstStack
      .locator('.paper-title')
      .first()
      .dragTo(firstStack.locator('.paper').nth(2), { targetPosition: { x: 50, y: 20 } }),
  )
  assert.deepEqual(await titles(), [before[1], before[0], before[2]])
  await save(() =>
    firstStack
      .locator('.paper-title')
      .nth(1)
      .dragTo(firstStack.locator('.paper').first(), { targetPosition: { x: 50, y: 20 } }),
  )
  assert.deepEqual(await titles(), before)
  console.log('OK in-column note sorting')
  await save(() => loc('.steps label').first().click())
  await save(() => loc('.sky').getByRole('button', { name: '진도 더하기' }).click())
  assert.equal(readStore().boards[0].notes.find((n) => n.title.includes('기본서')).current, 13)
  console.log('OK checklist and counter')
  await click('새 노트')
  assert.equal(await field('시작일').inputValue(), displayDate(iso()))
  assert.equal(await field('마감일').inputValue(), '')
  assert.equal(await field('마감일').getAttribute('placeholder'), '----년 --월 --일')
  await shot('editor')
  await field('시작일').fill('')
  await field('시작일').blur()
  assert.equal(await loc('.date-field input:placeholder-shown').count(), 2)
  const date = field('시작일')
  await date.pressSequentially('20261')
  assert.equal(await date.inputValue(), '2026년 1-월 --일')
  await shot('date-partial')
  await date.pressSequentially('231')
  assert.equal(await date.inputValue(), '2026년 12월 31일')
  await date.press('Backspace')
  assert.equal(await date.inputValue(), '2026년 12월 3-일')
  assert.equal(await date.evaluate((el) => el.validity.valid), false)
  await date.fill('2026-02-29')
  assert.equal(await date.evaluate((el) => el.validity.valid), false)
  await date.fill('2024-02-29')
  assert.equal(await date.evaluate((el) => el.validity.valid), true)
  await date.fill('')
  await loc('.date-field input[type=date]')
    .first()
    .evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(
        el,
        '2026-01-03',
      )
      el.dispatchEvent(new Event('change', { bubbles: true }))
    })
  assert.equal(await date.inputValue(), '2026년 01월 03일')
  console.log('OK masked typing, delete, leap day and calendar selection')
  await title('테스트 일정')
  await page.getByRole('combobox', { name: '유형' }).selectOption('접수')
  await field('시작일').fill(iso())
  await field('마감일').fill(shift(iso(), 2))
  await click('체크리스트')
  await page.getByPlaceholder('체크할 일').fill('제출하기')
  await save()
  await page.reload()
  await button('테스트 일정').waitFor()
  assert.equal(prompt().tasks[0].title, '테스트 일정')
  await click('알림')
  assert.match(await loc('dialog').innerText(), /테스트 일정/)
  await field('브라우저 알림').check()
  await page.waitForFunction(() => window.testNotice?.includes('1개'))
  await field('브라우저 알림').uncheck()
  await click('닫기')
  await click('ChatGPT Dot 연동')
  await shot('dot')
  assert.match(await loc('textarea').inputValue(), /node brief.mjs 7/)
  await click('닫기')
  console.log('OK create, persist, Dot CLI and alert center')
  await click('필터')
  await click('접수')
  assert.equal(await loc('.paper').count(), 3)
  await loc('.active-filters button').click()
  const noteBox = await loc('.column').first().locator('.paper').first().boundingBox()
  const destBox = await loc('.column').nth(1).locator('.paper').first().boundingBox()
  await page.mouse.move(noteBox.x + 35, noteBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(destBox.x + 80, destBox.y + 20, { steps: 8 })
  await loc('.drag-preview .paper').waitFor({ state: 'attached' })
  assert.equal(
    await loc('.board .column').nth(1).locator('[data-lifted] .paper-title').innerText(),
    '테스트 일정',
  )
  await shot('note-drag')
  await save(() => page.mouse.up())
  await loc('.drag-preview').waitFor({ state: 'detached' })
  assert.equal(await loc('.column').nth(1).getByText('테스트 일정', { exact: true }).count(), 1)
  await save(() => click('테스트 일정 완료'))
  assert.equal(prompt().tasks.length, 0)
  await click('완료함')
  assert.equal(
    await loc('.board').evaluate((el) => getComputedStyle(el).animationName),
    'reveal-panel',
  )
  await save(() => click('테스트 일정 복원'))
  await click('연간 일정')
  assert.ok(await loc('table').getByText('테스트 일정', { exact: true }).count())
  await loc('.event').filter({ hasText: '테스트 일정' }).first().click()
  await title('수정한 일정')
  await save()
  await click('보드')
  await click('검색')
  await page.getByPlaceholder('제목, 메모, 체크리스트 검색').fill('수정한 일정')
  await click('현재 화면에서 검색')
  assert.equal(await loc('.paper').count(), 1)
  await click('수정한 일정')
  await click('노트 삭제')
  await save(() => click('삭제'))
  console.log('OK filters, drag-and-drop, archive, restore, annual view, search, delete')
  await click('보드 선택')
  await click('새 보드')
  await field('이름').fill('개인')
  await click('다음')
  await field('이름').fill('할 일')
  await save()
  await click('카테고리 추가')
  await field('이름').fill('식단')
  await click('하트')
  await save()
  await page.setViewportSize({ width: 375, height: 812 })
  await click('식단 노트 추가')
  await title('수량 확인')
  await click('수량')
  assert.equal(await field('완료 수량').inputValue(), '')
  await shot('mobile-editor')
  await save()
  await button('수량 확인').waitFor()
  await click('수량 확인')
  assert.equal(await field('시작일').inputValue(), displayDate(iso()))
  assert.equal(await field('마감일').inputValue(), '')
  await click('닫기')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  console.log('OK board/category creation and mobile note editor')
  await click('내 공간 설정')
  const pending = page.waitForEvent('download')
  await click('백업 내려받기')
  const backup = await pending
  await loc('input[type=file]').setInputFiles(await backup.path())
  await save(() => click('가져오기'))
  assert.equal(readStore().boards.length, 4)
  console.log('OK JSON backup and non-destructive import')
  const store = readStore()
  const put = (data, origin = url) =>
    fetch(url + '/api/boards', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(data),
    })
  assert.equal((await put({ ...store, revision: 0 })).status, 409)
  assert.equal((await put({ ...store, boards: [] })).status, 422)
  assert.equal((await put(store, 'https://example.org')).status, 403)
  assert.equal((await fetch(url + '/.data/boards.json')).status, 404)
  await page.route('**/api/boards', (route) => route.fulfill({ status: 404 }))
  await page.reload()
  await createFirstBoard(page)
  await click('새 노트')
  await title('브라우저 전용 테스트')
  await click('저장')
  await page.reload()
  await button('브라우저 전용 테스트').waitFor()
  assert.equal(readStore().revision, store.revision)
  console.log('OK static hosting fallback and storage isolation')
  assert.deepEqual(errors, [])
  console.log('OK rejected stale saves, invalid payloads and cross-origin writes')
  const mobile = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  await mobile.route('**/api/boards', (route) => route.fulfill({ status: 404 }))
  await mobile.goto(url)
  await mobile.locator('.welcome').waitFor()
  await mobile.screenshot({ path: 'test-output/welcome-mobile.png' })
  await walkthrough(mobile, { capture: 'mobile' })
  await mobile.reload()
  await importFixture(mobile)
  const heading = mobile.locator('.board .col-head').first()
  const box = await heading.boundingBox()
  const touch = await mobile.context().newCDPSession(mobile)
  const dispatch = (type, x = 0) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y: box.y + 20 }],
    })
  await dispatch('touchStart', 80)
  await dispatch('touchMove', 200)
  await dispatch('touchMove', 382)
  await mobile.locator('.board .column[data-lifted]:nth-child(2)').waitFor({ timeout: 5000 })
  await dispatch('touchEnd')
  await mobile.reload()
  assert.equal(await mobile.locator('.board .col-head h2').nth(1).textContent(), original[0])
  await mobile.close()
  console.log('OK touch drag and edge scrolling')
} catch (e) {
  await shot('failure')
  console.error(errors)
  throw e
} finally {
  await browser.close()
  server.close()
}
