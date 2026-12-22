# Being found on Google

| Address | What a crawler gets | Made by |
|---|---|---|
| `/` | `index.html`, with the site's title, description and preview image | `index.html` |
| `/paper-physics` | the same file with its own title, description and address | `vite.config.ts` |
| `/worksheets/<title>-<id>` | a full HTML page for one library sheet | `api/pages.ts` |
| `/sitemap.xml` | the pages above | `api/pages.ts` |
| `/share/<id>` | `noindex`; apps that build link previews get the sheet's title | `vercel.json`, `api/pages.ts` |

- **Whose sheets:** only library sheets by the teachers in `OPEN_WEB_AUTHORS` (`api/_lib/public-pages.ts`). Other teachers shared their sheets with signed-in teachers, so ask before adding anyone.
- **No answers:** mark schemes, cloze words, correct options, hidden table cells and the numerical answers box never reach the page. `npm run test:pages` checks this.
- **Uploaded pictures** are left out, because we can't tell who owns them. Diagrams made in the app and Oak pictures (with their credit) are shown.
- **Access:** the pages use the public (anon) key, so row-level security applies.
- **Freshness:** pages are cached for ten minutes. Taking a sheet out of the library removes its page after the cache expires.
- **Main address:** `https://www.theworksheetproject.com`. `SITE_URL` in Vercel overrides it for `api/`; `index.html`, `vite.config.ts` and `public/robots.txt` hold it too.
