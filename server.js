import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFileSync, existsSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import QRCode from 'qrcode'
import { rehearse, verify, fetchBuild, hash, source, catalog, journey, patchCopy } from './agent.js'

const dir = 'state/'
mkdirSync(dir, { recursive: true })
const port = Number(process.env.PORT || 8080)
const home = process.env.ORIGIN || 'http://localhost:' + port
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const load = (p) => (existsSync(dir + p) ? JSON.parse(readFileSync(dir + p)) : null)
function write(p, v) {
  const tmp = dir + randomUUID()
  writeFileSync(tmp, JSON.stringify(v))
  renameSync(tmp, dir + p)
}
async function acquire(id) {
  const html = await fetchBuild(id)
  write(catalog[id].sha, html)
  return html
}
function cached(id) {
  const html = load(catalog[id].sha)
  verify(id, html)
  return html
}
const signature = hash(JSON.stringify([catalog, journey, source]))
let first = load('first')
if (first?.signature !== signature) {
  const report = await rehearse('01', await acquire('01'))
  if (!report.pass) throw Error('First release failed')
  first = { signature, live: '01', report, history: [] }
  write('first', first)
}
cached('01')
const getShow = (key) => {
  const entry = load(key)
  return entry?.signature === signature ? entry : first
}
const staticFiles = {
  '/': 'index.html',
  '/app.js': 'app.js',
  '/style.css': 'style.css',
  '/sans.woff2': 'sans.woff2',
  '/mono.woff2': 'mono.woff2',
  '/italic.woff2': 'italic.woff2',
  '/mark.svg': 'mark.svg',
}
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
}
let running = 0
const active = new Set()
const events = []
createServer(async (req, res) => {
  const send = (type, data, status = 200) => {
    res.writeHead(status, { 'Content-Type': type })
    res.end(data)
  }
  const json = (data, status) => send('application/json', JSON.stringify(data), status)
  const url = new URL(req.url, 'http://localhost')
  const path = url.pathname
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  try {
    if (Object.hasOwn(staticFiles, path)) {
      const name = staticFiles[path]
      return send(types[name.split('.').pop()], readFileSync('public/' + name))
    }
    const [, route, key, id] = path.split('/')
    if (path === '/health') return json({ source, baseline: first.report.pass })
    if (route === 'stage' && /^[a-f0-9]{64}$/.test(key)) {
      const live = getShow(key).live
      res.setHeader(
        'Content-Security-Policy',
        "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:",
      )
      res.setHeader('X-Understudy-Release', live)
      if (id === 'save')
        res.setHeader('Content-Disposition', 'attachment; filename="snowglobe-' + live + '.html"')
      return send(types.html, cached(live))
    }
    if (!uuid.test(key) || !['show', 'run', 'proposal'].includes(route))
      return json({ error: 'Unknown route' }, 404)
    const code = hash(key)
    const show = getShow(code)
    if (route === 'proposal') {
      const { repair, id: build } = show.report
      if (!repair || repair.sha !== id) return json({ error: 'Rehearse this release again' }, 404)
      const copy = patchCopy(cached(build), repair.css)
      if (hash(copy) !== repair.sha) throw Error('Stale repair')
      res.setHeader('Content-Disposition', 'attachment; filename="snowglobe-proposal.html"')
      return send('application/octet-stream', copy)
    }
    if (route === 'show') {
      const link = home + '/stage/' + code
      return json({
        ...show,
        link,
        catalog,
        qr: await QRCode.toDataURL(link, { margin: 1, width: 180 }),
      })
    }
    if (req.method !== 'POST' || !Object.hasOwn(catalog, id) || req.headers['x-rehearse'] !== '1')
      return json({ error: 'Choose a release' }, 400)
    while (events.length && Date.now() - events[0] > 60000) events.shift()
    if (active.has(code) || running >= 3 || events.length >= 20)
      return json({ error: 'Stage busy. Try again shortly.' }, 429)
    active.add(code)
    running++
    events.push(Date.now())
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'X-Accel-Buffering': 'no' })
    const push = (data) => res.write(JSON.stringify(data) + '\n')
    const log = (message) => push({ message })
    try {
      log(source + ' · Fetching release ' + id)
      const html = await acquire(id)
      log('Digest verified · Opening two browser contexts')
      const report = await rehearse(id, html, log)
      let live = show.live
      if (report.pass) {
        live = id
        log('Both journeys passed · Switching the audience link')
      } else {
        log('Holding candidate · Rechecking saved release ' + live)
        const fallback = await rehearse(live, cached(live))
        report.fallback = { id: live, pass: fallback.pass, at: fallback.at, ms: fallback.ms }
        if (!fallback.pass) throw Error('Saved release needs attention')
      }
      const history = [
        { id, at: report.at, pass: report.pass, live, ms: report.ms },
        ...show.history,
      ].slice(0, 8)
      write(code, { signature, report, live, history })
      push({ done: true })
    } catch (e) {
      console.error(e.message)
      push({ error: 'Could not verify the release. The audience link is unchanged.' })
    } finally {
      active.delete(code)
      running--
      res.end()
    }
  } catch (e) {
    console.error(e.message)
    if (!res.headersSent) json({ error: 'Show unavailable' }, 500)
    else res.end()
  }
}).listen(port, process.env.ORIGIN ? '0.0.0.0' : '127.0.0.1', () => console.log('Ready at ' + home))
