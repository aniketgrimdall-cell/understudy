import { timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'

// No general-purpose file access. Only the owner-curated show can be fetched.
const builds = JSON.parse(readFileSync(new URL('./bundles.json', import.meta.url)))
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const key = process.env.WING_KEY
  const got = Buffer.from(req.headers.authorization || '')
  const want = Buffer.from('Bearer ' + key)
  if (!key || got.length !== want.length || !timingSafeEqual(got, want))
    return res.status(401).json({ error: 'A release key is required' })
  const id = req.query.id
  if (req.method !== 'GET' || typeof id !== 'string' || !Object.hasOwn(builds, id))
    return res.status(404).json({ error: 'Unknown build' })
  res.json({ id, html: builds[id] })
}
