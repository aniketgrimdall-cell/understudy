import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import journey from './journey.json' with { type: 'json' }
import catalog from './manifest.json' with { type: 'json' }
export { catalog, journey }
export const hash = (str) => createHash('sha256').update(str).digest('hex')
export const source = process.env.WING ? 'Sprites connector' : 'Local files'

export async function fetchBuild(id) {
  if (!Object.hasOwn(catalog, id)) throw Error('Unknown candidate')
  let html
  if (process.env.WING) {
    const { connector, match } = JSON.parse(
      execFileSync('sprite-env', ['connectors', 'find', process.env.WING], { timeout: 5000 }),
    )
    if (
      match !== 'connected' ||
      connector.provider !== 'custom_api' ||
      connector.display_name !== process.env.WING
    )
      throw Error('Check the Wing connector policy')
    const r = await fetch(connector.gateway_base_url + '/api/build?id=' + encodeURIComponent(id), {
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    })
    if (!r.ok) throw Error('Release desk returned ' + r.status)
    const data = await r.json()
    if (data.id !== id) throw Error('Wrong release')
    html = data.html
  } else html = JSON.parse(readFileSync('desk/api/bundles.json'))[id]
  verify(id, html)
  return html
}
export function verify(id, html) {
  if (typeof html !== 'string' || catalog[id]?.sha !== hash(html))
    throw Error('Unrecognized build digest')
}
export const targets = [1280, 390]
export function promote(results) {
  return (
    targets.every((w) => results.some((r) => r.width === w && r.ok)) && results.every((r) => r.ok)
  )
}
export async function boundary(low, high, passes) {
  const probes = []
  while (high - low > 1) {
    const w = Math.floor((low + high) / 2)
    const ok = await passes(w)
    probes.push({ w, ok })
    if (ok) high = w
    else low = w
  }
  return { low, high, probes }
}
export async function startBrowser() {
  return chromium.launch({
    channel: process.platform === 'win32' ? 'chrome' : undefined,
    timeout: 15000,
  })
}
async function probe(browser, html, width, save = true, script = journey) {
  const touch = width < 700
  const page = await browser.newPage({
    viewport: { width, height: touch ? 844 : 800 },
    hasTouch: touch,
    isMobile: touch,
    offline: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  })
  try {
    await page.route('**/*', (r) => r.abort())
    page.setDefaultTimeout(2300)
    await page.setContent(html, { waitUntil: 'domcontentloaded' })
    let step,
      reason = '',
      blocked = '',
      after
    for (const action of script.steps) {
      step = action
      const button = page.getByRole('button', { name: action.button, exact: true })
      if ((await button.count()) !== 1 || !(await button.isVisible())) {
        reason = 'missing'
        break
      }
      await button.scrollIntoViewIfNeeded()
      blocked = await button.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        return el.contains(hit)
          ? ''
          : (hit?.className || hit?.localName || 'outside viewport').toString().slice(0, 60)
      })
      if (blocked) {
        reason = 'covered'
        break
      }
      if (!(await button.isEnabled())) {
        reason = 'disabled'
        break
      }
      try {
        if (touch) await button.tap()
        else await button.click()
      } catch {
        reason = 'unreachable'
        break
      }
      try {
        await page
          .getByText(action.expect, { exact: true })
          .waitFor({ state: 'visible', timeout: 950 })
      } catch {
        reason = 'no change'
        break
      }
      if (save && !after) after = await page.screenshot({ type: 'jpeg', quality: 78 })
    }
    const shot = save
      ? reason
        ? await page.screenshot({ type: 'jpeg', quality: 78 })
        : after
      : null
    return { width, ok: !reason, reason, blocked, step, shot: shot?.toString('base64') }
  } finally {
    await page.close()
  }
}

// Only try layout changes to an owner-designated decorative element.
// Never change an interaction, fake a result, or promote a repair automatically.
export function patchCopy(html, css) {
  return html.replace('</head>', '<style>' + css + '</style></head>')
}
async function suggest(browser, html, script, results, edge, log) {
  const phone = results[1]
  if (
    !edge ||
    phone.reason !== 'covered' ||
    !script.decorations?.includes(phone.blocked) ||
    !/^[a-zA-Z][\w-]*$/.test(phone.blocked) ||
    !html.includes('</head>')
  )
    return
  const selector = '.' + phone.blocked
  for (const rule of ['position: static; margin: 8px auto 0; transform: none;', 'display: none;']) {
    log('Testing a layout repair on a copy…')
    const css = '@media (max-width: ' + edge.low + 'px) { ' + selector + ' { ' + rule + ' } }'
    const copy = patchCopy(html, css)
    const widths = [...new Set([...targets, edge.low, edge.high])]
    const checks = []
    for (const width of widths) {
      const trial = await probe(browser, copy, width, width === 390, script)
      if (!trial.ok) break
      checks.push(trial)
    }
    if (checks.length === widths.length)
      return { css, widths, sha: hash(copy), shot: checks.find((x) => x.width === 390).shot }
  }
}
export async function rehearse(id, html, log = () => {}, script = journey) {
  const start = Date.now()
  const browser = await startBrowser()
  try {
    const results = await Promise.all(
      targets.map(async (width) => {
        const r = await probe(browser, html, width, true, script)
        log(
          (width === 390 ? 'Phone' : 'Desktop') +
            ' · ' +
            width +
            'px · ' +
            (r.ok ? 'Completed' : r.reason),
        )
        return r
      }),
    )
    let edge
    if (results[0].ok && !results[1].ok) {
      log('Tracing the failure between 390 and 1280 px…')
      edge = await boundary(390, 1280, async (width) => {
        const { ok } = await probe(browser, html, width, false, script)
        log(width + 'px · ' + (ok ? 'Passed' : 'Failed'))
        return ok
      })
    }
    const repair = await suggest(browser, html, script, results, edge, log)
    return {
      id,
      sha: hash(html),
      browser: browser.version(),
      at: new Date().toISOString(),
      ms: Date.now() - start,
      source,
      results,
      edge,
      repair,
      pass: promote(results),
    }
  } finally {
    await browser.close()
  }
}
