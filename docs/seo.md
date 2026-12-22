# Being found on Google

| Address | What a crawler gets | Made by |
|---|---|---|
| `/` | `index.html`, with the site's title, description and preview image | `index.html` |
| `/paper-physics` | the same file with its own title, description and address | `vite.config.ts` |
| `/worksheets/<title>-<id>` | a full HTML page for one library sheet | `api/pages.ts` |
| `/sitemap.xml` | the pages above | `api/pages.ts` |
| `/share/<id>` | `noindex`; apps that build link previews get the sheet's title | `vercel.json`, `api/pages.ts` |

- **Whose sheets:** library sheets from Tom's two accounts (`OPEN_WEB_AUTHORS` in `api/_lib/public-pages.ts`) that have a title or topic. Other teachers shared their sheets with signed-in teachers, so ask before adding anyone.
- **Same look as the app:** the page uses the app's worksheet markup and stylesheet, and `public/public-sheet.js` splits it into A4 pages. If `WorksheetPreview.tsx` changes, change `api/_lib/public-sheet.ts` with it.
- **No answers:** mark schemes, cloze words, correct options, hidden table cells and the numerical answers box never reach the page. `npm run test:pages` checks this.
- **Pictures:** diagrams made in the app, uploaded pictures (served from `/worksheets/pictures/<id>/<block>`) and Oak pictures, with their credit.
- **Answer lines** are always hidden here, whatever the sheet's own setting.
- **Access:** the pages use the public (anon) key, so row-level security applies.
- **Freshness:** pages are cached for ten minutes. Taking a sheet out of the library removes its page after the cache expires.
- **Main address:** `https://www.theworksheetproject.com`. `SITE_URL` in Vercel overrides it for `api/`; `index.html`, `vite.config.ts` and `public/robots.txt` hold it too.
