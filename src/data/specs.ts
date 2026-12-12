import { edexcelALevelPhysicsTopics } from './specs-alevel-edexcel'
import { aqaALevelPhysicsTopics } from './specs-alevel-aqa'
import { ocrALevelPhysicsTopics } from './specs-alevel-ocr'
import { wjecALevelPhysicsTopics } from './specs-alevel-wjec'
import { aqaGCSEBiologyTopics, aqaGCSEChemistryTopics, aqaGCSEPhysicsTopics } from './specs-gcse-aqa'
import { edexcelGCSEBiologyTopics, edexcelGCSEChemistryTopics, edexcelGCSEPhysicsTopics } from './specs-gcse-edexcel'
import { ocrGatewayGCSEBiologyTopics, ocrGatewayGCSEChemistryTopics, ocrGatewayGCSEPhysicsTopics } from './specs-gcse-ocr'
import { wjecGCSEBiologyTopics, wjecGCSEChemistryTopics, wjecGCSEPhysicsTopics } from './specs-gcse-wjec'

export interface SpecPoint {
  ref: string
  title: string
}

export interface SpecTopic {
  ref: string
  title: string
  points: SpecPoint[]
}

export interface Qualification {
  id: string
  label: string
  shortLabel: string
  topics: SpecTopic[]
}


const exploringScience7Topics: SpecTopic[] = [
  {
    ref: '7A', title: 'Cells, tissues, organs and systems',
    points: [
      { ref: '7Aa', title: 'Life processes' },
      { ref: '7Ab', title: 'Organs' },
      { ref: '7Ac', title: 'Tissues' },
      { ref: '7Ad', title: 'Cells' },
      { ref: '7Ae', title: 'Organ systems' },
    ],
  },
  {
    ref: '7B', title: 'Sexual reproduction in animals',
    points: [
      { ref: '7Ba', title: 'Animal sexual reproduction' },
      { ref: '7Bb', title: 'Reproductive organs' },
      { ref: '7Bc', title: 'Becoming pregnant' },
      { ref: '7Bd', title: 'Gestation and birth' },
      { ref: '7Be', title: 'Growing up' },
    ],
  },
  {
    ref: '7C', title: 'Muscles and bones',
    points: [
      { ref: '7Ca', title: 'Muscles and breathing' },
      { ref: '7Cb', title: 'Muscles and blood' },
      { ref: '7Cc', title: 'The skeleton' },
      { ref: '7Cd', title: 'Muscles and moving' },
      { ref: '7Ce', title: 'Drugs' },
    ],
  },
  {
    ref: '7D', title: 'Ecosystems',
    points: [
      { ref: '7Da', title: 'Variation' },
      { ref: '7Db', title: 'Adaptations' },
      { ref: '7Dc', title: 'Effects of the environment' },
      { ref: '7Dd', title: 'Effects on the environment' },
      { ref: '7De', title: 'Transfers in food chains' },
    ],
  },
  {
    ref: '7E', title: 'Mixtures and separation',
    points: [
      { ref: '7Ea', title: 'Mixtures' },
      { ref: '7Eb', title: 'Solutions' },
      { ref: '7Ec', title: 'Evaporation' },
      { ref: '7Ed', title: 'Chromatography' },
      { ref: '7Ee', title: 'Distillation' },
    ],
  },
  {
    ref: '7F', title: 'Acids and alkalis',
    points: [
      { ref: '7Fa', title: 'Hazards' },
      { ref: '7Fb', title: 'Indicators' },
      { ref: '7Fc', title: 'Acidity and alkalinity' },
      { ref: '7Fd', title: 'Neutralisation' },
      { ref: '7Fe', title: 'Neutralisation in daily life' },
    ],
  },
  {
    ref: '7G', title: 'The particle model',
    points: [
      { ref: '7Ga', title: 'Solids, liquids and gases' },
      { ref: '7Gb', title: 'Particles' },
      { ref: '7Gc', title: 'Brownian motion' },
      { ref: '7Gd', title: 'Diffusion' },
      { ref: '7Ge', title: 'Air pressure' },
    ],
  },
  {
    ref: '7H', title: 'Atoms, elements and molecules',
    points: [
      { ref: '7Ha', title: 'The air we breathe' },
      { ref: '7Hb', title: "Earth's elements" },
      { ref: '7Hc', title: 'Metals and non-metals' },
      { ref: '7Hd', title: 'Making compounds' },
      { ref: '7He', title: 'Chemical reactions' },
    ],
  },
  {
    ref: '7I', title: 'Energy',
    points: [
      { ref: '7Ia', title: 'Energy and changes' },
      { ref: '7Ib', title: 'Energy transfers and stores' },
      { ref: '7Ic', title: 'Fuels' },
      { ref: '7Id', title: 'Other energy resources' },
      { ref: '7Ie', title: 'Using resources' },
    ],
  },
  {
    ref: '7J', title: 'Current electricity',
    points: [
      { ref: '7Ja', title: 'Switches and current' },
      { ref: '7Jb', title: 'Models for circuits' },
      { ref: '7Jc', title: 'Series and parallel circuits' },
      { ref: '7Jd', title: 'Changing the current' },
      { ref: '7Je', title: 'Using electricity' },
    ],
  },
  {
    ref: '7K', title: 'Forces',
    points: [
      { ref: '7Ka', title: 'Forces' },
      { ref: '7Kb', title: 'Springs' },
      { ref: '7Kc', title: 'Friction' },
      { ref: '7Kd', title: 'Pressure' },
      { ref: '7Ke', title: 'Balanced and unbalanced forces' },
    ],
  },
  {
    ref: '7L', title: 'Sound',
    points: [
      { ref: '7La', title: 'Making sounds' },
      { ref: '7Lb', title: 'Moving sounds' },
      { ref: '7Lc', title: 'Detecting sounds' },
      { ref: '7Ld', title: 'Using sound' },
      { ref: '7Le', title: 'Comparing waves' },
    ],
  },
]

