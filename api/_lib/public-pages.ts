// The pages search engines and link previews read: a page per library sheet, the sitemap,
// and the title and picture shown when a share link is posted (see docs/seo.md).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { esc, picture, plain, sheetFacts, sheetHtml } from './public-sheet.js'
import { findCourse, findSpec } from './taxonomy.js'
import type { Row } from './store.js'

export const SITE = (process.env.SITE_URL || 'https://www.theworksheetproject.com').replace(/\/+$/, '')

// Whose library sheets get a page on the open web: Tom's two accounts only, by his choice.
// Other teachers shared their sheets with signed-in teachers.
export const OPEN_WEB_AUTHORS = [
  'ba302fce-4039-414b-a4b5-989bf5014178',   // tomlynch96
  '3d524e54-5577-4dec-8fbb-606e71dd6ef4',   // tlynch
]

const LIST = 'id, title, topic, qualification_id, exam_board, spec_point, updated_at'

export interface PublicPagesStore {
  /** Every sheet with an open page, newest first, without its blocks. */
  list(): Promise<Row[]>
  /** The sheet whose id starts with these 8 characters, if it has an open page. */
  sheet(idStart: string): Promise<Row | null>
  /** Title and course of a sheet that is public or has its share link switched on. */
  shared(id: string): Promise<Row | null>
}

// Uses the anon key, so row-level security applies: private sheets can't be read here at all.
export function supabasePages(): PublicPagesStore {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel.')
  const db: SupabaseClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const read = <T>(res: { data: T; error: { message: string } | null }): T => {
    if (res.error) throw new Error(`Database error: ${res.error.message}`)
    return res.data
  }
  return {
    async list() {
      const rows = read(await db.from('worksheets').select(LIST).eq('is_public', true).in('profile_id', OPEN_WEB_AUTHORS).order('published_at', { ascending: false }).limit(1000)) as Row[] | null
      return (rows ?? []).filter(isNamed)
    },
    async sheet(idStart) {
      return read(await db.from('worksheets').select(`${LIST}, tier, published_at, blocks, oak_lesson:oak_context->lessonTitle`).eq('is_public', true).in('profile_id', OPEN_WEB_AUTHORS)
        .gte('id', `${idStart}-0000-0000-0000-000000000000`).lte('id', `${idStart}-ffff-ffff-ffff-ffffffffffff`).limit(1).maybeSingle()) as Row | null
    },
    async shared(id) {
      return read(await db.from('worksheets').select(LIST).eq('id', id).or('is_public.eq.true,share_enabled.eq.true').maybeSingle()) as Row | null
    },
  }
}

// ── Names ────────────────────────────────────────────────────────────────────

// A sheet with no title or topic can't be searched for, so it waits until it has one
const isNamed = (w: Row) => Boolean(plain(w.title) || plain(w.topic))
const titleOf = (w: Row) => plain(w.title) || plain(w.topic) || 'Science'

export function sheetPath(w: Row): string {
  const words = titleOf(w).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '')
  return `/worksheets/${words ? `${words}-` : ''}${String(w.id).slice(0, 8)}`
}

function courseOf(w: Row): string {
  const label = findCourse(w.qualification_id)?.label ?? 'Science'
  return ['Pearson', 'IB'].includes(w.exam_board) || !w.exam_board ? label : `${w.exam_board} ${label}`
}

