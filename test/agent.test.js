import test from 'node:test'
import assert from 'node:assert/strict'
import {
  catalog,
  rehearse,
  hash,
  verify,
  promote,
  boundary,
  patchCopy,
  fetchBuild,
} from '../agent.js'

test('no promotion for partial checks or a failure', () => {
  const desktop = { width: 1280, ok: true },
    phone = { width: 390, ok: true }
  const tablet = { width: 768, ok: true }
  assert.equal(promote([desktop, phone, tablet]), true)
  assert.equal(promote([desktop, phone]), false)
  for (const r of [
    [],
    [desktop],
    [desktop, desktop],
    [desktop, { ...phone, ok: false }],
    [phone, { ...desktop, ok: false }],
  ])
    assert.equal(promote(r), false)
})
test('bisection recovers every monotone breakpoint between the two widths', async () => {
  for (let cut = 390; cut < 1280; cut++) {
    const r = await boundary(390, 1280, async (w) => w > cut)
    assert.equal(r.low, cut)
    assert.equal(r.high, cut + 1)
    assert(r.probes.length <= 10)
  }
})
test('an altered artifact or unknown id is refused', async () => {
  assert.throws(() => verify('01', 'different'))
  await assert.rejects(fetchBuild('constructor'))
})
test('run all curated builds and replay a proposed repair', async () => {
  for (const id of Object.keys(catalog)) {
    const html = await fetchBuild(id)
    assert.equal(hash(html), catalog[id].sha)
    const r = await rehearse(id, html)
    assert.equal(r.pass, ['01', '04'].includes(id))
    assert(r.results.every((x) => x.shot.length > 500))
    if (id === '02') {
      assert.equal(r.results[1].blocked, 'ribbon')
      assert.equal(r.edge.low, 512)
      assert.equal(r.edge.high, 513)
      assert.deepEqual(r.repair.widths, [1280, 390, 768, 512, 513])
      const copy = patchCopy(html, r.repair.css)
      assert.equal(hash(copy), r.repair.sha)
      assert.equal((await rehearse('copy', copy)).pass, true)
    } else assert(!r.repair)
    if (id === '03') assert(r.results.every((x) => x.reason === 'no change'))
  }
})
