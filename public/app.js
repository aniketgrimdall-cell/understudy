const $ = (id) => document.getElementById(id)
const html = (id, value) => ($(id).innerHTML = value)
const dialog = document.querySelector('dialog')
const modal = (body) => {
  html('modal', body)
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
$('how').onclick = () =>
  modal(`<h2>One link, two stages.</h2>
<p>Each visitor gets a separate show. Open your audience link in another tab. It starts with a working snow globe. Tap <b>Light the cabin</b> and make another wish.</p>
<p>Backstage, try Gift ribbon. The agent on a Fly Sprite fetches a candidate through a Custom API connector. It checks the file against a pinned digest and runs the same journey at two screen sizes in fresh, offline Chromium contexts.</p>
<p>A failure keeps your link on its last working version. If only the phone fails, the agent looks for the boundary. Now try Northern lights and refresh the same link.</p>
<p>These are curated builds. The <a href="https://github.com/aniketgrimdall-cell/understudy" target="_blank" rel="noopener">owner CLI ↗</a> accepts your own HTML and button sequence.</p>`)
const key = (localStorage.understudy ||= crypto.randomUUID())
let selected = '02',
  state,
  busy = false
const hints = {
  '02': 'Adds a holiday banner',
  '03': 'Rewires the cabin lights',
  '04': 'Adds an aurora to the night sky',
}
function choices() {
  html(
    'choices',
    Object.keys(hints)
      .map(
        (id) =>
          `<button class="choice" aria-pressed="${selected === id}" data-id="${id}" ${busy ? 'disabled' : ''}><span class="num">${id}</span><span>${state.catalog[id].title}<small>${hints[id]}</small></span><span></span></button>`,
      )
      .join(''),
  )
  document.querySelectorAll('.choice').forEach(
    (b) =>
      (b.onclick = () => {
        selected = b.dataset.id
        choices()
        document.querySelector('[data-id="' + selected + '"]').focus({ preventScroll: true })
      }),
  )
  $('run').disabled = busy
  html(
    'run',
    busy
      ? '<span>Rehearsing ' + selected + '…</span><span class="spin">✦</span>'
      : '<span>Rehearse release ' + selected + '</span><span>→</span>',
  )
}
const image = (r) =>
  '<img alt="Chromium capture at ' + r.width + 'px" src="data:image/jpeg;base64,' + r.shot + '">'
const when = (t) => new Date(t).toLocaleTimeString('en-GB')
function describe(r) {
  if (r.ok) return 'Lit the cabin and made another wish.'
  if (r.reason === 'covered')
    return (
      'The ' +
      (r.blocked === 'ribbon' ? 'holiday ribbon' : 'overlay') +
      ' intercepted “' +
      r.step.button +
      '”.'
    )
  if (r.reason === 'no change')
    return 'Pressed “' + r.step.button + '”. Never saw “' + r.step.expect + '”'
  return 'The button was ' + r.reason + '.'
}
function render(next) {
  const changed = next.live !== state?.live
  state = next
  const { live, report: r, history, link, qr } = state
  $('live').textContent = ' / ' + live + ' · ' + state.catalog[live].title
  $('open').href = link
  $('save').href = link + '/save'
  if (changed) $('preview').src = link
  $('audience').textContent =
    new URL(link).host + '/stage/' + new URL(link).pathname.split('/').pop().slice(0, 6) + '…'
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(link)
      $('copy').textContent = 'Copied ✓'
      setTimeout(() => ($('copy').textContent = 'Copy link'), 1600)
    } catch {
      modal('<h2>Audience link</h2><p style="overflow-wrap:anywhere">' + link + '</p>')
    }
  }
  $('qr').onclick = () =>
    modal(
      '<h2>Scan to watch</h2><p>Same audience link, even when a new release takes the stage.</p><img alt="QR code for the live build" src="' +
        qr +
        '">',
    )
  const initial = history.length === 0
  const title = initial
    ? 'Ready for opening night'
    : r.pass
      ? 'Release ' + live + ' is live'
      : 'Held ' + r.id + ' · ' + live + ' stays live'
  const note = initial
    ? 'Try Gift ribbon first. I’ll check that the audience can light the cabin and reset the scene.'
    : r.pass
      ? 'Both screens passed. Open the same link and light the cabin to see the aurora.'
      : (r.edge
          ? 'The ribbon blocks the button at ' +
            r.edge.low +
            'px. It works at ' +
            r.edge.high +
            'px.'
          : 'The switch did nothing on either screen.') +
        ' I rechecked ' +
        live +
        '.'
  html(
    'decision',
    '<div class="result ' +
      (r.pass ? '' : 'hold') +
      '">' +
      (r.pass ? '✓' : '↶') +
      ' ' +
      title +
      '</div><p>' +
      note +
      '</p><a href="#proof">' +
      (r.repair
        ? 'Inspect the failure and tested repair ↓'
        : 'Inspect ' + r.id + ' in Chromium ↓') +
      '</a>',
  )
  $('via').textContent = r.source + ' / ' + when(r.at)
  html(
    'detail',
    `<div class="devices">${r.results.map((x, i) => `<article class="device"><div class="between"><b>${i ? 'PHONE' : 'DESKTOP'} / ${x.width} PX</b><b class="${x.ok ? 'pass' : 'red'}">${x.ok ? '✓ PASSED' : '× FAILED'}</b></div><button aria-label="Enlarge ${x.width} capture">${image(x)}</button><p>${describe(x)}</p></article>`).join('')}</div>
 ${r.edge ? `<div class="trace"><b>Last failure at ${r.edge.low}px &nbsp;→&nbsp; First pass at ${r.edge.high}px</b><p>I narrowed the gap with ${r.edge.probes.length} more browser runs. Each number is a width I tested, in order.</p><div class="probes">${r.edge.probes.map((p) => '<span class="' + (p.ok ? '' : 'bad') + '">' + (p.ok ? '✓ ' : '× ') + p.w + '</span>').join('')}</div></div><br>` : ''}
 <div class="meta"><span>BUILD ${r.id} · SHA-256 ${r.sha.slice(0, 12)}</span><span>Chromium ${r.browser} · ${(r.ms / 1000).toFixed(2)} s</span><button id="download">Save evidence ↓</button></div>`,
  )
  if (r.repair) {
    $('detail').insertAdjacentHTML(
      'beforeend',
      '<div class="proposal"><div><b>Repair ready for review</b><p>I moved the ribbon below the button on a copy. It passed at ' +
        r.repair.widths.join(', ') +
        ' px. The live version is unchanged.</p><code></code><button id="inspect">Preview fix ↗</button> &nbsp; <a href="/proposal/' +
        key +
        '/' +
        r.repair.sha +
        '">Save repaired HTML ↓</a></div>' +
        image(r.repair) +
        '</div>',
    )
    document.querySelector('.proposal code').textContent = r.repair.css
    $('inspect').onclick = () => modal(image(r.repair))
  }
  document
    .querySelectorAll('.device button')
    .forEach((b, i) => (b.onclick = () => modal(image(r.results[i]))))
  $('download').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }),
    )
    a.download = 'rehearsal-' + r.id + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  html(
    'history',
    history
      .map(
        (h) =>
          `<div class="row"><span>${when(h.at)}</span><span>${h.id} / ${state.catalog[h.id].title}</span><b class="${h.pass ? 'pass' : 'red'}">${h.pass ? 'PASSED' : 'HELD'}</b><span>LIVE ${h.live}</span></div>`,
      )
      .join(''),
  )
  choices()
}
function fail(message) {
  $('error').hidden = false
  $('error').textContent = message
}
async function refresh() {
  const res = await fetch('/show/' + key)
  if (!res.ok) throw Error('Could not open your stage. Refresh to retry.')
  render(await res.json())
}
$('run').onclick = async () => {
  if (busy) return
  busy = true
  choices()
  $('error').hidden = true
  const log = []
  try {
    html('decision', '<div class="result">Calling the release desk…</div>')
    const response = await fetch('/run/' + key + '/' + selected, {
      method: 'POST',
      headers: { 'x-rehearse': '1' },
    })
    if (!response.ok) throw Error((await response.json()).error)
    let buffer = '',
      done = false
    const stream = response.body.pipeThrough(new TextDecoderStream()).getReader()
    while (true) {
      const part = await stream.read()
      if (part.done) break
      buffer += part.value
      const parts = buffer.split('\n')
      buffer = parts.pop()
      for (const line of parts) {
        const item = JSON.parse(line)
        if (item.error) throw Error(item.error)
        if (item.done) {
          done = true
          continue
        }
        log.push(item.message)
        html(
          'decision',
          '<div class="result">Checking ' +
            selected +
            ' · ' +
            state.live +
            ' on stage</div><div class="log">' +
            log.slice(-3).join('<br>') +
            '</div>',
        )
      }
    }
    if (!done) throw Error('Connection interrupted. Refresh to check the last decision.')
    await refresh()
  } catch (e) {
    fail(e.message)
    render(state)
  } finally {
    busy = false
    choices()
  }
}
refresh().catch((e) => fail(e.message))
