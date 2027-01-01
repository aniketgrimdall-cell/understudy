// Record a real hosted run, with a high-contrast pointer for viewers.
import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const size = { width: 1344, height: 840 }
  const page = await b.newPage({ viewport: size, recordVideo: { dir: 'scratch', size } })
  const start = Date.now()
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(ms, 0)))
  const base = process.argv[2]
  await page.goto(base)
  await page.frameLocator('iframe').getByRole('button').waitFor()
  await page.locator('#run:enabled').waitFor()
  await page.evaluate(() => {
    const pointer = document.createElement('div')
    pointer.id = 'pointer'
    pointer.style.cssText =
      'position:fixed;z-index:9999;pointer-events:none;width:24px;height:24px;border-radius:50%;background:#fe5d2b;box-shadow:0 0 0 8px #ff713c5c;border:3px solid white;top:0;left:0;transition:transform .55s ease;transform:translate(-50px,-50px)'
    document.body.appendChild(pointer)
  })
  const origin = Date.now()
  const cue = (sec) => wait(sec * 1000 - Date.now() + origin)
  const point = async (loc, click = false) => {
    if (typeof loc === 'string') loc = page.locator(loc)
    const rect = await loc.boundingBox()
    if (!rect) throw Error('Element missing')
    await page.evaluate(
      ({ x, y, width, height }) =>
        (document.getElementById('pointer').style.transform =
          'translate(' + (x + width * 0.7 - 12) + 'px,' + (y + height * 0.5 - 12) + 'px)'),
      rect,
    )
    await wait(680)
    if (click) await loc.click()
  }
  const stage = page.frameLocator('iframe').getByRole('button')
  await point('#copy')
  await cue(3.1)
  await point('#qr', true)
  await cue(5)
  await page.keyboard.press('Escape')
  await point(stage, true)
  await cue(8.7)
  await point('.choice[data-id="02"]')
  await cue(10.8)
  await point('#how', true)
  await cue(17.6)
  await page.keyboard.press('Escape')
  await point('#run', true)
  await page.getByText('Held 02', { exact: false }).waitFor({ timeout: 35000 })
  console.log('Held at', Date.now() - origin)
  await cue(24.5)
  await point('#decision a', true)
  await cue(26)
  await point('.device:nth-child(1) b:first-child')
  await cue(29)
  await point('.device:nth-child(2) button', true)
  await cue(34.5)
  await page.keyboard.press('Escape')
  await point('.trace b')
  await cue(37)
  await point('.probes span:nth-last-child(2)')
  await cue(40.1)
  await point('.probes span:last-child')
  await cue(42)
  await point('#inspect', true)
  await cue(45.8)
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  await cue(47)
  await point('#live')
  await cue(49.9)
  await point('.choice[data-id="04"]', true)
  await cue(52)
  await point('#run', true)
  await page.getByText('04 is live', { exact: false }).waitFor({ timeout: 30000 })
  console.log('Live at', Date.now() - origin)
  await cue(55.7)
  await point('#live')
  await cue(57)
  await point('#open')
  await cue(59.3)
  await point(stage, true)
  await cue(63)
  await point('#copy')
  await cue(67)
  await page.close()
  await page.video().saveAs('scratch/take.webm')
  fs.writeFileSync(
    'scratch/timing.json',
    JSON.stringify({ start: (origin - start) / 1000, elapsed: (Date.now() - start) / 1000 }),
  )
} finally {
  await b.close()
}
