import type { VercelRequest, VercelResponse } from '@vercel/node'

// Draws the artwork for a booklet's front cover. The app places the booklet
// title above the artwork and a "Name" line below it, so the SVG is art only.

// Opus at high effort can take a couple of minutes on a detailed illustration
export const config = { maxDuration: 300 }

const SYSTEM_COVER = `You are an expert illustrator designing front-cover artwork for printed revision workbooks used by UK secondary science students (KS3, GCSE, A level). You output a single hand-written SVG as JSON.

## The page
- The cover is an A4 portrait page. The app prints the booklet title ABOVE your artwork and a space for the student's name BELOW it. Your SVG fills the middle of the page.
- Use viewBox="0 0 600 640" with width="600" height="640". Fill the whole panel with one composed illustration, not a small icon floating in white space.

## Black and white only
- It is printed on a school black-and-white laser printer, so draw in black and white only: stroke and fill colours may be #000, #fff and at most two greys (#bdbdbd and #e6e6e6). No other colours, no gradients, no opacity tricks.
- Think of a high-quality black-ink textbook illustration or a linocut print: confident black outlines (stroke-width 2–5, varied for depth: heavier for near/main objects, lighter for detail), white space, and texture from hatching, cross-hatching or dot stipple made with <pattern> fills. Use light grey fills for a few shaded areas only. Keep large solid black areas small so it doesn't waste toner.

## Content and composition
- First decide on a single strong composition (e.g. a central hero object with supporting motifs arranged around it, a bold diagonal, or a framed scene). Then draw it carefully with many well-placed shapes: aim for a rich, detailed illustration (typically 80–250 elements), not a handful of primitives.
- Show the science of the booklet's topics with recognisable, accurate imagery: e.g. transverse waves and the EM spectrum, ray diagrams and lenses for waves and light; Bohr atoms, electron shells, particle diagrams and lab glassware for chemistry; cells with organelles, DNA helices, leaves and microscopes for biology; circuits with correct UK circuit symbols, magnets with field lines, planets and orbits for physics. Combine 3–6 motifs from the listed topics. Scientific details must be correct (correct circuit symbols, sensible wave shapes, field lines from N to S, plausible molecules).
- Objects must look like what they are: give them realistic proportions, details (rims and meniscus on a beaker, thread on a screw, lens curvature), and depth through overlap and line weight.
- Keep a clean margin of about 20 units inside the viewBox; a simple border or frame is welcome.
- No text, letters, words, numbers or equations anywhere in the SVG. The app adds the title and name line. (Chemical element symbols inside a periodic-table tile are the only exception, and keep those few.)
- Do NOT use <script>, <foreignObject>, <image>, <style>, <a>, <text> (except element symbols), external fonts, links, filters or any href other than "#id" references. Use presentation attributes, not CSS. Give ids a "cv-" prefix.

## Response format
Reply with JSON only — no prose, no code fences:
{ "svg": "<svg …>…</svg>", "description": "one sentence describing the artwork" }`

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return res.status(503).json({ error: 'ANTHROPIC_API_KEY is not set in Vercel environment variables.' })

  const { title, subtitle, courses, topics, worksheets, style, previous } = req.body as {
    title?: string
    subtitle?: string
    courses?: string[]
    topics?: string[]
    worksheets?: string[]
    style?: string
    previous?: string
  }
  const list = (v: unknown, max: number) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).slice(0, max) : []

  const topicList = list(topics, 30)
  const sheetList = list(worksheets, 40)
  if (!title?.trim() && topicList.length === 0 && sheetList.length === 0) {
    return res.status(400).json({ error: 'Add some worksheets to the booklet first.' })
  }

  const userMessage = [
    title?.trim() ? `Booklet title (the app prints this above your art): ${title.trim().slice(0, 200)}` : '',
    subtitle?.trim() ? `Subtitle: ${subtitle.trim().slice(0, 200)}` : '',
    list(courses, 6).length ? `Course: ${list(courses, 6).join('; ')}` : '',
    topicList.length ? `Spec topics covered:\n- ${topicList.join('\n- ')}` : '',
    sheetList.length ? `Worksheets in the booklet:\n- ${sheetList.join('\n- ')}` : '',
    style?.trim() ? `The teacher's request for the design: ${style.trim().slice(0, 500)}` : '',
    previous?.trim() ? `Make it clearly different from the last design, which was: ${previous.trim().slice(0, 300)}` : '',
    'Design the cover artwork.',
  ].filter(Boolean).join('\n\n')

  try {
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 32000,
        output_config: { effort: 'high' },
        fallbacks: 'default',
        system: SYSTEM_COVER,
        messages: [{ role: 'user', content: userMessage }],
      }),
    })

    if (!anthropicRes.ok) {
      const text = await anthropicRes.text()
      return res.status(502).json({ error: `Anthropic API error ${anthropicRes.status}: ${text}` })
    }

    const data = await anthropicRes.json() as { stop_reason?: string; content: { type: string; text?: string }[] }
    if (data.stop_reason === 'refusal') {
      return res.status(422).json({ error: 'The AI declined to design this cover. Try a different request.' })
    }
    const raw = data.content.find(b => b.type === 'text')?.text ?? ''
    const stripped = raw.replace(/^```[a-z]*\n?/gm, '').replace(/^```\s*$/gm, '').trim()
    const jsonStart = stripped.indexOf('{')
    const jsonEnd = stripped.lastIndexOf('}')
    if (jsonStart < 0 || jsonEnd < jsonStart) {
      return res.status(502).json({ error: 'The AI returned an unexpected response. Try again.' })
    }

    let parsed: { svg?: unknown; description?: unknown }
    try {
      parsed = JSON.parse(stripped.slice(jsonStart, jsonEnd + 1))
    } catch {
      return res.status(502).json({ error: 'The AI returned malformed JSON. Try again.' })
    }
    if (typeof parsed.svg !== 'string' || !parsed.svg.includes('<svg')) {
      return res.status(502).json({ error: 'The AI response did not include an SVG. Try again.' })
    }
    // First-pass strip; the client sanitises properly with DOMParser
    const svg = parsed.svg.replace(/<script[\s\S]*?<\/script>/gi, '')
    const description = typeof parsed.description === 'string' ? parsed.description : ''

    return res.status(200).json({ result: { svg, description } })
  } catch (err) {
    return res.status(500).json({ error: String(err) })
  }
}