// ── Pearson Exploring Science International Year 8 ────────────────────────────

const exploringScience8Topics: SpecTopic[] = [
  {
    ref: '8A', title: 'Food and nutrition',
    points: [
      { ref: '8Aa', title: 'Nutrients' },
      { ref: '8Ab', title: 'Uses of nutrients' },
      { ref: '8Ac', title: 'Balanced diets' },
      { ref: '8Ad', title: 'Digestion' },
      { ref: '8Ae', title: 'Absorption' },
    ],
  },
  {
    ref: '8B', title: 'Plants and their reproduction',
    points: [
      { ref: '8Ba', title: 'Classification and biodiversity' },
      { ref: '8Bb', title: 'Types of reproduction' },
      { ref: '8Bc', title: 'Pollination' },
      { ref: '8Bd', title: 'Fertilisation and dispersal' },
      { ref: '8Be', title: 'Germination and growth' },
    ],
  },
  {
    ref: '8C', title: 'Breathing and respiration',
    points: [
      { ref: '8Ca', title: 'Aerobic respiration' },
      { ref: '8Cb', title: 'Gas exchange system' },
      { ref: '8Cc', title: 'Getting oxygen' },
      { ref: '8Cd', title: 'Comparing gas exchange' },
      { ref: '8Ce', title: 'Anaerobic respiration' },
    ],
  },
  {
    ref: '8D', title: 'Unicellular organisms',
    points: [
      { ref: '8Da', title: 'Unicellular or multicellular' },
      { ref: '8Db', title: 'Microscopic fungi' },
      { ref: '8Dc', title: 'Bacteria' },
      { ref: '8Dd', title: 'Protoctists' },
      { ref: '8De', title: 'Decomposers and carbon' },
    ],
  },
  {
    ref: '8E', title: 'Combustion',
    points: [
      { ref: '8Ea', title: 'Burning fuels' },
      { ref: '8Eb', title: 'Oxidation' },
      { ref: '8Ec', title: 'Fire safety' },
      { ref: '8Ed', title: 'Air pollution' },
      { ref: '8Ee', title: 'Global warming' },
    ],
  },
  {
    ref: '8F', title: 'The periodic table',
    points: [
      { ref: '8Fa', title: "Dalton's atomic model" },
      { ref: '8Fb', title: 'Chemical properties' },
      { ref: '8Fc', title: "Mendeleev's table" },
      { ref: '8Fd', title: 'Physical trends' },
      { ref: '8Fe', title: 'Chemical trends' },
    ],
  },
  {
    ref: '8G', title: 'Metals and their uses',
    points: [
      { ref: '8Ga', title: 'Metal properties' },
      { ref: '8Gb', title: 'Corrosion' },
      { ref: '8Gc', title: 'Metals and water' },
      { ref: '8Gd', title: 'Metals and acids' },
      { ref: '8Ge', title: 'Pure metals and alloys' },
    ],
  },
  {
    ref: '8H', title: 'Rocks',
    points: [
      { ref: '8Ha', title: 'Rocks and their uses' },
      { ref: '8Hb', title: 'Igneous and metamorphic rocks' },
      { ref: '8Hc', title: 'Weathering and erosion' },
      { ref: '8Hd', title: 'Sedimentary rocks' },
      { ref: '8He', title: 'Materials in the Earth' },
    ],
  },
  {
    ref: '8I', title: 'Fluids',
    points: [
      { ref: '8Ia', title: 'The particle model' },
      { ref: '8Ib', title: 'Changing state' },
      { ref: '8Ic', title: 'Pressure in fluids' },
      { ref: '8Id', title: 'Floating and sinking' },
      { ref: '8Ie', title: 'Drag' },
    ],
  },
  {
    ref: '8J', title: 'Light',
    points: [
      { ref: '8Ja', title: 'Light on the move' },
      { ref: '8Jb', title: 'Reflection' },
      { ref: '8Jc', title: 'Refraction' },
      { ref: '8Jd', title: 'Cameras and eyes' },
      { ref: '8Je', title: 'Colour' },
    ],
  },
  {
    ref: '8K', title: 'Energy transfers',
    points: [
      { ref: '8Ka', title: 'Temperature changes' },
      { ref: '8Kb', title: 'Transferring energy' },
      { ref: '8Kc', title: 'Controlling transfers' },
      { ref: '8Kd', title: 'Power and efficiency' },
      { ref: '8Ke', title: 'Paying for energy' },
    ],
  },
  {
    ref: '8L', title: 'Earth and space',
    points: [
      { ref: '8La', title: 'Gathering the evidence' },
      { ref: '8Lb', title: 'Seasons' },
      { ref: '8Lc', title: 'Magnetic Earth' },
      { ref: '8Ld', title: 'Gravity in space' },
      { ref: '8Le', title: 'Beyond the Solar System' },
    ],
  },
]

