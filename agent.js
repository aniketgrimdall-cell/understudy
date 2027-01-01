import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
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
    const { stdout } = await promisify(execFile)(
      'sprite-env',
      ['connectors', 'find', process.env.WING],
      { timeout: 5000 },
    )
    const { connector, match } = JSON.parse(stdout)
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
export const targets = [1280, 390, 768]
export function updateMemory(edge, remembered = []) {
  const observations = edge
    ? [edge.low, edge.high, ...(edge.lower ? [edge.lower.low, edge.lower.high] : [])]
    : []
  return [...new Set([...observations, ...remembered])].slice(0, 8)
}
export const device = { 1280: 'Desktop', 390: 'Phone', 768: 'Tablet' }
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
async function probe(browser, html, width, save = true, script = journey, touch = width !== 1280) {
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
    const cssWidth = await page.evaluate(() => window.innerWidth)
    let step,
      reason = '',
      blocked = '',
      after
    let completed = 0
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
      const expected = page.getByText(action.expect, { exact: true }).filter({ visible: true })
      // An already-visible label is not evidence of a successful action.
      if (await expected.count()) {
        reason = 'already visible'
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
        await expected.first().waitFor({ state: 'visible', timeout: 1400 })
      } catch {
        reason = 'no change'
        break
      }
      completed++
      if (save && !after) after = await page.screenshot({ type: 'jpeg', quality: 78 })
    }
    const shot =
      save || (save === null && reason)
        ? reason
          ? await page.screenshot({ type: 'jpeg', quality: 78 })
          : after
        : null
    return {
      width,
      cssWidth,
      touch,
      completed,
      ok: !reason,
      reason,
      blocked,
      step,
      shot: shot?.toString('base64'),
    }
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
  const phone = results.find((x) => !x.ok)
  if (
    !edge ||
    phone?.reason !== 'covered' ||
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
    const widths = [
      ...new Set([
        ...targets,
        edge.low,
        edge.high,
        ...(edge.lower ? [edge.lower.low, edge.lower.high] : []),
      ]),
    ]
    const checks = []
    for (const width of widths) {
      const trial = await probe(browser, copy, width, width === phone.width, script)
      if (!trial.ok) break
      checks.push(trial)
    }
    if (checks.length === widths.length)
      return {
        css,
        widths,
        width: phone.width,
        sha: hash(copy),
        shot: checks.find((x) => x.width === phone.width).shot,
      }
  }
}
export async function rehearse(id, html, log = () => {}, script = journey, remembered = []) {
  if (
    !Array.isArray(script?.steps) ||
    !script.steps.length ||
    script.steps.some(
      (s) =>
        typeof s?.button !== 'string' ||
        !s.button.trim() ||
        typeof s.expect !== 'string' ||
        !s.expect.trim(),
    )
  )
    throw Error('Specify a button and a new visible result for each step')
  const start = Date.now()
  const browser = await startBrowser()
  try {
    const results = await Promise.all(
      targets.map(async (width) => {
        const r = await probe(browser, html, width, true, script)
        log(device[width] + ' · ' + width + 'px · ' + (r.ok ? 'Completed' : r.reason))
        return r
      }),
    )
    let edge
    const [desktop, phone, tablet] = results
    // Hold input mode and viewport height fixed while searching. Otherwise
    // a touch-only failure can look exactly like a CSS breakpoint.
    if (desktop.ok && (!phone.ok || !tablet.ok) && results.every((r) => r.width === r.cssWidth)) {
      const failsAt = tablet.ok ? phone.width : tablet.width
      const passesAt = tablet.ok ? tablet.width : desktop.width
      const passes = async (width) => {
        const { ok, cssWidth } = await probe(browser, html, width, false, script, true)
        if (cssWidth !== width) throw Error('Inconsistent CSS viewport')
        log(width + 'px · ' + (ok ? 'Passed' : 'Failed'))
        return ok
      }
      if (tablet.ok || (await passes(desktop.width))) {
        log('Narrowing the failure on touch screens…')
        edge = await boundary(failsAt, passesAt, passes)
        if (phone.ok) {
          const lower = await boundary(phone.width, tablet.width, async (w) => !(await passes(w)))
          lower.probes = lower.probes.map(({ w, ok }) => ({ w, ok: !ok }))
          edge.lower = lower
        }
      }
    }
    // Revisit past trouble spots even if today's three standard screens work.
    // Do not diagnose a remembered-only failure as a phone regression.
    const replays = []
    if (promote(results)) {
      for (const width of [...new Set(remembered)]) {
        if (!Number.isInteger(width) || width < 390 || width > 1280 || targets.includes(width))
          continue
        const check = await probe(browser, html, width, null, script, true)
        replays.push(check)
        log('Remembered ' + width + 'px · ' + (check.ok ? 'Passed' : check.reason))
      }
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
      replays,
      memory: updateMemory(edge, remembered),
      steps: script.steps,
      edge,
      repair,
      pass: promote([...results, ...replays]),
    }
  } finally {
    await browser.close()
  }
}
