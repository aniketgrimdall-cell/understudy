import { readFileSync, renameSync, writeFileSync, existsSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { rehearse, patchCopy, hash } from '../agent.js'

function publish(path, data) {
  const staging = path + '.' + randomUUID() + '.tmp'
  writeFileSync(staging, data, { flag: 'wx' })
  renameSync(staging, path)
}

export function files(input, script, output) {
  if (!input || !script || !output) throw Error('Expected candidate.html journey.json live.html')
  const paths = [input, script, output, output + '.report.json', output + '.proposal.html']
  const ids = paths.map((p) =>
    process.platform === 'win32' ? resolve(p).toLowerCase() : resolve(p),
  )
  if (new Set(ids).size !== paths.length)
    throw Error('Input, plan and output paths must be distinct')
  return { input, script, output, report: paths[3], proposal: paths[4] }
}
function snapshot(paths) {
  const html = readFileSync(paths.input, 'utf8')
  const plan = readFileSync(paths.script, 'utf8')
  return { html, plan, id: hash(JSON.stringify([html, plan])) }
}

// The output and its two sidecars belong to this guard. Never promote a
// candidate if the owner saved a newer file or changed the plan during tests.
export async function check(paths, sample = snapshot(paths), test = rehearse, log = console.log) {
  const { html, plan, id } = sample
  const previous = existsSync(paths.report) ? JSON.parse(readFileSync(paths.report, 'utf8')) : null
  const remembered = previous?.memory ?? []
  const result = await test('local', html, log, JSON.parse(plan), remembered)
  if (snapshot(paths).id !== id) {
    log('Superseded · inputs changed during rehearsal')
    return 'superseded'
  }
  result.source = 'Local files'
  result.planSha = hash(plan)
  const { proposal, report, output } = paths
  if (result.repair) publish(proposal, patchCopy(html, result.repair.css))
  else if (existsSync(proposal) && existsSync(report)) {
    // Only retire our own unchanged proposal. Retain a user's edited copy.
    if (previous.repair?.sha === hash(readFileSync(proposal))) unlinkSync(proposal)
  }
  publish(report, JSON.stringify(result))
  if (result.pass) {
    publish(output, html)
    log('Promoted ' + result.sha)
    return 'promoted'
  }
  const failed = [...result.results, ...(result.replays || [])].find((x) => !x.ok)
  log('Held · ' + (failed ? failed.width + 'px ' + failed.reason : 'incomplete checks'))
  if (result.repair) log('Review ' + proposal)
  return 'held'
}

export async function watch(
  paths,
  { signal, interval = 450, test = rehearse, log = console.log } = {},
) {
  let last = '',
    pending = '',
    error = ''
  while (!signal?.aborted) {
    try {
      const sample = snapshot(paths)
      if (sample.id !== last && sample.id === pending) {
        log('Rehearsing ' + sample.id.slice(0, 12))
        const result = await check(paths, sample, test, log)
        last = result === 'superseded' ? '' : sample.id
        error = ''
      }
      pending = sample.id
    } catch (e) {
      if (e.message !== error) log('Waiting · ' + e.message)
      error = e.message
      pending = ''
      await sleep(Math.max(3 * interval, 200))
    }
    await sleep(interval)
  }
}