// ── Pearson Exploring Science International Year 9 ────────────────────────────

const exploringScience9Topics: SpecTopic[] = [
  {
    ref: '9A', title: 'Genetics and evolution',
    points: [
      { ref: '9Aa', title: 'Environmental variation' },
      { ref: '9Ab', title: 'Inherited variation' },
      { ref: '9Ac', title: 'DNA' },
      { ref: '9Ad', title: 'Genes and extinction' },
      { ref: '9Ae', title: 'Natural selection' },
    ],
  },
  {
    ref: '9B', title: 'Plant growth',
    points: [
      { ref: '9Ba', title: 'Reactions in plants' },
      { ref: '9Bb', title: 'Plant adaptations' },
      { ref: '9Bc', title: 'Plant products' },
      { ref: '9Bd', title: 'Growing crops' },
      { ref: '9Be', title: 'Farming problems' },
    ],
  },
  {
    ref: '9C', title: 'Biology transition to further study',
    points: [
      { ref: '9Ca', title: 'Diseases' },
      { ref: '9Cb', title: 'Control systems' },
      { ref: '9Cc', title: 'Testing medicines' },
      { ref: '9Cd', title: 'Ecology' },
      { ref: '9Ce', title: 'In and out' },
    ],
  },
  {
    ref: '9E', title: 'Making materials',
    points: [
      { ref: '9Ea', title: 'About ceramics' },
      { ref: '9Eb', title: 'Polymers' },
      { ref: '9Ec', title: 'Composite materials' },
      { ref: '9Ed', title: 'Problems with materials' },
      { ref: '9Ee', title: 'Recycling materials' },
    ],
  },
  {
    ref: '9F', title: 'Reactivity',
    points: [
      { ref: '9Fa', title: 'Types of explosion' },
      { ref: '9Fb', title: 'Reactivity' },
      { ref: '9Fc', title: 'Energy and reactions' },
      { ref: '9Fd', title: 'Displacement' },
      { ref: '9Fe', title: 'Extracting metals' },
    ],
  },
  {
    ref: '9G', title: 'Chemistry transition to further study',
    points: [
      { ref: '9Ga', title: 'Ions' },
      { ref: '9Gb', title: 'Energy transfers' },
      { ref: '9Gc', title: 'Rates of reaction' },
      { ref: '9Gd', title: 'Chemical equations' },
      { ref: '9Ge', title: 'Equilibria' },
    ],
  },
  {
    ref: '9I', title: 'Forces and motion',
    points: [
      { ref: '9Ia', title: 'Forces and movement' },
      { ref: '9Ic', title: 'Speed' },
      { ref: '9Id', title: 'Turning forces' },
      { ref: '9Ie', title: 'More machines' },
    ],
  },
  {
    ref: '9J', title: 'Force fields and electromagnets',
    points: [
      { ref: '9Ja', title: 'Force fields' },
      { ref: '9Jb', title: 'Static electricity' },
      { ref: '9Jc', title: 'Current electricity' },
      { ref: '9Jd', title: 'Resistance' },
      { ref: '9Je', title: 'Electromagnets' },
    ],
  },
  {
    ref: '9K', title: 'Physics transition to further study',
    points: [
      { ref: '9Ka', title: 'Differences' },
      { ref: '9Kb', title: 'Fields' },
      { ref: '9Kc', title: 'Cause and effect' },
      { ref: '9Kd', title: 'Links between variables' },
      { ref: '9Ke', title: 'Models' },
    ],
  },
]

