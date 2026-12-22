import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
import { importFixture } from './fixture.mjs'
import { walkthrough } from './onboarding.mjs'
process.env.MAS_DATA_DIR = 'test-output/preview-' + Date.now()
const { makeServer } = await import('../server.mjs')
mkdirSync('test-output', { recursive: true })
const server = makeServer().listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ channel: process.env.MAS_BROWSER || 'chrome' })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('pageerror', console.error)
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.setViewportSize({ width: 320, height: 650 })
  await page.locator('.welcome').waitFor()
  await page.screenshot({ path: 'test-output/welcome-narrow.png' })
  await walkthrough(page, { capture: 'narrow' })
  await page.reload()
  await importFixture(page)
  await page.waitForSelector('.paper', { timeout: 5000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(Array.from(document.images, (img) => img.decode()))
  })
  for (const [width, height] of [
    [1440, 960],
    [1280, 800],
    [1112, 768],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 650],
  ]) {
    await page.setViewportSize({ width, height })
    const layout = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth > innerWidth
      const clipped = Array.from(
        document.querySelectorAll('.col-head h2,.paper-foot,.title-group,h1'),
      )
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.textContent)
      const zoom = document.querySelector('.zoom').getBoundingClientRect()
      const overlaps = Array.from(document.querySelectorAll('.paper')).some(
        (el) => zoom.width > 0 && el.getBoundingClientRect().bottom > zoom.top,
      )
      return { wide, clipped, overlaps }
    })
    await page.screenshot({ path: 'test-output/' + width + '.png' })
    assert.deepEqual(
      layout,
      { wide: false, clipped: [], overlaps: false },
      'Layout at ' + width + 'px ' + JSON.stringify(layout),
    )
  }
  await page.setViewportSize({ width: 1366, height: 840 })
  await page.getByText('연간 일정', { exact: true }).click()
  const current = page.locator('nav [aria-current]')
  await current.hover()
  assert.equal(
    await current.evaluate((el) => {
      const indicator = getComputedStyle(el.parentElement, '::before')
      const x = parseFloat(indicator.left) + new DOMMatrix(indicator.transform).m41
      return (
        indicator.backgroundImage !== 'none' &&
        Math.abs(x - el.offsetLeft) < 1 &&
        Math.abs(parseFloat(indicator.width) - el.offsetWidth) < 1
      )
    }),
    true,
  )
  assert.equal(
    await page.locator('.year').evaluate((el) => getComputedStyle(el).animationName),
    'none',
  )
  await page.screenshot({ path: 'test-output/year.png' })
  await page.getByText('완료함', { exact: true }).click()
  await page.screenshot({ path: 'test-output/archive.png' })
  console.log('OK responsive board and selected tabs')
} finally {
  await browser.close()
  server.close()
}
