import assert from 'node:assert/strict'

export async function checkWallpaper(page, { welcome = false, capture = false } = {}) {
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const open = async () => {
    if (!welcome) await click('내 공간 설정')
    await click('배경화면 변경')
  }
  const check = async (choice) => {
    await page.locator('body[data-wallpaper="' + choice + '"]').waitFor()
    return page.evaluate(async () => {
      const style = getComputedStyle(document.body, '::before')
      const url = style.backgroundImage.match(/url\("(.+?)"\)/)[1]
      const image = new Image()
      image.src = url
      await image.decode()
      return [image.naturalWidth, image.naturalHeight, style.backgroundSize.split(', ').at(-1)]
    })
  }
  const shot = async (name) => {
    if (capture) await page.screenshot({ path: 'test-output/wallpaper-' + name + '.png' })
  }
  const upload = async (button, file) => {
    const chooser = page.waitForEvent('filechooser')
    await click(button)
    await (await chooser).setFiles(file)
  }

  const size = [3840, 2160, 'cover']
  assert.deepEqual(await check('sky'), size)
  await open()
  await click('비눗방울')
  await page.getByAltText('비눗방울 미리보기').evaluate((img) => img.decode())
  await shot('picker')
  await click('적용')
  await check('bubbles')
  await page.reload()
  assert.deepEqual(await check('bubbles'), size)
  await shot('bubbles')
  const photo = await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 400 } })
  await open()
  await upload('사진 업로드', {
    name: 'bad.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('bad'),
  })
  await page.getByRole('alert').filter({ hasText: '사진을 열 수 없습니다.' }).waitFor()
  await upload('사진 업로드', 'src/sky.webp')
  await page.getByAltText('내 사진 미리보기').evaluate((img) => img.decode())
  await click('취소')
  await check('bubbles')
  await open()
  await upload('사진 업로드', 'src/bubbles.webp')
  await upload('사진 교체', { name: 'photo.png', mimeType: 'image/png', buffer: photo })
  await click('적용')
  await check('custom')
  await page.reload()
  assert.deepEqual(await check('custom'), [300, 400, 'cover'])
  await shot('photo')
  await open()
  await click('비눗방울')
  await click('적용')
  await check('bubbles')
  await page.reload()
  await open()
  await click('내 사진')
  await shot('stored')
  await click('사진 삭제')
  await click('적용')
  await check('sky')
  await page.reload()
  await open()
  await page.getByRole('button', { name: '사진 업로드' }).waitFor()
  await click('취소')
  console.log('OK wallpaper resolution, preview, cancellation, upload, storage and deletion')
}