// ── IB Diploma Physics ────────────────────────────────────────────────────────

const ibPhysicsTopics: SpecTopic[] = [
  {
    ref: 'T1', title: 'Measurements and uncertainties',
    points: [
      { ref: '1.1', title: 'Measurements in physics — SI units, significant figures, scientific notation' },
      { ref: '1.2', title: 'Uncertainties and errors — absolute, fractional and percentage uncertainty' },
      { ref: '1.3', title: 'Vectors and scalars — addition, subtraction and resolving components' },
    ],
  },
  {
    ref: 'T2', title: 'Mechanics',
    points: [
      { ref: '2.1', title: 'Motion — displacement, velocity, acceleration and kinematics equations' },
      { ref: '2.2', title: "Forces — Newton's laws, free-body diagrams, friction" },
      { ref: '2.3', title: 'Work, energy and power — kinetic, gravitational, elastic potential energy' },
      { ref: '2.4', title: 'Momentum and impulse — conservation of momentum, collisions' },
    ],
  },
  {
    ref: 'T3', title: 'Thermal physics',
    points: [
      { ref: '3.1', title: 'Thermal concepts — temperature, internal energy, specific heat capacity' },
      { ref: '3.2', title: 'Modelling a gas — ideal gas law, Boltzmann model, pressure-volume relationships' },
    ],
  },
  {
    ref: 'T4', title: 'Waves',
    points: [
      { ref: '4.1', title: 'Oscillations — simple harmonic motion, period, amplitude, phase' },
      { ref: '4.2', title: 'Travelling waves — transverse, longitudinal, wave speed equation' },
      { ref: '4.3', title: 'Wave characteristics — intensity, superposition, polarisation' },
      { ref: '4.4', title: 'Wave behaviour — reflection, refraction, diffraction, Snell\'s law' },
      { ref: '4.5', title: 'Standing waves — nodes, antinodes, harmonics, resonance' },
    ],
  },
  {
    ref: 'T5', title: 'Electricity and magnetism',
    points: [
      { ref: '5.1', title: 'Electric fields — Coulomb\'s law, field lines, potential difference' },
      { ref: '5.2', title: 'Heating effect of electric currents — resistance, Ohm\'s law, power dissipation' },
      { ref: '5.3', title: 'Electric cells — EMF, internal resistance, terminal voltage' },
      { ref: '5.4', title: 'Magnetic effects — force on moving charges, motor effect, magnetic flux density' },
    ],
  },
  {
    ref: 'T6', title: 'Circular motion and gravitation',
    points: [
      { ref: '6.1', title: 'Circular motion — centripetal force and acceleration, angular velocity' },
      { ref: '6.2', title: "Newton's law of gravitation — gravitational field strength, orbital mechanics" },
    ],
  },
  {
    ref: 'T7', title: 'Atomic, nuclear and particle physics',
    points: [
      { ref: '7.1', title: 'Discrete energy and radioactivity — alpha, beta, gamma, half-life, decay equations' },
      { ref: '7.2', title: 'Nuclear reactions — fission, fusion, mass defect, binding energy' },
      { ref: '7.3', title: 'The structure of matter — quarks, leptons, hadrons, the Standard Model' },
    ],
  },
  {
    ref: 'T8', title: 'Energy production',
    points: [
      { ref: '8.1', title: 'Energy sources — fossil fuels, nuclear, solar, wind, hydroelectric' },
      { ref: '8.2', title: 'Thermal energy transfer — conduction, convection, radiation, black-body radiation' },
    ],
  },
  {
    ref: 'T9', title: 'Wave phenomena (HL)',
    points: [
      { ref: '9.1', title: 'Simple harmonic motion — graphical and mathematical analysis' },
      { ref: '9.2', title: 'Single-slit diffraction — intensity patterns, minima positions' },
      { ref: '9.3', title: 'Interference — double-slit, thin films, path difference' },
      { ref: '9.4', title: 'Resolution — Rayleigh criterion, resolving power' },
      { ref: '9.5', title: 'Doppler effect — moving source and observer, applications' },
    ],
  },
  {
    ref: 'T10', title: 'Fields (HL)',
    points: [
      { ref: '10.1', title: 'Describing fields — gravitational, electric and magnetic field comparisons' },
      { ref: '10.2', title: 'Fields at work — potential, orbital energy, escape velocity, potential wells' },
    ],
  },
  {
    ref: 'T11', title: 'Electromagnetic induction (HL)',
    points: [
      { ref: '11.1', title: "Electromagnetic induction — Faraday's and Lenz's law, induced EMF" },
      { ref: '11.2', title: 'Power generation and transmission — AC generators, transformers, RMS values' },
      { ref: '11.3', title: 'Capacitance — charge, voltage, energy stored, capacitors in circuits' },
    ],
  },
  {
    ref: 'T12', title: 'Quantum and nuclear physics (HL)',
    points: [
      { ref: '12.1', title: 'Interaction of matter with radiation — photoelectric effect, de Broglie, uncertainty principle' },
      { ref: '12.2', title: 'Nuclear physics — radioactive decay law, nuclear energy levels, fission and fusion calculations' },
    ],
  },
]

