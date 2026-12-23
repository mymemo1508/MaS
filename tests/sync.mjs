import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { createFirstBoard } from './onboarding.mjs'
import { mkdirSync } from 'node:fs'

mkdirSync('test-output', { recursive: true })
const server = await preview({
  configFile: false,
  base: '/MaS/',
  build: { outDir: 'dist-emulator' },
  preview: { host: '127.0.0.1', port: 0 },
})
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/MaS/'
const browser = await chromium.launch({ channel: process.env.MAS_BROWSER || 'chrome' })
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
const code = Date.now()
const alice = 'alice-' + code + '@example.test'
const bob = 'bob-' + code + '@example.test'
const contexts = []
async function open(mobile = false) {
  const page = await browser.newPage(
    mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : {},
  )
  contexts.push(page)
  page.setDefaultTimeout(12000)
  page.on('pageerror', (err) => console.error(err.message))
  page.on('request', (r) => {
    if (new URL(r.url()).hostname.endsWith('googleapis.com'))
      throw Error('Unexpected production connection')
  })
  await page.goto(url)
  await page.locator('.welcome').waitFor()
  return page
}
async function signIn(p, email, existing = false) {
  const popped = p.waitForEvent('popup')
  await click(p, 'Google로 로그인')
  const popup = await popped
  await popup.waitForLoadState()
  if (!popup.url().startsWith('http://127.0.0.1:9099/'))
    throw Error('Only use the Auth Emulator for this test')
  if (existing) await popup.getByText(email, { exact: true }).first().click()
  else {
    await popup.getByText('Add new account', { exact: false }).first().click()
    await popup.locator('#email-input').fill(email)
    await popup.locator('#display-name-input').fill(email.split('-')[0])
    await popup.locator('#sign-in').click()
  }
}
async function addNote(p, name) {
  await click(p, '새 노트')
  await p.getByPlaceholder('해야 할 일을 적어 보세요').fill(name)
  await click(p, '저장')
  await p.locator('.cloud-account:not(.busy)').waitFor()
}
const guest = (p) => p.evaluate(() => localStorage.getItem('mas-boards-v1'))
try {
  const pc = await open()
  await pc.screenshot({ path: 'test-output/guest.png' })
  await createFirstBoard(pc)
  await click(pc, '새 노트')
  await pc.getByPlaceholder('해야 할 일을 적어 보세요').fill('기기 원본')
  await click(pc, '저장')
  const before = await guest(pc)
  await click(pc, '내 공간 설정')
  await signIn(pc, alice)
  await pc.locator('.transfer-list').waitFor()
  await pc.screenshot({ path: 'test-output/transfer.png' })
  assert.equal(await pc.getByRole('checkbox').first().isChecked(), false)
  await pc.getByRole('checkbox').first().check()
  await click(pc, '1개 가져오기')
  await pc.locator('.cloud-account:not(.busy)').waitFor()
  await click(pc, '내 공간 설정')
  await click(pc, '배경화면 변경')
  await pc.locator('dialog input[type=file]').setInputFiles('src/bubbles.webp')
  await pc.getByAltText('내 사진 미리보기').waitFor()
  await click(pc, '적용')
  await pc.locator('body[data-wallpaper="custom"]').waitFor()
  console.log('OK opt-in guest copy')
  const mobile = await open(true)
  await signIn(mobile, alice, true)
  await mobile.getByText('기기 원본', { exact: true }).waitFor()
  await mobile.locator('body[data-wallpaper="sky"]').waitFor()
  await addNote(mobile, '모바일에서 작성')
  await pc.getByText('모바일에서 작성', { exact: true }).waitFor()
  await addNote(pc, 'PC에서 작성')
  await mobile.getByText('PC에서 작성', { exact: true }).waitFor()
  await click(mobile, '내 공간 설정')
  await mobile.screenshot({ path: 'test-output/cloud-mobile.png' })
  await click(mobile, '내 공간 설정')
  console.log('OK bidirectional realtime updates')
  await pc.reload()
  await pc.getByText('모바일에서 작성', { exact: true }).waitFor()
  await pc.locator('body[data-wallpaper="custom"]').waitFor()
  assert.equal(await pc.locator('.transfer-list').count(), 0)
  await click(pc, '기기 원본')
  await pc.getByPlaceholder('해야 할 일을 적어 보세요').fill('이전 화면의 수정')
  await addNote(mobile, '새로운 수정')
  await click(pc, '저장')
  await pc.locator('.save-error').getByText('새로고침').waitFor()
  await pc.reload()
  await pc.getByText('새로운 수정', { exact: true }).waitFor()
  console.log('OK stale editor blocked and reload')
  await click(pc, '내 공간 설정')
  await click(pc, '로그아웃')
  await pc.locator('.avatar:not(.cloud-account)').waitFor()
  await pc.locator('body[data-wallpaper="sky"]').waitFor()
  assert.equal(await guest(pc), before)
  assert.equal(await pc.getByText('모바일에서 작성').count(), 0)
  await click(pc, '내 공간 설정')
  await signIn(pc, bob)
  await click(pc, '나중에')
  await pc.locator('.welcome').waitFor()
  await click(pc, '배경화면 변경')
  await pc.getByRole('button', { name: '사진 업로드' }).waitFor()
  await click(pc, '취소')
  assert.equal(await pc.locator('.paper').count(), 0)
  await createFirstBoard(pc)
  await pc.locator('.cloud-account:not(.busy)').waitFor()
  assert.equal(await pc.locator('.paper').count(), 0)
  console.log('OK logout, original guest data and other account isolation')
} catch (error) {
  for (const [i, p] of contexts.entries()) {
    if (!p.isClosed()) {
      await p.screenshot({ path: 'test-output/failure-' + i + '.png' })
      console.log((await p.locator('body').innerText()).slice(-220))
    }
  }
  throw error
} finally {
  await browser.close()
  await server.close()
}
