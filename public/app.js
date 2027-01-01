const $ = (id) => document.getElementById(id)
const html = (id, value) => ($(id).innerHTML = value)
const dialog = document.querySelector('dialog')
const modal = (body) => {
  html('modal', body)
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
$('own').onclick = () =>
  modal(`<h2>Guard your own demo</h2>
<p>For a self-contained HTML file you trust, run Understudy on your own machine or private Sprite. Your file stays there.</p>
<p><b>1. Describe the interaction.</b> Give each button a result that appears only after you press it.</p>
<pre>{"steps": [
  {"button": "Open gift",
   "expect": "Surprise!"}
]}</pre>
<p><b>2. Start the watcher.</b> From the installed repo, run this command with three distinct paths.</p>
<pre>npm run guard -- draft.html plan.json live.html</pre>
<p><b>3. Share live.html.</b> On every save I test the new draft and revisit up to eight widths from past failures. A failed or superseded version stays backstage.</p>
<a href="https://github.com/aniketgrimdall-cell/understudy#use-your-own-demo" target="_blank" rel="noopener">Setup and working example ↗</a>`)
$('how').onclick = () =>
  modal(`<h2>One link, two stages.</h2>
<p>Each visitor gets a separate show. Open your audience link in another tab. It starts with a working snow globe. Tap <b>Light the cabin</b> and make another wish.</p>
<p>Try Gift ribbon. Set any cutoff between 390 and 1024 px. The agent on a Fly Sprite fetches a build through a Custom API connector, verifies its digest and edits just that CSS number. It runs your journey in three fresh, offline Chromium contexts.</p>
<p>The agent searches for a boundary by trying taps at different widths. It tests a fix on a copy. Review it and decide whether to use it. You can restore the original at any time.</p>
<p>Then try <b>One pixel</b>. It creates a fault at just one width from the last search. All three standard checks will pass. Watch what happens when I revisit the widths I remember.</p>
<p>These are curated builds. The <a href="https://github.com/aniketgrimdall-cell/understudy" target="_blank" rel="noopener">owner CLI ↗</a> accepts your own HTML and button sequence.</p>`)
const key = (localStorage.understudy ||= crypto.randomUUID())
let selected = '02',
  state,
  busy = false,
  action = ''
const cutoff = $('widthControl')
function widthChanged() {
  $('widthLabel').textContent = cutoff.value + ' px'
  cutoff.setAttribute('aria-valuetext', cutoff.value + ' pixels')
}
cutoff.oninput = widthChanged
$('shuffle').onclick = () => {
  cutoff.value = 390 + ((Number(cutoff.value) - 390 + 1 + Math.floor(Math.random() * 634)) % 635)
  widthChanged()
}
$('defaultWidth').onclick = () => {
  cutoff.value = 512
  widthChanged()
}
const hints = {
  '02': 'Try this first to unlock One pixel',
  '03': 'Rewires the cabin lights',
  '04': 'Adds an aurora to the night sky',
}
function choices() {
  const replay = state?.report.memory?.find((w) => ![390, 768, 1280].includes(w))
  if (replay) hints['05'] = 'Break only at ' + replay + 'px. Will I remember?'
  else delete hints['05']
  $('challenge').hidden = selected !== '02'
  $('reset').hidden = !state || state.live === '01'
  for (const id of ['reset', 'widthControl', 'shuffle', 'defaultWidth', 'approve'])
    if ($(id)) $(id).disabled = busy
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
      ? '<span>Rehearsing ' + action + '…</span><span class="spin">✦</span>'
      : '<span>Rehearse release ' + selected + '</span><span>→</span>',
  )
}
const image = (r) =>
  '<img alt="Chromium capture at ' +
  (r.width || 390) +
  'px" src="data:image/jpeg;base64,' +
  r.shot +
  '">'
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
  if (!state && next.report.limit && next.report.id !== '05') {
    cutoff.value = next.report.limit
    widthChanged()
  }
  const changed = next.live !== state?.live || next.recipe?.sha !== state?.recipe?.sha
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
    ? 'Pick a cutoff or use 512 px. I’ll find where the ribbon blocks a tap and remember it for the next release.'
    : r.pass
      ? live === '02R'
        ? 'Your repair is live. Try One pixel to see if I catch a bug that slips past all three screens.'
        : live === '01'
          ? 'Restored First snow. The audience link is unchanged.'
          : 'Open the same link and light the cabin to see the aurora.'
      : (r.edge && r.results.some((x) => x.blocked === 'ribbon')
          ? 'The ribbon blocks the button at ' +
            r.edge.low +
            'px. It works at ' +
            r.edge.high +
            'px.'
          : r.results.some((x) => !x.ok)
            ? describe(r.results.find((x) => !x.ok))
            : 'All three screens passed, but I caught the ribbon at a remembered width of ' +
              r.replays.find((x) => !x.ok).width +
              'px.') +
        ' I rechecked ' +
        live +
        '.' +
        (r.repair ? ' One pixel unlocked.' : '')
  html(
    'decision',
    '<div tabindex="-1" class="result ' +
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
    `<div class="devices">${r.results.map((x) => `<article class="device"><div class="between"><b>${{ 390: 'PHONE', 768: 'TABLET', 1280: 'DESKTOP' }[x.width]} / ${x.width} PX</b><b class="${x.ok ? 'pass' : 'red'}">${x.ok ? '✓ PASSED' : '× FAILED'}</b></div><button aria-label="Enlarge ${x.width} capture">${image(x)}</button><p>${describe(x)}</p></article>`).join('')}</div>
 ${r.edge ? `<div class="trace"><b>Last failure at ${r.edge.low}px &nbsp;→&nbsp; First pass at ${r.edge.high}px</b><p>I narrowed the gap with ${r.edge.probes.length} more browser runs. Each number is a width I tested, in order.</p><div class="probes">${r.edge.probes.map((p) => '<span class="' + (p.ok ? '' : 'bad') + '">' + (p.ok ? '✓ ' : '× ') + p.w + '</span>').join('')}</div></div><br>` : ''}
 <div class="meta"><span>BUILD ${r.id} · SHA-256 ${r.sha.slice(0, 12)}</span><span>Chromium ${r.browser} · ${(r.ms / 1000).toFixed(2)} s</span><button id="download">Save evidence ↓</button></div>`,
  )
  if (r.replays?.length) {
    const failed = r.replays.find((x) => !x.ok)
    $('detail').insertAdjacentHTML(
      'beforeend',
      `<section class="trace recall"><div><b>${failed ? 'Caught at ' + failed.width + 'px · the three standard screens missed it' : 'Rechecked the widths I remembered'}</b>
      <p>${failed ? 'The same tap fails here. The audience still has the last working version.' : 'These touch checks came from earlier rehearsals on this link.'}</p>
      <div class="probes">${r.replays.map((x) => '<span class="' + (x.ok ? '' : 'bad') + '">' + (x.ok ? '✓ ' : '× ') + x.width + '</span>').join('')}</div></div>
      ${failed?.shot ? '<button id="enlargeReplay" aria-label="Enlarge failed tap">' + image(failed) + '</button>' : ''}</section>`,
    )
    if ($('enlargeReplay')) $('enlargeReplay').onclick = () => modal(image(failed))
  }
  if (r.repair) {
    $('detail').insertAdjacentHTML(
      'beforeend',
      '<div class="proposal"><div><b>Repair ready for review</b><p>I moved the ribbon below the button on a copy. It passed at ' +
        r.repair.widths.join(', ') +
        ' px. The live version is unchanged.</p><code></code><button id="inspect">Compare before and after ↗</button> &nbsp; <a href="/proposal/' +
        key +
        '/' +
        r.repair.sha +
        '">Save repaired HTML ↓</a><div><button id="approve">Review &amp; use repair →</button></div></div>' +
        image(r.repair) +
        '</div>',
    )
    document.querySelector('.proposal code').textContent = r.repair.css
    const review = () => {
      modal(
        '<h2>Review the repair</h2><div class="compare"><div>Before' +
          image(r.results[1]) +
          '</div><div>After' +
          image(r.repair) +
          '</div></div><p>I’ll fetch the original again and retest this exact copy on all three screens. If it passes, your audience link will switch to the repair. You can restore 01.</p><button class="primary" id="publishRepair">Use this repair →</button>',
      )
      $('publishRepair').disabled = busy
      $('publishRepair').onclick = () => {
        dialog.close()
        run('02R', r.repair.sha)
      }
    }
    $('inspect').onclick = review
    $('approve').onclick = review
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
          `<div class="row"><span>${when(h.at)}</span><span>${h.id} / ${state.catalog[h.id].title}${h.limit ? ' · ' + h.limit + 'px' : ''}</span><b class="${h.pass ? 'pass' : 'red'}">${h.pass ? 'PASSED' : 'HELD'}</b><span>LIVE ${h.live}</span></div>`,
      )
      .join(''),
  )
  hints['02'] = r.memory?.length ? 'Adds a holiday banner' : 'Try this first to unlock One pixel'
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
$('reset').onclick = () => run('01')
$('run').onclick = () => run(selected)
async function run(id, sha) {
  if (busy) return
  action = id
  busy = true
  choices()
  if (sha) $('run').scrollIntoView({ block: 'center' })
  $('error').hidden = true
  const log = []
  try {
    html('decision', '<div class="result">Calling the release desk…</div>')
    const response = await fetch(
      sha
        ? '/approve/' + key + '/' + sha
        : '/run/' + key + '/' + id + (id === '02' ? '?limit=' + cutoff.value : ''),
      {
        method: 'POST',
        headers: { 'x-rehearse': '1' },
      },
    )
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
            id +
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
    $('decision').scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  } catch (e) {
    fail(e.message)
    render(state)
  } finally {
    busy = false
    choices()
  }
}
refresh().catch((e) => fail(e.message))
