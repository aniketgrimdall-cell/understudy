// Real save sequence, no mock browser or sleeps between revisions.
import { watch, files } from './guard.js'
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs'
import assert from 'node:assert/strict'
import { hash } from '../agent.js'
mkdirSync('scratch', { recursive: true })
const dir = mkdtempSync('scratch/parcel-')
const paths = files(dir + '/candidate.html', 'examples/parcel.json', dir + '/live.html')
const base = readFileSync('examples/parcel.html', 'utf8')
const versions = [
  base,
  base.replace('/* spotlight */', '@media(max-width:627px){.seal{display:grid}}'),
  base.replace('/* spotlight */', '@media(width:627px){.seal{display:grid}}'),
  base.replace('Desk supplies', 'Packing desk'),
]
const outcomes = []
const controller = new AbortController()
let failure
const timer = setTimeout(() => {
  controller.abort()
  failure = Error('Trial timed out')
}, 120000)
try {
  writeFileSync(paths.input, versions[0])
  await watch(paths, {
    signal: controller.signal,
    log(line) {
      console.log(line)
      if (!/^(Held|Promoted)/.test(line)) return
      try {
        const report = JSON.parse(readFileSync(paths.report, 'utf8'))
        const live = hash(readFileSync(paths.output))
        const i = outcomes.length
        assert.equal(report.sha, hash(versions[i]))
        assert.equal(live, hash(versions[i === 3 ? 3 : 0]))
        if (i === 1) assert.equal(report.edge.low, 627)
        if (i === 2) {
          assert(report.results.every((r) => r.ok))
          assert.equal(report.replays.find((r) => r.width === 627).reason, 'covered')
        }
        outcomes.push({
          candidate: report.sha,
          live,
          pass: report.pass,
          standard: report.results.map(({ width, ok }) => ({ width, ok })),
          replays: report.replays.map(({ width, ok }) => ({ width, ok })),
          memory: report.memory,
        })
        if (i === 3) controller.abort()
        else writeFileSync(paths.input, versions[i + 1])
      } catch (e) {
        failure = e
        controller.abort()
      }
    },
  })
  if (failure) throw failure
  assert.deepEqual(
    outcomes.map((x) => x.pass),
    [true, false, false, true],
  )
  writeFileSync('scratch/trial.json', JSON.stringify(outcomes, null, 2))
  console.log('Guard verified four real saves in ' + dir)
} finally {
  clearTimeout(timer)
}
