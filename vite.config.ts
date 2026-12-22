import { defineConfig, type Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'

// Crawlers and link previews read the HTML before any script runs, so the public Paper
// Physics page gets its own copy of index.html with its own title, description and address
// (vercel.json serves it at /paper-physics).
const HOME_TITLE = 'Free science worksheets for UK teachers | The Worksheet Project'
const PAPER_PHYSICS = {
  title: 'Paper Physics: an A Level physics workbook | The Worksheet Project',
  description: 'The full AS and A Level physics course as one printed workbook, built in small steps. Read the preview chapter on quantum physics and join the waitlist.',
}

// The public worksheet pages (api/_lib/public-sheet.ts) are made outside the app, so they
// load the worksheet stylesheet from a fixed address.
function worksheetCss(): Plugin {
  return {
    name: 'worksheet-preview-css',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'worksheet-preview.css', source: readFileSync('src/components/preview/WorksheetPreview.css', 'utf8') })
    },
  }
}

function paperPhysicsHtml(): Plugin {
  return {
    name: 'paper-physics-html',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html']
      if (index?.type !== 'asset') this.error('index.html was not built')
      const source = String(index.source)
      const description = /<meta name="description" content="([^"]*)"/.exec(source)?.[1]
      if (!description || !source.includes(HOME_TITLE)) this.error('index.html: title or description has changed, update vite.config.ts')
      this.emitFile({
        type: 'asset',
        fileName: 'paper-physics.html',
        source: source
          .replaceAll(HOME_TITLE, PAPER_PHYSICS.title)
          .replaceAll(description, PAPER_PHYSICS.description)
          .replaceAll('href="https://www.theworksheetproject.com/"', 'href="https://www.theworksheetproject.com/paper-physics"')
          .replaceAll('content="https://www.theworksheetproject.com/"', 'content="https://www.theworksheetproject.com/paper-physics"'),
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), paperPhysicsHtml(), worksheetCss()],
})
