import assert from 'node:assert/strict'

export async function createFirstBoard(page) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const name = page.getByLabel('이름', { exact: true })
  await click('첫 보드 만들기')
  await name.fill('내 보드')
  await click('다음')
  await name.fill('내 카테고리')
  await click('저장')
  await page.getByRole('heading', { name: '내 카테고리', exact: true }).waitFor()
  assert.equal(await page.locator('.paper').count(), 0)
  assert.equal(await page.locator('.column').count(), 1)
}

export async function walkthrough(page, { capture, stopEarly } = {}) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const snapshot = () =>
    page.evaluate(() => [localStorage.getItem('mas-boards-v1'), localStorage.getItem('mas-active')])
  const check = async (stage) => {
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      stage,
    )
    if (capture) await page.screenshot({ path: 'test-output/' + capture + '-' + stage + '.png' })
  }
  const before = await snapshot()
  await click('튜토리얼 시작')
  await click('‘취업 준비’ 입력')
  await check('board')
  await click('다음')
  await click('‘자격증’ 입력')
  await click('민트')
  await check('category')
  await click('저장')
  await check('note')
  await click('새 노트')
  await click('‘필기시험 접수’ 입력')
  await check('editor')
  await click('저장')
  await check('calendar')
  assert.deepEqual(await snapshot(), before)
  if (stopEarly) {
    await click('연습 종료')
  } else {
    await click('연간 일정')
    await page.locator('table .event').getByText('필기시험 접수').waitFor()
    await check('return')
    await click('보드')
    await check('complete')
    await click('필기시험 접수 완료')
    await click('완료함')
    await page.locator('.done').waitFor()
    await check('archive')
    await click('연습 데이터 지우고 마치기')
    await page.getByRole('heading', { name: '이제 실제로 사용해 볼까요?' }).waitFor()
    await check('finished')
  }
  assert.equal(await page.locator('.practice').count(), 0)
  assert.deepEqual(await snapshot(), before)
}
