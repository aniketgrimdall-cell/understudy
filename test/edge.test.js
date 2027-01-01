import test from 'node:test'
import assert from 'node:assert/strict'
import { rehearse, fetchBuild, hash } from '../agent.js'
import { candidate, approvedCopy, recipeFor } from '../releases.js'
const plan = { steps: [{ button: 'Add pencil', expect: 'Packed' }] }
const app = (
  css = '',
  code = "document.querySelector('p').textContent='Packed'",
  value = 'Ready',
) =>
  `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>${css}</style></head><body><button onclick="${code}">Add pencil</button><p>${value}</p></body></html>`
const run = (html) => rehearse('parcel', html, () => {}, plan)
test('a visible pre-existing message cannot make a dead button pass', async () => {
  const report = await run(app('', '', 'Packed'))
  assert(!report.pass)
  assert(report.results.every((r) => r.reason === 'already visible' && r.completed === 0))
})
test('missing tablet button is held, and both edges are found', async () => {
  const r = await run(app('@media(min-width:710px) and (max-width:850px){button{display:none}}'))
  assert.deepEqual(
    r.results.map((d) => d.ok),
    [true, true, false],
  )
  assert(!r.pass)
  assert.deepEqual([r.edge.lower.high, r.edge.low, r.edge.high], [710, 850, 851])
})
test('input mode alone cannot produce a false width boundary', async () => {
  const r = await run(app('@media(pointer:coarse){button{display:none}}'))
  assert(!r.pass)
  assert(!r.edge)
})
test('approval binds to a tested repair for a user-chosen breakpoint', async () => {
  const src = await fetchBuild('02')
  for (const bad of [389, 1025, 510.5, NaN, '444']) assert.throws(() => candidate(src, bad))
  const r = await rehearse('02', candidate(src, 819))
  r.limit = 819
  assert.equal(r.edge.low, 819)
  assert.equal(r.edge.high, 820)
  assert.throws(() => recipeFor(r, 'old'))
  const recipe = recipeFor(r, r.repair.sha)
  assert.throws(() => approvedCopy(src, { ...recipe, limit: 800 }))
  const copy = approvedCopy(src, recipe)
  assert.equal(hash(copy), r.repair.sha)
  assert((await rehearse('02R', copy)).pass)
})
test('empty assertion plan is refused', async () => {
  await assert.rejects(rehearse('empty', app(), () => {}, { steps: [] }))
})
test('a remembered breakpoint catches a regression outside all standard screens', async () => {
  const html = app('@media(width:627px){button{display:none}}')
  const r = await rehearse('narrow', html, () => {}, plan, [627, 628])
  assert(r.results.every((x) => x.ok))
  assert.deepEqual(
    r.replays.map((x) => x.ok),
    [false, true],
  )
  assert(!r.pass)
})
