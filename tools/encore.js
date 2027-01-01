// Capture a real, uncut hosted rehearsal. Record the timestamps of actual
// decisions so slow wakes and different network speeds still match captions.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('scratch', { recursive: true })
const b = await chromium.launch({ channel: process.platform === 'win32' ? 'chrome' : undefined })
try {
  const size = { width: 1344, height: 940 }
  const page = await b.newPage({ viewport: size, recordVideo: { dir: 'scratch', size } })
  const start = Date.now()
  const captions = []
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const caption = (text) => captions.push({ text, at: (Date.now() - start) / 1000 })
  const click = async (selector) => {
    const el = page.locator(selector)
    await el.scrollIntoViewIfNeeded()
    await el.hover()
    await el.evaluate((e) =>
      e.animate(
        [
          { outline: '4px solid #ff7240', outlineOffset: '4px' },
          { outline: '4px solid #ff724000', outlineOffset: '11px' },
        ],
        { duration: 800 },
      ),
    )
    await wait(430)
    await el.click()
  }
  const decision = (message) =>
    page.locator('#decision').getByText(message, { exact: false }).waitFor({ timeout: 60000 })
  await page.goto(process.argv[2])
  await decision('Ready')
  await page.frameLocator('iframe').getByRole('button').waitFor()
  const link = await page.locator('#open').getAttribute('href')
  caption('What if a bug comes back at just one screen width?')
  await wait(2200)
  await click('#challenge summary')
  await page.locator('#widthControl').fill('627')
  await wait(700)
  caption('I set the ribbon to cover the button up to 627 px.')
  await wait(2300)
  await click('#challenge summary')
  await click('#run')
  caption('On Fly Sprites, Understudy fetches the build and tries real taps.')
  await decision('Held 02')
  await wait(700)
  await click('#decision a')
  caption('The phone failed. Desktop and tablet passed.')
  await wait(2900)
  caption('The agent narrowed it down to 627 and 628 px.')
  await wait(2800)
  await click('#approve')
  caption('On a copy, it moved the ribbon and tested the fix.')
  await wait(3300)
  caption('I approve the repair. It gets one more rehearsal.')
  await click('#publishRepair')
  await decision('02R is live')
  await page.evaluate(() => window.scrollTo({ top: 125, behavior: 'smooth' }))
  caption('Release 02R now serves the same audience link.')
  await wait(2400)
  await click('[data-id="05"]')
  caption('Now the bug exists ONLY at 627 px.')
  await wait(2300)
  await click('#run')
  await decision('Held 05')
  await click('#decision a')
  caption('All three standard checks passed. Would you ship it?')
  await wait(2600)
  caption('Understudy remembered 627 px. That tap failed.')
  await wait(1500)
  await click('#enlargeReplay')
  await wait(2600)
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#open').getAttribute('href'), link)
  assert.equal((await page.request.get(link)).headers()['x-understudy-release'], '02R')
  caption('The audience still has the working repair. Same link.')
  await wait(3000)
  caption('')
  await page.close()
  await page.video().saveAs('scratch/encore.webm')
  writeFileSync('scratch/encore.json', JSON.stringify(captions, null, 2))
  console.log(captions)
} finally {
  await b.close()
}
