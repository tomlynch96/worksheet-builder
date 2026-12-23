// Splits a public worksheet page into A4 pages, the way the app does (src/utils/pagination.ts):
// blocks stay whole, except that a question can continue on the next page between its parts.
// Without this script the sheet is simply one long page.
(() => {
  const sheet = document.getElementById('sheet')
  const all = sheet?.firstElementChild
  if (!all) return
  const PAGE_HEIGHT = 987
  const blocks = [...all.children]

  // clientWidth, not innerWidth: a phone's innerWidth grows to fit the full-size sheet
  const fit = () => document.documentElement.style.setProperty('--a4-fit', Math.min(1, (document.documentElement.clientWidth - 16) / 794).toFixed(4))
  fit()
  window.addEventListener('resize', fit)

  // Space each element takes up, including the gap before the next one
  const heights = els => els.map((el, i) => i < els.length - 1
    ? els[i + 1].offsetTop - el.offsetTop
    : el.offsetHeight + parseFloat(getComputedStyle(el).marginBottom || '0'))

  function paginate() {
    all.replaceChildren(...blocks)
    sheet.replaceChildren(all)
    const blockHeights = heights(blocks)
    const partHeights = blocks.map(b => heights([...b.querySelectorAll('.pr-part')]))

    const pages = [[]]
    let used = 0
    const newPage = () => { pages.push([]); used = 0 }

    blocks.forEach((block, i) => {
      const parts = [...block.querySelectorAll('.pr-part')]
      if (!parts.length) {
        if (used + blockHeights[i] > PAGE_HEIGHT && pages.at(-1).length) newPage()
        pages.at(-1).push(block.cloneNode(true))
        used += blockHeights[i]
        return
      }
      const stem = blockHeights[i] - partHeights[i].reduce((a, b) => a + b, 0)
      let next = 0
      while (next < parts.length) {
        const continued = next > 0
        const top = continued ? 20 : stem
        if (used + top + partHeights[i][next] > PAGE_HEIGHT && pages.at(-1).length) newPage()
        let height = used + top
        const from = next
        do { height += partHeights[i][next]; next++ } while (next < parts.length && height + partHeights[i][next] <= PAGE_HEIGHT)

        const piece = block.cloneNode(true)
        ;[...piece.querySelectorAll('.pr-part')].forEach((p, j) => { if (j < from || j >= next) p.remove() })
        if (continued) {
          const label = document.createElement('div')
          label.className = 'pr-q-continuation'
          label.textContent = `Question ${parseInt(block.querySelector('.pr-q-num').textContent, 10)} (continued)`
          piece.replaceChildren(label, piece.querySelector('.pr-parts'))
        }
        pages.at(-1).push(piece)
        used = height
        if (next < parts.length) newPage()
      }
    })

    sheet.replaceChildren(...pages.filter(p => p.length).map(p => {
      const page = document.createElement('div')
      page.className = 'a4-page'
      page.append(...p)
      return page
    }))
  }

  // Again once pictures and the worksheet font are in, when the real heights are known
  paginate()
  document.fonts?.ready.then(paginate)
  window.addEventListener('load', paginate)
})()