// ── IB Diploma Chemistry ──────────────────────────────────────────────────────

const ibChemistryTopics: SpecTopic[] = [
  {
    ref: 'T1', title: 'Stoichiometric relationships',
    points: [
      { ref: '1.1', title: 'Introduction to the particulate nature of matter and chemical change' },
      { ref: '1.2', title: 'The mole concept — Avogadro\'s number, molar mass, mole calculations' },
      { ref: '1.3', title: 'Reacting masses and volumes — limiting reagents, yield, concentration' },
    ],
  },
  {
    ref: 'T2', title: 'Atomic structure',
    points: [
      { ref: '2.1', title: 'The nuclear atom — protons, neutrons, electrons, isotopes, mass spectrometry' },
      { ref: '2.2', title: 'Electron configuration — energy levels, sub-levels, orbitals, ionisation energy' },
    ],
  },
  {
    ref: 'T3', title: 'Periodicity',
    points: [
      { ref: '3.1', title: 'Periodic table — periods, groups, blocks, electron configuration trends' },
      { ref: '3.2', title: 'Periodic trends — atomic radius, ionisation energy, electronegativity, electron affinity' },
    ],
  },
  {
    ref: 'T4', title: 'Chemical bonding and structure',
    points: [
      { ref: '4.1', title: 'Ionic bonding and structure — lattice energy, properties of ionic compounds' },
      { ref: '4.2', title: 'Covalent bonding — Lewis structures, VSEPR, bond polarity' },
      { ref: '4.3', title: 'Covalent structures — giant covalent, allotropes of carbon, fullerenes' },
      { ref: '4.4', title: 'Intermolecular forces — London dispersion, dipole-dipole, hydrogen bonding' },
      { ref: '4.5', title: 'Metallic bonding — sea of electrons model, properties of metals' },
    ],
  },
  {
    ref: 'T5', title: 'Energetics and thermochemistry',
    points: [
      { ref: '5.1', title: "Measuring energy changes — enthalpy, calorimetry, Hess's law" },
      { ref: '5.2', title: "Hess's law and energy cycles — Born-Haber cycles (HL)" },
      { ref: '5.3', title: 'Bond enthalpies — bond breaking and forming, mean bond enthalpies' },
    ],
  },
  {
    ref: 'T6', title: 'Chemical kinetics',
    points: [
      { ref: '6.1', title: 'Collision theory — activation energy, Maxwell-Boltzmann distribution, factors affecting rate' },
    ],
  },
  {
    ref: 'T7', title: 'Equilibrium',
    points: [
      { ref: '7.1', title: "Dynamic equilibrium — Le Chatelier's principle, Kc expression, equilibrium calculations" },
    ],
  },
  {
    ref: 'T8', title: 'Acids and bases',
    points: [
      { ref: '8.1', title: 'Theories of acids and bases — Brønsted-Lowry, conjugate pairs' },
      { ref: '8.2', title: 'Properties of acids and bases — reactions with metals, carbonates, bases' },
      { ref: '8.3', title: 'The pH scale — pOH, Kw, strong and weak acids/bases' },
      { ref: '8.4', title: 'Strong and weak acids/bases — Ka, Kb, degree of dissociation' },
      { ref: '8.5', title: 'Acid deposition — causes, consequences, solutions' },
    ],
  },
  {
    ref: 'T9', title: 'Redox processes',
    points: [
      { ref: '9.1', title: 'Oxidation and reduction — oxidation numbers, half-equations, balancing redox' },
      { ref: '9.2', title: 'Electrochemical cells — standard electrode potentials, electrolysis, Faraday\'s laws' },
    ],
  },
  {
    ref: 'T10', title: 'Organic chemistry',
    points: [
      { ref: '10.1', title: 'Fundamentals — homologous series, naming (IUPAC), structural isomers' },
      { ref: '10.2', title: 'Functional group chemistry — alkanes, alkenes, alcohols, halogenoalkanes, aldehydes, ketones, carboxylic acids, esters' },
    ],
  },
  {
    ref: 'T11', title: 'Measurement and data processing',
    points: [
      { ref: '11.1', title: 'Uncertainties and errors — systematic vs random, propagation of uncertainty' },
      { ref: '11.2', title: 'Graphical techniques — drawing, interpreting and linearising graphs' },
      { ref: '11.3', title: 'Spectroscopic identification — IR, mass spectrometry, NMR' },
    ],
  },
  {
    ref: 'T12', title: 'Atomic structure (HL)',
    points: [
      { ref: '12.1', title: 'Electrons in atoms — quantum numbers, Aufbau principle, exceptions to electron configuration' },
    ],
  },
  {
    ref: 'T14', title: 'Chemical bonding and structure (HL)',
    points: [
      { ref: '14.1', title: 'Further covalent bonding — formal charge, resonance, expanded octets, molecular orbital theory' },
      { ref: '14.2', title: 'Hybridisation — sp, sp², sp³ and bond angles' },
    ],
  },
  {
    ref: 'T15', title: 'Energetics and thermochemistry (HL)',
    points: [
      { ref: '15.1', title: 'Energy cycles — Born-Haber cycles, lattice enthalpies, electron affinity' },
      { ref: '15.2', title: 'Entropy and spontaneity — Gibbs free energy, ΔG = ΔH – TΔS' },
    ],
  },
  {
    ref: 'T16', title: 'Chemical kinetics (HL)',
    points: [
      { ref: '16.1', title: 'Rate expression and reaction mechanism — rate laws, order of reaction, rate-determining step' },
      { ref: '16.2', title: 'Activation energy — Arrhenius equation, graphical determination of Ea' },
    ],
  },
  {
    ref: 'T17', title: 'Equilibrium (HL)',
    points: [
      { ref: '17.1', title: 'Equilibrium law — Kc and Kp expressions, relationship between Kc and Kp' },
    ],
  },
  {
    ref: 'T18', title: 'Acids and bases (HL)',
    points: [
      { ref: '18.1', title: 'Lewis acids and bases — definition, examples, applications' },
      { ref: '18.2', title: 'Calculations involving acids and bases — buffer solutions, hydrolysis of salts' },
      { ref: '18.3', title: 'pH curves — titration curves, equivalence point, indicators' },
    ],
  },
  {
    ref: 'T20', title: 'Organic chemistry (HL)',
    points: [
      { ref: '20.1', title: 'Types of organic reactions — mechanisms: SN1, SN2, electrophilic addition' },
      { ref: '20.2', title: 'Synthetic routes — multi-step synthesis, retrosynthesis' },
      { ref: '20.3', title: 'Stereoisomerism — optical isomers, enantiomers, racemic mixtures' },
    ],
  },
]

