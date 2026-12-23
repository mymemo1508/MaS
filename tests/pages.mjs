import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { walkthrough, createFirstBoard } from './onboarding.mjs'
import { exampleBoard } from './fixture.mjs'
import { checkWallpaper } from './wallpaper.mjs'

// Use an empty browser profile for each visitor, even when checking the public deployment.
const live = process.argv.includes('--live')
const server = live
  ? null
  : await preview({
      configFile: false,
      base: '/MaS/',
      build: { outDir: 'dist-pages' },
      preview: { host: '127.0.0.1', port: 0 },
    })
const url = live
  ? 'https://mymemo1508.github.io/MaS/'
  : `http://127.0.0.1:${server.httpServer.address().port}/MaS/`
let browser
try {
  browser = await chromium.launch({ channel: process.env.MAS_BROWSER || 'chrome' })
  const failures = []
  async function visit() {
    const page = await browser.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror', (err) => failures.push(err.message))
    page.on('response', (res) => {
      if (res.status() >= 400) failures.push([res.status(), res.url()])
    })
    page.on('request', (req) => {
      if (req.method() !== 'GET' || req.url().includes('/api/')) {
        failures.push([req.method(), req.url()])
      }
    })
    await page.goto(url)
    await page.locator('.welcome').waitFor()
    assert.equal(await page.locator('.column,.paper').count(), 0)
    assert.equal(await page.evaluate(() => localStorage.getItem('mas-boards-v1')), null)
    return page
  }
  const page = await visit()
  if (live || process.env.VITE_FIREBASE_CONFIG)
    await page.getByRole('button', { name: 'Google로 로그인' }).waitFor()
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const title = 'Pages 브라우저 저장 확인'
  await walkthrough(page)
  await createFirstBoard(page)
  await click('새 노트')
  await page.getByPlaceholder('해야 할 일을 적어 보세요').fill(title)
  await click('저장')
  await page.reload()
  await page.getByRole('button', { name: title, exact: true }).waitFor()
  await click('연간 일정')
  await page.locator('table').getByText(title, { exact: true }).first().waitFor()
  await click('ChatGPT Dot 연동')
  await page.getByText('브라우저 저장 모드입니다.').waitFor()
  await click('닫기')
  await click('보드')
  await click('내 공간 설정')
  await walkthrough(page)
  await click('내 보드로 돌아가기')
  await page.getByRole('button', { name: title, exact: true }).waitFor()

  const other = await visit()
  assert.equal(await other.getByText(title, { exact: true }).count(), 0)
  await other.setViewportSize({ width: 375, height: 812 })
  await checkWallpaper(other, { welcome: true })
  await walkthrough(other, { stopEarly: true })
  await other.reload()
  await other.locator('.welcome').waitFor()
  const untouched = { boards: [exampleBoard()], revision: 1, project: '' }
  const seed = async (snapshot) => {
    await other.evaluate(
      (data) => localStorage.setItem('mas-boards-v1', JSON.stringify(data)),
      snapshot,
    )
    await other.reload()
  }
  await seed(untouched)
  await other.locator('.welcome').waitFor()
  assert.deepEqual(
    await other.evaluate(() => JSON.parse(localStorage.getItem('mas-boards-v1'))),
    untouched,
  )
  await seed({ ...untouched, boards: [{ ...untouched.boards[0], imported: true }] })
  await other.locator('.paper').first().waitFor()
  untouched.boards[0].notes[0].sample = false
  await seed(untouched)
  await other.locator('.paper').first().waitFor()
  assert.equal(await other.locator('.paper').count(), 12)
  assert.deepEqual(failures, [])
  console.log('OK Pages assets, browser persistence, visitor isolation and no API calls', url)
} finally {
  await browser?.close()
  await server?.close()
}
