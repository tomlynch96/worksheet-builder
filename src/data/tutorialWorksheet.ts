import type { Worksheet } from '../types/worksheet'

const b = (s: string) => `tutorial-${s}`

// The sheet a new teacher lands on after the welcome message. It shows one of
// every block type, simplest first, and follows the house defaults: no name,
// date or class lines, no instructions block and answer lines off.

const ARROW_DEFS =
  '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
  '<path d="M0 0 L10 5 L0 10 z" fill="#000"/></marker></defs>'

// Labelled diagram: the forces on a box being pushed. No label words in the
// SVG; the boxes are drawn by the site at the end of each arrow.
const FORCES_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">' +
  ARROW_DEFS +
  '<line x1="40" y1="230" x2="560" y2="230" stroke="#000" stroke-width="2.5"/>' +
  '<rect x="250" y="150" width="100" height="80" fill="#d9d9d9" stroke="#000" stroke-width="2.5"/>' +
  '<line x1="300" y1="190" x2="300" y2="318" stroke="#000" stroke-width="2.5" marker-end="url(#arrow)"/>' +
  '<line x1="300" y1="150" x2="300" y2="62" stroke="#000" stroke-width="2.5" marker-end="url(#arrow)"/>' +
  '<line x1="350" y1="190" x2="468" y2="190" stroke="#000" stroke-width="2.5" marker-end="url(#arrow)"/>' +
  '<line x1="250" y1="210" x2="132" y2="210" stroke="#000" stroke-width="2.5" marker-end="url(#arrow)"/>' +
  '</svg>'

// Figure with editable values: {{force}} and {{mass}} can be changed in the
// editor without redrawing.
const PULL_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="240" viewBox="0 0 600 240">' +
  ARROW_DEFS +
  '<line x1="40" y1="190" x2="560" y2="190" stroke="#000" stroke-width="2.5"/>' +
  '<rect x="180" y="100" width="140" height="90" fill="#d9d9d9" stroke="#000" stroke-width="2.5"/>' +
  '<text x="250" y="152" font-family="Arial, Helvetica, sans-serif" font-size="22" text-anchor="middle">{{mass}}</text>' +
  '<line x1="320" y1="145" x2="480" y2="145" stroke="#000" stroke-width="2.5" marker-end="url(#arrow)"/>' +
  '<text x="400" y="128" font-family="Arial, Helvetica, sans-serif" font-size="22" text-anchor="middle">{{force}}</text>' +
  '</svg>'

const GRAPH_OPTS = {
  showXLabel: true,
  showYLabel: true,
  showXScale: true,
  showYScale: true,
  omitRows: [],
  showFitLine: false,
  linkedDataId: null,
}

