import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('scratch', { recursive: true })
const base = process.argv[2] || 'http://localhost:4319'
const b = await chromium.launch({ channel: process.platform === 'win32' ? 'chrome' : undefined })
try {
  const page = await b.newPage({ viewport: { width: 1344, height: 840 } })
  page.on('pageerror', (e) => console.error(e))
  const snap = async (name, p = page) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: 'scratch/' + name + '.jpg', quality: 93 })
  }
  const click = async (sel) => page.locator(sel).click()
  const check = async (message) =>
    page.locator('#decision').getByText(message, { exact: false }).waitFor({ timeout: 45000 })
  await page.goto(base)
  await check('Ready')
  await page.frameLocator('iframe').getByRole('button').waitFor()
  await snap('home')
  const link = await page.locator('#open').getAttribute('href')
  const phone = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await phone.goto(base)
  await phone.locator('#decision a').waitFor()
  await phone.frameLocator('iframe').getByRole('button').waitFor()
  await snap('mobile', phone)
  assert(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const audience = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const audienceCheck = async (id) => {
    const resp = await audience.goto(link)
    assert.equal(resp.headers()['x-understudy-release'], id)
    await audience.getByRole('button').tap()
    await audience.getByText('Welcome home.').waitFor()
    await snap('stage' + id, audience)
  }
  await audienceCheck('01')
  await click('#run')
  await check('Held 02')
  await snap('held')
  await click('#decision a')
  await snap('trace')
  await click('.device:nth-child(2) button')
  await snap('ribbon')
  await click('#close')
  const file = page.waitForEvent('download')
  await page.getByText('Save repaired HTML', { exact: false }).click()
  const proposal = await file
  await proposal.saveAs('scratch/proposal.html')
  await audience.goto(new URL('../scratch/proposal.html', import.meta.url).href)
  await audience.getByRole('button').tap()
  await audience.getByText('Welcome home.').waitFor()
  await snap('repaired', audience)
  await click('#inspect')
  await snap('fix')
  await click('#close')
  await audienceCheck('01')
  await page.evaluate(() => window.scrollTo(0, 0))
  await click('[data-id="04"]')
  await click('#run')
  await check('04 is live')
  await page.frameLocator('iframe').getByRole('button').click()
  await page.frameLocator('iframe').getByText('Welcome home.').waitFor()
  await snap('aurora')
  await audienceCheck('04')
  await click('[data-id="03"]')
  await click('#run')
  await check('Held 03')
  await snap('switch')
  await page.reload()
  await check('04 stays live')
  assert.equal(await page.locator('#open').getAttribute('href'), link)
  await audienceCheck('04')
  await phone.reload()
  await phone.locator('#decision a').waitFor()
  assert.match(await phone.innerText('#live'), /01/)
  await click('#qr')
  await page.locator('dialog img').waitFor()
  await snap('qr')
  await click('#close')
  await click('[data-id="02"]')
  await click('#challenge summary')
  await click('#shuffle')
  const chosen = Number(await page.inputValue('#widthControl'))
  assert.notEqual(chosen, 512)
  await click('#run')
  await check('Held 02')
  assert((await page.innerText('#decision')).includes(chosen + 'px'))
  assert.equal(await page.locator('.device').count(), 3)
  await click('#decision a')
  await snap('custom')
  await click('#approve')
  await snap('compare')
  const expectedHash = await page
    .locator('a[href*="/proposal/"]')
    .getAttribute('href')
    .then((s) => s.split('/').pop())
  await click('#publishRepair')
  await check('02R is live')
  await audienceCheck('02R')
  await click('[data-id="05"]')
  await click('#run')
  await check('Held 05')
  assert.equal(await page.locator('.device .pass').count(), 3)
  assert.equal(await page.locator('.recall .bad').count(), 1)
  await click('#decision a')
  await snap('memory')
  await audienceCheck('02R')
  const { createHash } = await import('node:crypto')
  assert.equal(
    createHash('sha256')
      .update(await (await page.request.get(link)).body())
      .digest('hex'),
    expectedHash,
  )
  await page.reload()
  await check('02R stays live')
  await click('[data-id="03"]')
  await click('#run')
  await check('02R stays live')
  await audienceCheck('02R')
  await click('#reset')
  await check('01 is live')
  await audienceCheck('01')
  assert.equal(await page.locator('#open').getAttribute('href'), link)
  console.log(
    'Measured ' +
      chosen +
      'px, approved exact digest, reloaded, preserved repair on failure and restored 01',
  )
  console.log(
    'Passed',
    base,
    '01 → held 02 → live 04 → held 03 → persistent 04. Separate phone session stayed at 01.',
  )
} finally {
  await b.close()
}