const heading = (w: Row) => /worksheet/i.test(titleOf(w)) ? titleOf(w) : `${titleOf(w)} worksheet`
const clip = (s: string, max: number) => s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`

// ── Pages ────────────────────────────────────────────────────────────────────

interface Head { title: string; description: string; path: string; noindex?: boolean; login?: string; jsonLd?: object }

function page(h: Head, body: string): string {
  const url = `${SITE}${h.path}`
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(h.title)}</title>
<meta name="description" content="${esc(h.description)}">
${h.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Worksheet Project">
<meta property="og:title" content="${esc(h.title)}">
<meta property="og:description" content="${esc(h.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${SITE}/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/worksheet-preview.css">
<link rel="stylesheet" href="/public-pages.css">
${h.jsonLd ? `<script type="application/ld+json">${JSON.stringify(h.jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<header class="bar"><a href="/"><img src="/logo.svg" alt="The Worksheet Project"></a><a class="button" href="${h.login ?? '/onboarding'}">Log in or sign up</a></header>
${body}
</body>
</html>`
}

export function sheetPage(w: Row, others: Row[]): string {
  const blocks: Row[] = w.blocks ?? []
  const facts = sheetFacts(blocks)
  const course = courseOf(w)
  const spec = w.spec_point ? findSpec(w.qualification_id, w.exam_board, w.spec_point) : undefined
  const questions = `${facts.questions} question${facts.questions === 1 ? '' : 's'}`
  const examples = facts.workedExamples ? ` and ${facts.workedExamples} worked example${facts.workedExamples === 1 ? '' : 's'}` : ''
  const description = clip(`Free printable ${course} worksheet on ${titleOf(w)}, with ${questions}${examples}.${facts.hasMarkScheme ? ' Mark scheme included.' : ''}`, 158)
  const open = `/onboarding?return=${encodeURIComponent(`/library/${w.id}`)}`
  const cta = `<p class="cta"><a class="button" href="${open}">Print or edit this worksheet</a><span>Free with a teacher account.${facts.hasMarkScheme ? ' The mark scheme is included.' : ''}</span></p>`

  // Same course first, so a teacher (or a crawler) can move between related sheets
  const more = others.filter(o => o.id !== w.id)
    .sort((a, b) => Number(b.qualification_id === w.qualification_id) - Number(a.qualification_id === w.qualification_id)).slice(0, 8)

  return page({
    title: `${heading(w)}${facts.hasMarkScheme ? ' with answers' : ''} | ${course}`,
    description,
    path: sheetPath(w),
    login: open,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: heading(w),
      description,
      url: `${SITE}${sheetPath(w)}`,
      learningResourceType: 'Worksheet',
      educationalLevel: findCourse(w.qualification_id)?.label,
      audience: { '@type': 'EducationalAudience', educationalRole: 'teacher' },
      about: titleOf(w),
      ...(spec ? { educationalAlignment: { '@type': 'AlignmentObject', alignmentType: 'teaches', educationalFramework: course, targetName: `${spec.ref} ${spec.title}` } } : {}),
      inLanguage: 'en-GB',
      isAccessibleForFree: true,
      datePublished: w.published_at ?? undefined,
      dateModified: w.updated_at ?? undefined,
      publisher: { '@type': 'Organization', name: 'The Worksheet Project', url: SITE },
    },
  }, `<main>
<p class="course">${esc(course)}${w.tier && w.tier !== 'both' ? ` · ${w.tier === 'higher' ? 'Higher' : 'Foundation'}` : ''}</p>
<h1>${esc(heading(w))}</h1>
${spec ? `<p class="spec">Specification point ${esc(spec.ref)}: ${esc(spec.title)}</p>` : ''}
${cta}
<div class="ws-pages" id="sheet"><div class="a4-page a4-page--all">
${sheetHtml(blocks, b => `/worksheets/pictures/${String(w.id).slice(0, 8)}/${encodeURIComponent(b.id)}`)}
</div></div>
${cta}
${facts.usesOak || w.oak_lesson ? '<p class="credit">This worksheet uses material from <a href="https://www.thenational.academy">Oak National Academy</a>, used under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>.</p>' : ''}
${more.length ? `<nav class="more"><h2>More free worksheets</h2><ul>${more.map(o => `<li><a href="${sheetPath(o)}">${esc(titleOf(o))}</a> <span>${esc(courseOf(o))}</span></li>`).join('')}</ul></nav>` : ''}
</main>
<script src="/public-sheet.js"></script>`)
}

export function notFoundPage(): string {
  return page({ title: 'Worksheet not found | The Worksheet Project', description: 'This worksheet is no longer available.', path: '/', noindex: true },
    '<main><h1>This worksheet isn\'t here any more</h1><p>It may have been taken out of the library. <a href="/">Go to The Worksheet Project</a></p></main>')
}

/** For apps that build link previews. People opening a share link get the app itself. */
export function sharePage(id: string, w: Row | null): string {
  return page({
    title: w ? `${heading(w)} | ${courseOf(w)}` : 'The Worksheet Project',
    description: w ? `A printable ${courseOf(w)} worksheet, shared on The Worksheet Project.` : 'Printable science worksheets for UK teachers.',
    path: `/share/${encodeURIComponent(id)}`,
    noindex: true,
  }, `<main><h1>${esc(w ? heading(w) : 'The Worksheet Project')}</h1></main>`)
}

export function sitemap(sheets: Row[]): string {
  const url = (path: string, mod?: string) => `<url><loc>${esc(SITE + path)}</loc>${mod ? `<lastmod>${new Date(mod).toISOString()}</lastmod>` : ''}</url>`
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[url('/'), url('/paper-physics'), ...sheets.map(w => url(sheetPath(w), w.updated_at))].join('\n')}
</urlset>`
}

// ── Routing ──────────────────────────────────────────────────────────────────

export interface PageResponse { status: number; type: string; body: string | Buffer; cache: string; location?: string }

const FRESH = 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600'
const html = (status: number, body: string, cache = FRESH): PageResponse => ({ status, type: 'text/html; charset=utf-8', body, cache })
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export async function publicPage(route: string, key: string, store: PublicPagesStore): Promise<PageResponse> {
  if (route === 'sitemap') return { status: 200, type: 'application/xml; charset=utf-8', body: sitemap(await store.list()), cache: FRESH }
  if (route === 'share') return html(200, sharePage(key, UUID.test(key) ? await store.shared(key) : null))
  if (route === 'sheet') {
    const idStart = /(?:^|-)([0-9a-f]{8})$/i.exec(key)?.[1]?.toLowerCase()
    const w = idStart ? await store.sheet(idStart) : null
    if (!w || !isNamed(w)) return html(404, notFoundPage(), 'public, max-age=0, s-maxage=60')
    // One address per sheet, even after its title changes
    if (`/worksheets/${key}` !== sheetPath(w)) return { ...html(308, ''), location: sheetPath(w) }
    return html(200, sheetPage(w, await store.list()))
  }
  if (route === 'picture') {
    const [idStart, blockId] = key.split('/')
    const w = /^[0-9a-f]{8}$/.test(idStart) ? await store.sheet(idStart) : null
    const block = w && isNamed(w) ? (w.blocks as Row[]).find(b => b.type === 'figure' && b.id === blockId) : null
    const found = block && picture(block)
    return found ? { status: 200, type: found.type, body: found.bytes, cache: 'public, max-age=3600, s-maxage=86400' } : html(404, notFoundPage())
  }
  return html(404, notFoundPage())
}