// ── IB Diploma Biology ────────────────────────────────────────────────────────

const ibBiologyTopics: SpecTopic[] = [
  {
    ref: 'T1', title: 'Cell biology',
    points: [
      { ref: '1.1', title: 'Introduction to cells — cell theory, prokaryotic vs eukaryotic, surface area to volume ratio' },
      { ref: '1.2', title: 'Ultrastructure of cells — organelles: nucleus, mitochondria, chloroplast, ER, Golgi' },
      { ref: '1.3', title: 'Membrane structure — fluid mosaic model, phospholipid bilayer' },
      { ref: '1.4', title: 'Membrane transport — diffusion, osmosis, active transport, endocytosis, exocytosis' },
      { ref: '1.5', title: 'The origin of cells — spontaneous generation debate, endosymbiotic theory' },
      { ref: '1.6', title: 'Cell division — mitosis, cytokinesis, cell cycle, cancer' },
    ],
  },
  {
    ref: 'T2', title: 'Molecular biology',
    points: [
      { ref: '2.1', title: 'Molecules to metabolism — anabolism, catabolism, metabolic reactions' },
      { ref: '2.2', title: 'Water — properties and significance (cohesion, solvent, thermal properties)' },
      { ref: '2.3', title: 'Carbohydrates and lipids — monosaccharides, polysaccharides, triglycerides, phospholipids' },
      { ref: '2.4', title: 'Proteins — amino acids, peptide bonds, primary–quaternary structure, fibrous vs globular' },
      { ref: '2.5', title: 'Enzymes — active site, induced fit, denaturation, inhibition, cofactors' },
      { ref: '2.6', title: 'Structure of DNA and RNA — nucleotides, double helix, antiparallel strands, base pairing' },
      { ref: '2.7', title: 'DNA replication, transcription and translation — semi-conservative replication, codons, ribosomes' },
      { ref: '2.8', title: 'Cell respiration — glycolysis, Krebs cycle, oxidative phosphorylation, ATP yield' },
      { ref: '2.9', title: 'Photosynthesis — light-dependent and light-independent reactions, limiting factors' },
    ],
  },
  {
    ref: 'T3', title: 'Genetics',
    points: [
      { ref: '3.1', title: 'Genes — alleles, genotype, phenotype, dominant and recessive' },
      { ref: '3.2', title: 'Chromosomes — karyotype, homologous chromosomes, sex determination' },
      { ref: '3.3', title: 'Meiosis — stages, crossing over, independent assortment, genetic variation' },
      { ref: '3.4', title: 'Inheritance — monohybrid, dihybrid, sex-linked, codominance, incomplete dominance' },
      { ref: '3.5', title: 'Genetic modification and biotechnology — PCR, gel electrophoresis, GMOs, CRISPR' },
    ],
  },
  {
    ref: 'T4', title: 'Ecology',
    points: [
      { ref: '4.1', title: 'Species, communities and ecosystems — abiotic and biotic factors, niches, succession' },
      { ref: '4.2', title: 'Energy flow — food chains, trophic levels, efficiency of energy transfer, pyramids' },
      { ref: '4.3', title: 'Carbon cycling — photosynthesis, respiration, decomposition, combustion, carbon sinks' },
      { ref: '4.4', title: 'Climate change — greenhouse gases, global warming, impact on biodiversity' },
    ],
  },
  {
    ref: 'T5', title: 'Evolution and biodiversity',
    points: [
      { ref: '5.1', title: 'Evidence for evolution — fossil record, comparative anatomy, molecular evidence' },
      { ref: '5.2', title: 'Natural selection — variation, selection pressure, adaptation, speciation' },
      { ref: '5.3', title: 'Classification of biodiversity — taxonomy, binomial nomenclature, domains, kingdoms' },
      { ref: '5.4', title: 'Cladistics — cladograms, derived characteristics, molecular phylogenetics' },
    ],
  },
  {
    ref: 'T6', title: 'Human physiology',
    points: [
      { ref: '6.1', title: 'Digestion and absorption — alimentary canal, enzymes, villi and microvilli, absorption' },
      { ref: '6.2', title: 'The blood system — heart, blood vessels, cardiac cycle, double circulation, clotting' },
      { ref: '6.3', title: 'Defence against infectious disease — skin, phagocytosis, lymphocytes, antibodies, vaccination' },
      { ref: '6.4', title: 'Gas exchange — alveoli, ventilation, haemoglobin, oxygen dissociation curve' },
      { ref: '6.5', title: 'Neurons and synapses — resting and action potential, synaptic transmission, drugs' },
      { ref: '6.6', title: 'Hormones, homeostasis and reproduction — insulin, glucagon, ADH, menstrual cycle, IVF' },
    ],
  },
  {
    ref: 'T7', title: 'Nucleic acids (HL)',
    points: [
      { ref: '7.1', title: 'DNA structure and replication — Meselson-Stahl experiment, DNA polymerase, Okazaki fragments' },
      { ref: '7.2', title: 'Transcription and gene expression — promoters, RNA polymerase, post-transcriptional modification' },
      { ref: '7.3', title: 'Translation — ribosomes, tRNA, polysomes, post-translational modification' },
    ],
  },
  {
    ref: 'T8', title: 'Metabolism, cell respiration and photosynthesis (HL)',
    points: [
      { ref: '8.1', title: 'Metabolism — enzyme inhibition, allosteric regulation, metabolic pathways' },
      { ref: '8.2', title: 'Cell respiration — detailed glycolysis, link reaction, Krebs cycle, chemiosmosis' },
      { ref: '8.3', title: 'Photosynthesis — light reactions, Calvin cycle, carbon fixation, C4 and CAM plants' },
    ],
  },
  {
    ref: 'T9', title: 'Plant biology (HL)',
    points: [
      { ref: '9.1', title: 'Transport in xylem — transpiration stream, cohesion-tension, factors affecting transpiration' },
      { ref: '9.2', title: 'Transport in phloem — source to sink, mass flow hypothesis' },
      { ref: '9.3', title: 'Growth in plants — auxins, phototropism, gravitropism, gibberellins' },
      { ref: '9.4', title: 'Reproduction in plants — flowers, pollination, fertilisation, seed and fruit development' },
    ],
  },
  {
    ref: 'T10', title: 'Genetics and evolution (HL)',
    points: [
      { ref: '10.1', title: 'Meiosis — chiasmata, non-disjunction, aneuploidy, chromosome mutations' },
      { ref: '10.2', title: 'Inheritance — chi-squared test, linkage, epistasis, polygenic inheritance' },
      { ref: '10.3', title: 'Gene pools and speciation — allele frequency, Hardy-Weinberg, isolation, allopatric speciation' },
    ],
  },
  {
    ref: 'T11', title: 'Animal physiology (HL)',
    points: [
      { ref: '11.1', title: 'Antibody production and vaccination — clonal selection, monoclonal antibodies, immunological memory' },
      { ref: '11.2', title: 'Movement — bones, joints, sarcomere, sliding filament theory, fast vs slow twitch muscle' },
      { ref: '11.3', title: 'The kidney and osmoregulation — nephron, filtration, reabsorption, loop of Henle, ADH' },
      { ref: '11.4', title: 'Sexual reproduction — gametogenesis, menstrual cycle, fertilisation, pregnancy, birth' },
    ],
  },
]