export const TUTORIAL_WORKSHEET: Worksheet = {
  id: 'tutorial-placeholder',
  blocks: [
    {
      id: b('header'),
      type: 'header',
      title: 'Tutorial Sheet — explore the editor',
      topic: 'Forces and Motion',
      examBoard: 'AQA',
      tier: 'higher',
      showName: false,
      showDate: false,
      showClass: false,
      showLines: false,
      showTotalMarks: true,
    },
    {
      id: b('information'),
      type: 'information',
      heading: 'Information block',
      content:
        '<p>This sheet has one of every block, simplest first. Click any block to edit it, drag blocks to reorder them, ' +
        'and use <strong>+ Add block</strong> to add more.</p>' +
        '<p>Use an Information block for key facts or equations, e.g. <strong>resultant force = mass × acceleration</strong> (F = m a).</p>' +
        '<p>Name, date and class lines, and answer lines, are off by default. Turn them on in the header block or with the lines button at the top.</p>',
    },
    {
      id: b('cloze'),
      type: 'cloze',
      heading: 'Cloze block: wrap a word in [square brackets] to make it a blank. Fill in the blanks using the words in the box.',
      text:
        'A [force] is a push or a pull. Force is measured in [newtons]. ' +
        'When the forces on an object are [balanced], it stays still or moves at a constant [speed].',
      showWordBank: true,
    },
    {
      id: b('match'),
      type: 'match_them_up',
      heading: 'Match them up block: write each pair correctly and the site shuffles the right-hand side. Draw a line to match each quantity to its unit.',
      items: [
        { id: b('m1'), left: 'Force', right: 'newton (N)' },
        { id: b('m2'), left: 'Mass', right: 'kilogram (kg)' },
        { id: b('m3'), left: 'Acceleration', right: 'metre per second squared (m/s²)' },
        { id: b('m4'), left: 'Speed', right: 'metre per second (m/s)' },
      ],
    },
    {
      id: b('mcq'),
      type: 'multiple_choice',
      stem: 'Multiple choice block: tick the right answer in the editor. It shows on the mark scheme, not the worksheet. Which is the unit of force?',
      marks: 1,
      options: ['joule', 'newton', 'watt', 'kilogram'],
      correctIndex: 1,
      markScheme: 'B — newton [1]',
    },
    {
      id: b('mcq-multi'),
      type: 'multiple_choice',
      stem: 'A multiple choice block can have more than one right answer. Which <strong>two</strong> of these are forces?',
      marks: 2,
      options: ['weight', 'mass', 'friction', 'speed'],
      correctIndex: 0,
      correctIndices: [0, 2],
      markScheme: 'A [1]; C [1]',
    },
    {
      id: b('order'),
      type: 'order_steps',
      heading: 'Order the steps block: write the steps in order and the site shuffles them. Number these steps for finding the acceleration of a trolley.',
      steps: [
        'Measure the mass of the trolley.',
        'Pull the trolley with a constant force.',
        'Use light gates to measure its acceleration.',
        'Repeat with different forces.',
      ],
    },
    {
      id: b('labelled'),
      type: 'labelled_diagram',
      heading: 'Labelled diagram block: pupils fill in the empty boxes, and the mark scheme shows the labels. Label the forces on the box using the words in the box.',
      svg: FORCES_SVG,
      labels: [
        { id: b('l1'), text: 'weight', x: 312, y: 318, anchor: 'start' },
        { id: b('l2'), text: 'normal contact force', x: 312, y: 62, anchor: 'start' },
        { id: b('l3'), text: 'push', x: 478, y: 190, anchor: 'start' },
        { id: b('l4'), text: 'friction', x: 122, y: 210, anchor: 'end' },
      ],
      showLabelBank: true,
      size: 'medium',
    },
    {
      id: b('worked-example'),
      type: 'worked_example',
      title: 'Worked example block: a model answer before pupils try one',
      steps: [
        'A 2.0 kg trolley accelerates at 3.0 m/s². Calculate the resultant force.',
        'Equation: F = m a',
        'Substitute: F = 2.0 × 3.0',
        'Answer: F = 6.0 N',
      ],
    },
    {
      id: b('figure'),
      type: 'figure',
      caption: 'Figure 1: A box pulled across a smooth floor',
      size: 'medium',
      diagram: {
        template: PULL_SVG,
        variables: [
          { key: 'mass', label: 'Mass', value: '3.0', unit: 'kg' },
          { key: 'force', label: 'Force', value: '12', unit: 'N' },
        ],
        title: 'Box pulled by a single horizontal force',
        description: 'A box of given mass on a floor, pulled to the right by a labelled force arrow.',
        topics: ['Forces and Motion'],
      },
    },
    {
      id: b('q1'),
      type: 'question',
      stem:
        'Question block, with Figure 1 attached. Figure blocks can be an uploaded image or a drawn diagram whose numbers you can change. ' +
        'Calculate the acceleration of the box in Figure 1.',
      marks: 2,
      lines: 3,
      parts: [],
      attachedFigureId: b('figure'),
      markScheme: 'a = F / m = 12 / 3.0 [1]; a = 4.0 m/s² [1]',
      numericalAnswer: '4',
    },
    {
      id: b('table'),
      type: 'data',
      heading: 'Table 1: Force and acceleration of a 2.0 kg trolley',
      columns: [
        { label: 'Force', unit: 'N' },
        { label: 'Acceleration', unit: 'm/s²' },
      ],
      rows: [
        ['2.0', '1.0'],
        ['4.0', '2.1'],
        ['6.0', '2.9'],
        ['8.0', '4.0'],
        ['10.0', '5.1'],
      ],
      display: 'table',
      hiddenCells: ['3,1', '4,1'],
      graph: { ...GRAPH_OPTS, xCol: 0, yCol: 1, fitType: 'linear' },
    },
    {
      id: b('graph'),
      type: 'data',
      heading: 'Graph 1: Acceleration against force',
      columns: [
        { label: 'Force', unit: 'N' },
        { label: 'Acceleration', unit: 'm/s²' },
      ],
      rows: [],
      display: 'graph',
      graph: { ...GRAPH_OPTS, xCol: 0, yCol: 1, omitRows: [2, 3, 4], fitType: 'linear', linkedDataId: b('table') },
    },
    {
      id: b('q2'),
      type: 'question',
      stem:
        'A question with parts, with Table 1 and Graph 1 attached. Data blocks can be tables, line graphs or bar charts; ' +
        'hidden table cells and unplotted points become work for pupils. A student pulled a 2.0 kg trolley with different forces.',
      marks: 0,
      lines: 0,
      attachedDataIds: [b('table'), b('graph')],
      markScheme: '',
      parts: [
        {
          id: b('q2a'),
          label: 'a',
          stem: 'Use F = m a to complete Table 1.',
          marks: 2,
          lines: 2,
          markScheme: '4.0 [1]; 5.0 [1]',
        },
        {
          id: b('q2b'),
          label: 'b',
          stem: 'Plot the remaining points on Graph 1 and draw a line of best fit.',
          marks: 2,
          lines: 1,
          markScheme: 'Points plotted correctly [1]; straight line through the origin [1]',
        },
        {
          id: b('q2c'),
          label: 'c',
          stem: 'Describe the relationship between force and acceleration.',
          marks: 1,
          lines: 2,
          markScheme: 'Acceleration is directly proportional to force [1]',
        },
      ],
    },
    {
      id: b('bar'),
      type: 'data',
      heading: 'Chart 1: Braking distance at 50 km/h',
      columns: [
        { label: 'Vehicle', unit: '' },
        { label: 'Braking distance', unit: 'm' },
      ],
      rows: [
        ['Car', '14'],
        ['Van', '18'],
        ['Lorry', '26'],
      ],
      display: 'bar',
      graph: { ...GRAPH_OPTS, xCol: 0, yCol: 1, fitType: 'none' },
    },
    {
      id: b('q3'),
      type: 'question',
      stem: 'Data block shown as a bar chart. Use Chart 1 to give the braking distance of the lorry.',
      marks: 1,
      lines: 1,
      parts: [],
      attachedDataId: b('bar'),
      markScheme: '26 m [1]',
      numericalAnswer: '26',
    },
    {
      id: b('spacer'),
      type: 'spacer',
      size: 'small',
    },
    {
      id: b('numerical'),
      type: 'numerical_answers',
      heading: 'Numerical answers block: every numerical answer on the sheet, scrambled, so pupils can check their work',
    },
  ],
}
