import { useEffect, useState, type ReactNode } from 'react'
import '../components/layout/Topbar.css'
import './LandingPage.css'

const AI_USE_SOURCE_URL = 'https://neu.org.uk/latest/press-releases/state-education-2026-ai'

// ── Example worksheet preview (Animal Cells, pre-seeded from Oak National Academy) ──
const WORKSHEET_PAGE_COUNT = 9
const WORKSHEET_PDF_URL = '/example-worksheet/animal-cells.pdf'
const pageImageUrl = (n: number) => `/example-worksheet/page-${n}.png`

function PdfClickThrough() {
  const [page, setPage] = useState(3) // page 1 is already on show in the hero
  const go = (delta: number) => setPage(p => Math.min(WORKSHEET_PAGE_COUNT, Math.max(1, p + delta)))

  return (
    <div className="pdf-preview">
      <a
        className="pdf-preview-frame"
        href={WORKSHEET_PDF_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open the full Animal Cells worksheet PDF in a new tab"
      >
        <img
          src={pageImageUrl(page)}
          alt={`Animal Cells worksheet, page ${page} of ${WORKSHEET_PAGE_COUNT}`}
          className="pdf-preview-img"
        />
        <span className="pdf-preview-expand">Open full PDF ↗</span>
      </a>

      <div className="pdf-preview-controls">
        <button
          type="button"
          className="pdf-preview-arrow"
          onClick={() => go(-1)}
          disabled={page === 1}
          aria-label="Previous page"
        >
          ‹
        </button>
        <span className="pdf-preview-count">Page {page} of {WORKSHEET_PAGE_COUNT}</span>
        <button
          type="button"
          className="pdf-preview-arrow"
          onClick={() => go(1)}
          disabled={page === WORKSHEET_PAGE_COUNT}
          aria-label="Next page"
        >
          ›
        </button>
      </div>

      <p className="pdf-preview-credit">
        Objectives, questions, misconceptions and images seeded from Oak National Academy lesson resources.
      </p>
    </div>
  )
}

// ── What a good worksheet looks like ────────────────────────────────────────

const PHILOSOPHY_POINTS = [
  {
    title: 'Starts super-easy',
    body: "Most independent practice fails because the class never really settles. Real, silent focus takes a few minutes to build, and any uncertainty about how to start ruins it. So early questions (often a quick recap of key facts) need to be unmissable.",
  },
  {
    title: 'Repeats the same idea, slightly differently',
    body: "As experts we badly underestimate how much repetition it takes to build fluency. The goal isn't 'until they get it right', it's 'until they can't get it wrong'.",
  },
  {
    title: 'Builds in complexity',
    body: "By the end, the same core idea is applied in far harder contexts. Not every pupil gets there, and that's fine. It's the only part of the lesson where pupils genuinely work at their own pace.",
  },
  {
    title: 'Keeps scientific skills embedded',
    body: "AI makes short knowledge questions trivial to generate. That can't come at the expense of graphs and diagrams, which is the real risk when teachers build their own resources from scratch.",
  },
]

function PhilosophySummary() {
  return (
    <div className="philosophy">
      <h3 className="philosophy-title">What I think a good worksheet looks like</h3>
      <ul className="philosophy-list">
        {PHILOSOPHY_POINTS.map(point => (
          <li key={point.title} className="philosophy-item">
            <span className="philosophy-item-title">{point.title}</span>
            <span className="philosophy-item-body">{point.body}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ── Hand-drawn artwork: Tom's doodles, cut from the original hero drawing ────

type DoodleName =
  | 'asterisks' | 'bulb' | 'plane' | 'rocket' | 'shooting-star' | 'smiley' | 'squiggle' | 'star' | 'sun'

function Doodle({ name, className = '' }: { name: DoodleName; className?: string }) {
  return <img src={`/doodles/${name}.svg`} alt="" aria-hidden="true" className={`doodle ${className}`} />
}

// Numbers drawn as pen strokes, to match the doodles
const NUMBER_STROKES = [
  'M25 23 C29 20 32 17 34 13 C34 25 33 37 34 49',
  'M21 22 C23 12 39 11 39 22 C39 32 27 39 20 48 C28 46 35 47 43 47',
  'M21 16 C28 11 40 13 38 22 C37 28 31 30 27 30 C34 29 42 33 40 41 C38 50 25 51 19 45',
  'M33 12 C30 21 26 29 20 37 C28 36 36 37 44 36 M36 26 C35 34 36 42 35 51',
  'M40 14 C35 15 30 14 25 15 C25 20 23 25 23 30 C30 25 41 28 41 37 C41 48 27 52 20 45',
]

function DrawnNumber({ n }: { n: number }) {
  return (
    <svg className="drawn-number" viewBox="0 0 64 64" aria-hidden="true">
      <path className="drawn-number-ring" d="M35 4 C17 2 4 15 5 33 C6 51 21 61 37 58 C53 55 62 42 59 27 C56 12 43 4 27 6" />
      <path d={NUMBER_STROKES[n - 1]} />
    </svg>
  )
}

// ── Problem → approach section ──────────────────────────────────────────────

interface ProblemSectionProps {
  id: string
  number: number
  title: string
  problem: ReactNode
  approach: ReactNode[]
  image: { src: string; alt: string; caption: string; width: number; height: number }
  doodle: DoodleName
  reverse?: boolean
  children?: ReactNode
}

function ProblemSection({ id, number, title, problem, approach, image, doodle, reverse, children }: ProblemSectionProps) {
  return (
    <section className={`problem${reverse ? ' problem--reverse' : ''}`} id={id}>
      <Doodle name={doodle} className="problem-doodle" />
      <div className="problem-inner">
        <div className="problem-copy">
          <DrawnNumber n={number} />
          <h2 className="problem-title">{title}</h2>
          <p className="problem-text">{problem}</p>
          <h3 className="problem-label">What I'm doing about it</h3>
          <ul className="problem-approach">
            {approach.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
        <figure className="shot">
          <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" className="shot-img" />
          <figcaption className="shot-caption">{image.caption}</figcaption>
        </figure>
      </div>
      {children}
    </section>
  )
}

// ── Top bar: in-page links, with the one for the section in view highlighted ──

const NAV_LINKS = [
  { id: 'example', label: 'Example' },
  { id: 'problems', label: 'The problems' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'why', label: 'Why paper' },
]

// Sections that belong to each nav link (the problems run from the contents list to problem 4)
const NAV_SECTIONS: Record<string, string> = {
  example: 'example',
  problems: 'problems',
  formatting: 'problems',
  sharing: 'problems',
  learning: 'problems',
  quality: 'problems',
  experiments: 'experiments',
  why: 'why',
}

function useActiveSection() {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const visible = new Map<string, number>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.set(entry.target.id, entry.boundingClientRect.top)
        else visible.delete(entry.target.id)
      }
      // The topmost section crossing the band in the middle of the screen wins
      let best: string | null = null
      let bestTop = Infinity
      for (const [id, top] of visible) {
        if (top < bestTop) { best = id; bestTop = top }
      }
      setActive(best ? NAV_SECTIONS[best] ?? null : null)
    }, { rootMargin: '-45% 0px -50% 0px' })

    for (const id of Object.keys(NAV_SECTIONS)) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  return active
}

const PROBLEMS = [
  { id: 'formatting', label: 'The formatting fights you' },
  { id: 'sharing', label: 'Everyone starts from scratch' },
  { id: 'learning', label: 'Edits teach the AI nothing' },
  { id: 'quality', label: 'Convenience beats excellence' },
  { id: 'experiments', label: 'Nobody is rethinking the worksheet' },
]

export function LandingPage() {
  const activeSection = useActiveSection()

  return (
    <div className="landing" id="top">

      {/* ── Top bar: same as the main app's topbar, different links ── */}
      <header className="topbar topbar--app">
        <a href="#top" className="topbar-brand">
          <span className="topbar-logo-clip">
            <img src="/logo.svg" className="topbar-logo" alt="The Worksheet Project" />
          </span>
        </a>
        <nav className="topbar-nav" aria-label="On this page">
          {NAV_LINKS.map(link => (
            <a
              key={link.id}
              className={`topbar-nav-link${activeSection === link.id ? ' topbar-nav-link--active' : ''}`}
              href={`#${link.id}`}
              aria-current={activeSection === link.id ? 'location' : undefined}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="topbar-right">
          <a className="landing-login" href="/onboarding">Log in</a>
          <a className="btn-download" href="/onboarding">Sign up</a>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="landing-hero" id="tagline">
        <Doodle name="asterisks" className="hero-asterisks" />
        <Doodle name="sun" className="hero-sun" />
        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <h1 className="landing-tagline-title">
              Teachers already use AI to make worksheets. What if that effort added up?
            </h1>
            <p className="landing-tagline-sub">
              The Worksheet Project is my open experiment in AI-assisted resource creation.
              It builds on teachers' work instead of throwing it away.
            </p>
            <p className="landing-tagline-sub">
              You build each science worksheet block by block, mark scheme included, and print it on A4.
            </p>
            <div className="landing-hero-actions">
              <a className="landing-cta" href="/onboarding">Sign up</a>
              <a className="landing-hero-link" href="#example">See an example worksheet ↓</a>
            </div>
          </div>
          <div className="hero-paper">
            <img src={pageImageUrl(4)} alt="" className="hero-sheet hero-sheet--under" />
            <img
              src={pageImageUrl(1)}
              alt="A printed Animal Cells worksheet with key information, a labelled cell diagram and a matching question"
              className="hero-sheet"
            />
            <Doodle name="plane" className="hero-plane" />
          </div>
        </div>
      </section>

      {/* ── Example output: what it actually makes ── */}
      <section className="landing-example" id="example">
        <div className="landing-example-inner">
          <h2 className="landing-section-title">Here's what it makes</h2>
          <p className="landing-section-sub">
            A real worksheet built in the tool. Click through the pages, or open the full PDF.
          </p>
          <div className="landing-showcase">
            <PdfClickThrough />
            <PhilosophySummary />
          </div>
        </div>
      </section>

      {/* ── Context + contents ── */}
      <section className="landing-context" id="problems">
        <div className="landing-context-inner">
          <p className="landing-context-lead">
            Making resources is{' '}
            <a href={AI_USE_SOURCE_URL} target="_blank" rel="noopener noreferrer">
              teachers' main interaction with AI
            </a>
            . But the way we do it now has five problems, and this project is my attempt at each of them.
          </p>
          <ol className="landing-contents">
            {PROBLEMS.map((p, i) => (
              <li key={p.id}>
                <a href={`#${p.id}`}>
                  <DrawnNumber n={i + 1} />
                  {p.label}
                  <span className="landing-contents-arrow" aria-hidden="true">↓</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ProblemSection
        id="formatting"
        number={1}
        title="The formatting fights you"
        problem="Ask a chatbot for a worksheet and the layout is different every time. By the time it's been wrestled into something printable, it would often have been quicker to start from scratch."
        approach={[
          'Every worksheet uses a fixed layout built from a small set of block types, each with sensible constraints.',
          'Removing or reordering a block is effortless. Mark schemes are stored with their question, so they move and disappear with it.',
          'What you see on the page is exactly what prints.',
          'AI requests deal with one block at a time, so nothing elsewhere on the worksheet changes underneath you.',
        ]}
        doodle="squiggle"
        image={{
          src: '/features/blocks.webp',
          alt: 'The block menu, listing question types such as Multiple choice, Cloze activity and Labelled diagram',
          caption: 'You choose the next block, so you make the pedagogical decision.',
          width: 1240,
          height: 957,
        }}
      />

      <ProblemSection
        id="sharing"
        number={2}
        title="Everyone starts from scratch"
        reverse
        problem="Teachers up and down the country make the same worksheet on the same topic, independently, every week. We keep producing mediocre resources instead of our efforts building towards something excellent for everyone."
        approach={[
          'Finished worksheets are shared publicly by default, tagged against specification points and searchable by keyword.',
          'Anyone can copy a worksheet into their own library and develop it further.',
          'Diagrams the AI draws are added automatically to an open, searchable library, where they can be adjusted (changing the values, for example) and reused.',
        ]}
        doodle="star"
        image={{
          src: '/features/library.webp',
          alt: 'The public library: worksheet cards tagged by spec point, exam board and tier',
          caption: 'The public library, filterable by spec point.',
          width: 1240,
          height: 850,
        }}
      />

      <ProblemSection
        id="learning"
        number={3}
        title="Edits teach the AI nothing"
        problem="Most editing happens outside the tool: in Word, on paper, in your head. Our preferences never feed back, so next time the AI makes exactly the same choices we just corrected."
        approach={[
          'Edits happen natively and are tracked, and you can leave a short note on why you changed something.',
          'AI reads those notes, generates insights about your style, and feeds them into the prompt whenever you generate a new worksheet.',
          'A star rating pulls the best resources through as exemplars for the prompt.',
        ]}
        doodle="bulb"
        image={{
          src: '/features/insights.webp',
          alt: 'AI-written insights about how a teacher edits their worksheets',
          caption: 'What the AI has learned from my own annotations.',
          width: 1240,
          height: 538,
        }}
      />

      <ProblemSection
        id="quality"
        number={4}
        title="Convenience beats excellence"
        reverse
        problem="Most platforms cater for convenience: one click, a whole worksheet, done. That's quick, but it rarely produces something genuinely excellent, and that's what's worth sharing."
        approach={[
          "It's designed with best practice in mind, and it does need your input: you decide how pupils will show their understanding of an idea, and in what sequence.",
          'Worked examples are generated to guide pupils through the process before they try it themselves.',
          'Graph and data blocks allow the careful embedding of key skills.',
          'Lists of bottom-line numerical answers encourage effective self-assessment and boost confidence.',
        ]}
        doodle="shooting-star"
        image={{
          src: '/features/graph.webp',
          alt: 'A question with a part-finished results table and a blank graph grid for pupils to plot on',
          caption: 'Graph blocks: AI seeds the data, you decide how much pupils do with it.',
          width: 1240,
          height: 1226,
        }}
      />

      <ProblemSection
        id="experiments"
        number={5}
        title="Nobody is rethinking the worksheet"
        problem="The worksheet itself hasn't changed in decades. AI makes it cheap to try ideas that used to be impractical, so I'm experimenting."
        approach={[
          "Self-marking follow-up multiple-choice quizzes: scannable bubble sheets, in as many versions as you need so you can be confident pupils aren't copying.",
          'A booklet generator that combines several worksheets into a single printed booklet.',
          'Schemes of learning: plan topics across the year, and recall questions on everything learnt so far are generated in an instant.',
        ]}
        doodle="rocket"
        image={{
          src: '/features/quiz.webp',
          alt: 'A pupil answer sheet marked through a phone camera, with ticks and a cross drawn over the answers',
          caption: 'Hold your phone over an answer sheet and it is marked on the spot.',
          width: 776,
          height: 634,
        }}
      >
        <div className="landing-videos">
          <h3 className="landing-videos-title">See it in action</h3>
          <div className="landing-videos-grid">
            <div className="landing-video-card">
              <div className="landing-video-embed">
                <iframe
                  src="https://www.youtube-nocookie.com/embed/kN-pWBYZXjs"
                  title="Graph features"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
              <p className="landing-video-card-title">Graph features</p>
            </div>
            <div className="landing-video-card">
              <div className="landing-video-embed">
                <iframe
                  src="https://www.youtube-nocookie.com/embed/aO1_hZk5_dE"
                  title="Follow-up quizzes"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
              <p className="landing-video-card-title">Follow-up quizzes</p>
            </div>
          </div>
        </div>
      </ProblemSection>

      {/* ── Why paper: personal note ── */}
      <section className="landing-why" id="why">
        <div className="landing-why-inner">
          <h2 className="landing-why-title">Why I'm building this</h2>
          <p>
            This is now my genuine go-to tool whenever I need a worksheet.
          </p>
          <p>
            I, and many others, want to keep student-facing AI and one-to-one devices out of
            classrooms. Pupils should be thinking on paper, not on screens. So everything here ends
            in something you print.
          </p>
          <p>
            But I'm still excited about the innovation AI can bring, especially putting the power of
            resource creation in the hands of teachers rather than publishers. If enough of us use
            it, share what we make and refine each other's work, the best version of every worksheet
            can rise to the top.
          </p>
          <p className="landing-why-sign">Tom</p>
        </div>
      </section>

      {/* ── Closing call to action ── */}
      <section className="landing-close">
        <Doodle name="smiley" className="close-smiley" />
        <h2 className="landing-close-title">Try it, and help shape what it becomes.</h2>
        <a className="landing-cta" href="/onboarding">Sign up</a>
        <p className="landing-close-login">
          Already have an account? <a href="/onboarding">Log in</a>
        </p>
      </section>

      <footer className="landing-footer">
        <a href="#top" className="landing-footer-brand">
          <img src="/logo.svg" className="landing-footer-logo" alt="The Worksheet Project" />
        </a>
        <nav className="landing-footer-links" aria-label="Footer">
          {NAV_LINKS.map(link => <a key={link.id} href={`#${link.id}`}>{link.label}</a>)}
          <a href="/paper-physics">Paper Physics</a>
          <a href="#top">Back to top ↑</a>
        </nav>
      </footer>

    </div>
  )
}
