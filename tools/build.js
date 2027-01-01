import { writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
let seed = 2512
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const pine = (x, y, h, c) =>
  `<g transform="translate(${x} ${y}) scale(${h / 100})"><path fill="${c}" d="M0-100L-19-57H-12L-27-27H-17L-34 0H34L17-27H27L12-57H19Z"/><path fill="#cccafb" d="M0-100L-19-57L-2-68L14-60Z M-13-56L-27-27L-2-42L14-34L-6-50Z M-17-27L-34 0L-12-11L1-15Z"/></g>`
const art = `<svg viewBox="0 0 460 414" role="img" aria-label="A tiny cabin in a snowy alpine valley under glass" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#393483"/><stop offset=".5" stop-color="#936dcc"/><stop offset=".8" stop-color="#ffad8f"/></linearGradient>
<linearGradient id="bronze"><stop stop-color="#6b2423"/><stop offset=".22" stop-color="#f67543"/><stop offset=".69" stop-color="#b2362c"/><stop offset="1" stop-color="#521934"/></linearGradient>
<linearGradient id="gold"><stop stop-color="#97623b"/><stop offset=".28" stop-color="#ffebb1"/><stop offset=".77" stop-color="#eaa854"/><stop offset="1" stop-color="#a85639"/></linearGradient>
<radialGradient id="glass"><stop offset=".78" stop-color="white" stop-opacity="0"/><stop offset=".98" stop-color="#cee8ff" stop-opacity=".22"/><stop offset="1" stop-color="white" stop-opacity=".65"/></radialGradient>
<clipPath id="bowl"><circle cx="230" cy="189" r="174"/></clipPath>
<filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<ellipse cx="230" cy="388" rx="175" ry="14" fill="#0c0826" opacity=".5"/>
<g clip-path="url(#bowl)">
<path fill="url(#sky)" d="M0 0H460V390H0z"/>
<path id="aurora" fill="#7bfbca" opacity=".75" filter="url(#glow)" d="M-40 75Q145 185 208 80T450 60Q305-45 213 117T-40 75"/>
${repeat(65, () => `<circle cx="${(rnd() * 400 + 30) | 0}" cy="${(rnd() * 210) | 0}" r="${(rnd() * 1.5 + 0.45).toFixed(1)}" fill="white" opacity=".75"/>`)}
<circle cx="284" cy="108" r="34" filter="url(#glow)" fill="#ffd795"/>
<circle cx="284" cy="108" r="29" fill="#fff1cd"/>
<path fill="#8575c1" d="M24 207L117 108L192 191L239 145L279 184L332 126L427 213V310H28Z"/>
<path fill="#f8deeb" d="M59 170L117 108L165 161L129 143L139 163L109 138Z M209 175L239 145L267 173L242 160L232 174L231 160Z M290 173L332 126L396 185L346 157L350 170L321 149Z"/>
<path fill="#51458f" d="M0 135Q195 262 460 161V321H0"/>
${repeat(37, (i) => pine(i * 11 + 31, 250, 50 + rnd() * 50, '#343461'))}
<path fill="#c6bcf0" d="M0 210Q180 285 465 204V390H0Z"/>
<g transform="translate(174,189)"><path fill="#702445" d="M1 72V25L40-14L114 19V72Z"/><path fill="#bf4e38" d="M1 72V25L40-14L78 25V72Z"/><path fill="#563050" d="M40-14H97L134 28H78Z M88-25H100V0H88Z"/>
<path fill="#fff3ee" d="M-12 30L34-21H101L141 23Q142 35 128 32L75 28L39-8L2 32Q-8 40-12 30Z M84-30H104V-22H84Z"/>
<path fill="#51203a" d="M28 72V36H51V72Z"/>
<g class="lights" fill="#ffca65"><path d="M6 38H20V57H6Z M58 38H72V57H58Z M88 36H105V58H88Z M34 11H45V23H34Z"/>
<path filter="url(#glow)" d="M0 33H74V62H0Z M85 33H112V62H85Z"/></g></g>
<path fill="#faf1ff" d="M0 236Q114 275 243 257T460 258V370H0Z"/>
<path fill="#cfc8fc" d="M216 258Q170 275 225 281T170 348H268Q304 283 241 278T216 258"/>
${[
  [139, 281, 119],
  [104, 305, 158],
  [332, 277, 96],
  [369, 289, 147],
  [306, 295, 62],
  [158, 289, 63],
  [78, 309, 94],
]
  .map(([x, y, h]) => pine(x, y, h, '#201e4c'))
  .join('')}
<path fill="#e5e5ff" d="M0 291Q102 263 231 319Q384 269 460 280V390H0Z"/>
<g fill="white">${repeat(75, (i) => `<circle class="flake" cx="${Math.floor(rnd() * 366 + 47)}" cy="${Math.floor(rnd() * 340)}" r="${(rnd() * 2.8 + 0.5).toFixed(1)}" style="animation-delay:-${i * 47}ms"/>`)}</g>
<circle cx="230" cy="189" r="174" fill="url(#glass)"/>
<path d="M91 112Q113 65 181 42M81 134L78 143" stroke="white" stroke-width="11" stroke-linecap="round" fill="none" opacity=".32"/>
</g>
<path fill="url(#bronze)" d="M104 319Q230 336 356 319L378 379Q230 412 82 379Z"/>
<path fill="url(#gold)" d="M100 313Q230 328 360 313Q375 319 360 328Q230 343 100 328Q85 319 100 313 M83 371Q230 401 377 371Q387 376 379 384Q230 416 81 384Q73 377 83 371"/>
<path fill="url(#gold)" d="M183 346H277L283 352V369L277 375H183L177 369V352Z"/>
<text x="230" y="365" text-anchor="middle" font-family="Georgia,serif" font-size="13" letter-spacing="3" fill="#611f24">NOËL</text>
</svg>`
const template = readFileSync('tools/snow.html', 'utf8')
const specs = {
  '01': ['First snow', '#aurora{display:none}'],
  '02': ['Gift ribbon', '@media(max-width: 512px){.ribbon{display:block}}'],
  '03': ['Dimmer switch', ''],
  '04': ['Northern lights', ''],
}
const builds = {},
  manifest = {}
for (const [id, [title, css]] of Object.entries(specs)) {
  const html = template
    .replace('ARTWORK', art)
    .replace('EXTRA', css)
    .replace('VERSION', id)
    .replace('FAULT', id === '03' ? 'return' : '')
  builds[id] = html
  manifest[id] = { title, sha: createHash('sha256').update(html).digest('hex') }
}
writeFileSync('desk/api/bundles.json', JSON.stringify(builds))
writeFileSync('manifest.json', JSON.stringify(manifest, null, 2))
