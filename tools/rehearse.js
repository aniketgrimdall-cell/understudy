// Only point this owner-side command at trusted, self-contained files.
import { check, files, watch } from './guard.js'
const args = process.argv.slice(2)
const continuous = args[0] === '--watch'
if (continuous) args.shift()
if (args.length !== 3)
  throw Error('Usage: node tools/rehearse.js [--watch] candidate.html plan.json live.html')
const paths = files(...args)
if (continuous) {
  console.log('Watching the build and journey. Press Ctrl+C to stop.')
  await watch(paths)
} else if ((await check(paths)) !== 'promoted') process.exitCode = 1
