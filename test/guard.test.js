import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { check, files, watch } from '../tools/guard.js'
import { hash } from '../agent.js'

const dir = mkdtempSync(join(tmpdir(), 'understudy-'))
const paths = files(...['input.html', 'plan.json', 'out.html'].map((p) => join(dir, p)))
const read = (path) => readFileSync(path, 'utf8')
test('protect plan, input and report paths from output collisions', () => {
  assert.throws(() => files('web/./page', 'plan', 'web/page'))
  assert.throws(() => files('live.report.json', 'plan', 'live'))
})
test('changing either input while a rehearsal is running cancels promotion', async () => {
  writeFileSync(paths.output, 'safe')
  writeFileSync(paths.input, 'draft')
  writeFileSync(paths.script, '{}')
  for (const path of [paths.input, paths.script]) {
    const status = await check(
      paths,
      undefined,
      async () => {
        writeFileSync(path, 'changed')
        return { pass: true }
      },
      () => {},
    )
    assert.equal(status, 'superseded')
    assert.equal(read(paths.output), 'safe')
  }
})
test(
  'watcher holds a broken save and promotes a later working save',
  { timeout: 6000 },
  async () => {
    const controller = new AbortController()
    writeFileSync(paths.script, '{}')
    writeFileSync(paths.input, 'broken')
    const calls = []
    await watch(paths, {
      signal: controller.signal,
      interval: 10,
      test: async (_, html) => {
        calls.push(html)
        return {
          pass: html === 'fixed',
          results: [{ ok: false, reason: 'missing' }],
          sha: hash(html),
        }
      },
      log: (line) => {
        if (line.startsWith('Held')) {
          calls.push(read(paths.output))
          writeFileSync(paths.input, 'fixed')
        }
        if (line.startsWith('Promoted')) controller.abort()
      },
    })
    assert.deepEqual(calls, ['broken', 'safe', 'fixed'])
    assert.equal(read(paths.output), 'fixed')
  },
)
