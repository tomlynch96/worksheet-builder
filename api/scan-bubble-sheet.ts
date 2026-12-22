import type { VercelRequest, VercelResponse } from '@vercel/node'
import { requireUser } from './_lib/require-user.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!await requireUser(req, res)) return

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return res.status(503).json({ error: 'ANTHROPIC_API_KEY is not set.' })

  const { imageBase64, imageMimeType, questionCount, versionCodes } = req.body as {
    imageBase64: string
    imageMimeType: string
    questionCount: number
    versionCodes: string[]
  }

  if (!imageBase64 || !questionCount || !versionCodes?.length) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const versionList = versionCodes.join(', ')

  const prompt = `This is a student's completed multiple choice bubble answer sheet.

The sheet has a version code printed near the top (e.g. "Version: A3F2-V2" or similar). The possible version codes for this quiz are: ${versionList}.

Read the version code printed on the sheet.

The sheet has ${questionCount} questions, each with 4 answer bubbles labelled A, B, C, D. The student should have filled in one bubble per question.

For each question (1 through ${questionCount}), give the letter of the filled bubble. Never guess:
- If no bubble is filled in, give "".
- If more than one bubble is filled in, give all their letters together, e.g. "AC".
- Ignore a bubble that has clearly been crossed out or rubbed out.
Always give exactly ${questionCount} answers.

Return ONLY valid JSON with no other text:
{"versionCode": "A3F2-V2", "answers": ["A", "C", "", "D", ...]}`

  try {
    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: imageMimeType || 'image/jpeg',
                data: imageBase64,
              },
            },
            { type: 'text', text: prompt },
          ],
        }],
      }),
    })

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text()
      console.error('[scan-bubble-sheet] Anthropic error:', anthropicRes.status, errText)
      return res.status(502).json({ error: `Vision API error ${anthropicRes.status}` })
    }

    const data = await anthropicRes.json() as { content: { type: string; text: string }[] }
    const raw = data.content[0]?.type === 'text' ? data.content[0].text : ''
    const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim()

    let parsed: { versionCode: string; answers: string[] }
    try {
      parsed = JSON.parse(text)
    } catch {
      console.error('[scan-bubble-sheet] JSON parse failed:', raw)
      return res.status(500).json({ error: 'Could not read bubble sheet — try a clearer photo' })
    }

    const detectedCode = String(parsed.versionCode ?? '').toUpperCase().trim()
    const versionCode = versionCodes.find(c => c.toUpperCase() === detectedCode)

    if (!versionCode) {
      return res.status(422).json({
        error: `Could not identify version code on sheet (read: "${detectedCode}"). Please retake the photo ensuring the version code is clearly visible.`,
      })
    }
    if (!Array.isArray(parsed.answers) || parsed.answers.length !== questionCount) {
      return res.status(422).json({ error: 'Could not read every question on the sheet. Please try a clearer photo.' })
    }

    // Marking happens in the app, which holds the answer key and lets the teacher correct a misread
    const answers = parsed.answers.map(a => {
      const letters = String(a ?? '').toUpperCase().replace(/[^A-Z]/g, '')
      return /^[A-D]+$/.test(letters) ? [...new Set(letters)].sort().join('') : ''
    })
    return res.status(200).json({ versionCode, answers })
  } catch (err) {
    console.error('[scan-bubble-sheet]', err)
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unknown error' })
  }
}
