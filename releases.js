import { hash, verify, patchCopy } from './agent.js'

// A visitor may edit one integer in the pinned stylesheet, never a URL or HTML.
export function candidate(base, limit) {
  verify('02', base)
  if (!Number.isInteger(limit) || limit < 390 || limit > 1024)
    throw Error('Choose a cutoff from 390 to 1024')
  const target = '@media(max-width: 512px){.ribbon'
  if (!base.includes(target)) throw Error('Unknown ribbon template')
  return base.replace(target, '@media(max-width: ' + limit + 'px){.ribbon')
}

export function approvedCopy(base, recipe) {
  const html = patchCopy(candidate(base, recipe.limit), recipe.css)
  if (hash(html) !== recipe.sha) throw Error('The repair no longer matches the tested copy')
  return html
}

export function recipeFor(report, requested) {
  if (report?.id !== '02' || !report.repair || report.repair.sha !== requested || report.pass)
    throw Error('Rehearse the ribbon again before approving it')
  return { limit: report.limit ?? 512, css: report.repair.css, sha: requested }
}