export const QUALIFICATIONS: Qualification[] = [
  // ── Edexcel ──
  { id: 'edexcel-gcse-physics',   label: 'Edexcel GCSE Physics (1PH0)',  shortLabel: 'GCSE Physics',   topics: edexcelGCSEPhysicsTopics },
  { id: 'edexcel-gcse-biology',   label: 'Edexcel GCSE Biology (1BI0)',   shortLabel: 'GCSE Biology',   topics: edexcelGCSEBiologyTopics },
  { id: 'edexcel-gcse-chemistry', label: 'Edexcel GCSE Chemistry (1CH0)', shortLabel: 'GCSE Chemistry', topics: edexcelGCSEChemistryTopics },
  { id: 'edexcel-alevel-physics', label: 'Edexcel A Level Physics (9PH0)', shortLabel: 'A Level Physics', topics: edexcelALevelPhysicsTopics },
  // ── AQA ──
  { id: 'aqa-gcse-physics',       label: 'AQA GCSE Physics (8463)',       shortLabel: 'GCSE Physics',   topics: aqaGCSEPhysicsTopics },
  { id: 'aqa-gcse-biology',       label: 'AQA GCSE Biology (8461)',       shortLabel: 'GCSE Biology',   topics: aqaGCSEBiologyTopics },
  { id: 'aqa-gcse-chemistry',     label: 'AQA GCSE Chemistry (8462)',     shortLabel: 'GCSE Chemistry', topics: aqaGCSEChemistryTopics },
  { id: 'aqa-alevel-physics',     label: 'AQA A Level Physics (7408)',    shortLabel: 'A Level Physics', topics: aqaALevelPhysicsTopics },
  // ── OCR Gateway ──
  { id: 'ocr-gateway-gcse-physics',   label: 'OCR Gateway GCSE Physics (J249)',   shortLabel: 'GCSE Physics',   topics: ocrGatewayGCSEPhysicsTopics },
  { id: 'ocr-gateway-gcse-biology',   label: 'OCR Gateway GCSE Biology (J247)',   shortLabel: 'GCSE Biology',   topics: ocrGatewayGCSEBiologyTopics },
  { id: 'ocr-gateway-gcse-chemistry', label: 'OCR Gateway GCSE Chemistry (J248)', shortLabel: 'GCSE Chemistry', topics: ocrGatewayGCSEChemistryTopics },
  { id: 'ocr-alevel-physics',         label: 'OCR A Level Physics A (H556)',      shortLabel: 'A Level Physics', topics: ocrALevelPhysicsTopics },
  // ── WJEC ──
  { id: 'wjec-gcse-physics',   label: 'WJEC GCSE Physics',   shortLabel: 'GCSE Physics',   topics: wjecGCSEPhysicsTopics },
  { id: 'wjec-gcse-biology',   label: 'WJEC GCSE Biology',   shortLabel: 'GCSE Biology',   topics: wjecGCSEBiologyTopics },
  { id: 'wjec-gcse-chemistry', label: 'WJEC GCSE Chemistry', shortLabel: 'GCSE Chemistry', topics: wjecGCSEChemistryTopics },
  { id: 'wjec-alevel-physics', label: 'WJEC A Level Physics', shortLabel: 'A Level Physics', topics: wjecALevelPhysicsTopics },
  // ── Pearson Exploring Science International (KS3) ──
  { id: 'exploring-science-y7', label: 'Pearson Exploring Science Year 7', shortLabel: 'Exp. Sci Y7', topics: exploringScience7Topics },
  { id: 'exploring-science-y8', label: 'Pearson Exploring Science Year 8', shortLabel: 'Exp. Sci Y8', topics: exploringScience8Topics },
  { id: 'exploring-science-y9', label: 'Pearson Exploring Science Year 9', shortLabel: 'Exp. Sci Y9', topics: exploringScience9Topics },
  // ── IB Diploma ──
  { id: 'ib-physics',   label: 'IB Diploma Physics',   shortLabel: 'IB Physics',   topics: ibPhysicsTopics },
  { id: 'ib-chemistry', label: 'IB Diploma Chemistry', shortLabel: 'IB Chemistry', topics: ibChemistryTopics },
  { id: 'ib-biology',   label: 'IB Diploma Biology',   shortLabel: 'IB Biology',   topics: ibBiologyTopics },
]

export function getQualification(id: string): Qualification | undefined {
  return QUALIFICATIONS.find(q => q.id === id)
}

export function getAllPoints(qualId: string): Array<{ topic: SpecTopic; point: SpecPoint }> {
  const q = getQualification(qualId)
  if (!q) return []
  return q.topics.flatMap(topic => topic.points.map(point => ({ topic, point })))
}
