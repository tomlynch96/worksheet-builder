// Checks the concept maps in src/data/concepts-*.ts against the spec data:
// every ref exists on its board, ids are unique, related ids resolve, and every
// compulsory spec point on each board is covered by at least one concept.
// Run: npm run check:concepts
import { getConcepts, CONCEPT_BOARDS, isOptionRef, refMatches, bookChapters, boardOptions } from '../src/data/concepts'
import { getSpecTopics } from '../src/data/qualifications'

const COURSES = ['alevel-physics']
let problems = 0
const bad = (msg: string) => { problems++; console.log('PROBLEM:', msg) }

for (const course of COURSES) {
  const concepts = getConcepts(course) ?? []
  const ids = new Set<string>()
  for (const c of concepts) {
    if (ids.has(c.id)) bad(`${course}: duplicate concept id ${c.id}`)
    ids.add(c.id)
  }
  for (const c of concepts) {
    for (const r of c.related ?? []) if (!ids.has(r)) bad(`${c.id}: related id ${r} does not exist`)
    for (const b of c.partial ?? []) if (!c.refs[b]?.length) bad(`${c.id}: marked partial on ${b} but has no ${b} refs`)
    if (!CONCEPT_BOARDS.some(b => c.refs[b]?.length)) bad(`${c.id}: no refs on any board`)
  }

  for (const board of CONCEPT_BOARDS) {
    const topics = getSpecTopics(course, board)
    if (!topics) { bad(`${course}: no spec data for ${board}`); continue }
    const known = new Set(topics.flatMap(t => [t.ref, ...t.points.map(p => p.ref)]))
    for (const c of concepts) for (const r of c.refs[board] ?? []) {
      if (!known.has(r)) bad(`${c.id}: ${board} ref "${r}" is not in the spec data`)
    }
    // Coverage: compulsory points no concept reaches (practical-skills sections excepted).
    const uncovered = topics.flatMap(t => t.points.map(p => p.ref))
      .filter(p => !isOptionRef(board, p))
      .filter(p => !concepts.some(c => c.refs[board]?.some(r => refMatches(r, p))))
    if (uncovered.length) console.log(`note: ${board} points with no concept (${uncovered.length}): ${uncovered.join(', ')}`)

    const opts = boardOptions(course, board)
    const chapters = bookChapters(course, board, { option: opts[0]?.prefix })
    const placed = chapters.reduce((n, ch) => n + ch.concepts.length, 0)
    console.log(`${course} ${board}: ${chapters.length} chapters, ${placed} worksheets${opts.length ? ` (with option ${opts[0].prefix} ${opts[0].title}; options: ${opts.map(o => o.prefix).join(' ')})` : ''}`)
  }
  console.log(`${course}: ${concepts.length} concepts (${concepts.filter(c => c.kind === 'practical').length} practicals)`)
}

if (problems) { console.log(`\n${problems} problem(s)`); process.exit(1) }
console.log('\nAll concept refs check out.')
