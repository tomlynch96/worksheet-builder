// Pages for search engines and link previews (see api/_lib/public-pages.ts).
// vercel.json rewrites /worksheets/<slug>, /sitemap.xml and link-preview visits to /share/<id> here.
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { publicPage, supabasePages, type PublicPagesStore } from './_lib/public-pages.js'

let cachedStore: PublicPagesStore | null = null

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    cachedStore ??= supabasePages()
    const out = await publicPage(String(req.query.route ?? ''), String(req.query.key ?? ''), cachedStore)
    if (out.location) res.setHeader('Location', out.location)
    res.setHeader('Content-Type', out.type)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', out.cache)
    res.status(out.status).send(out.body)
  } catch (err) {
    console.error('[pages]', err)
    res.setHeader('Cache-Control', 'no-store')
    res.status(503).send('This page is not available right now. Please try again shortly.')
  }
}
