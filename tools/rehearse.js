// Owner-only command. Run on your own trusted, self-contained HTML.
import { rehearse, patchCopy } from '../agent.js'
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
const [, , input, script, output] = process.argv
if (!output || input === output)
  throw Error('Usage: node tools/rehearse.js candidate.html journey.json live.html')
const html = readFileSync(input, 'utf8')
const plan = JSON.parse(readFileSync(script))
if (!plan.steps?.length || !plan.steps.every((s) => s.button && s.expect))
  throw Error('Specify button and expected text')
const r = await rehearse('local', html, console.log, plan)
r.source = 'Local files'
writeFileSync(output + '.report.json', JSON.stringify(r))
if (r.pass) {
  writeFileSync(output + '.next', html)
  renameSync(output + '.next', output)
  console.log('Promoted', r.sha)
} else {
  if (r.repair) writeFileSync(output + '.proposal.html', patchCopy(html, r.repair.css))
  console.log('Held', r.edge || r.results.find((x) => !x.ok)?.reason)
  process.exitCode = 1
}
