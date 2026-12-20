import type { Concept, ConceptBoard } from './concepts'

// A Level Physics concepts: one entry per worksheet-sized idea, with the spec refs it
// covers on each board, written exactly as our spec files write them. A worksheet
// filed against a concept serves every board's study book, so the same idea is never
// written twice.
//
// Built from the cross-board crosswalk Tom supplied in Dec 2026 (145 concepts, 501 spec
// points), converted to our refs and then corrected by hand where it disagreed with our
// spec text. Broad option concepts are split into worksheet-sized pieces using AQA's own
// sub-sections. Edit this file directly; `npm run check:concepts` checks every ref.
//
// partial: boards that cover the concept at a reduced depth (a worksheet may need a
// marked extension, or a board variant). A ref in AQA 3.9–3.13 or WJEC 4A–4D is an
// option and is worked out from the ref, so it is not marked here.

const concept = (
  id: string,
  title: string,
  domain: string,
  refs: Partial<Record<ConceptBoard, string[]>>,
  opts: Partial<Pick<Concept, 'partial' | 'kind' | 'related' | 'note'>> = {},
): Concept => ({ id, title, domain, refs, ...opts, kind: opts.kind ?? 'topic' })

export const alevelPhysicsConcepts: Concept[] = [
  // ── Working scientifically & measurement ──────────────────────────────────
  concept('WSM.SI', 'SI base and derived units, prefixes, unit homogeneity', 'Working scientifically & measurement', {
    AQA: ['3.1.1'],
    OCR: ['2.1.1', '2.1.2'],
    Edexcel: ['1'],
    WJEC: ['1.1(a)', '1.1(b)', '1.1(c)'],
  }),
  concept('WSM.UNCERT', 'Uncertainties, errors and limitations of measurement', 'Working scientifically & measurement', {
    AQA: ['3.1.2'],
    OCR: ['1.1.3', '2.2.1'],
    Edexcel: ['4'],
  }, { note: 'WJEC assesses this through practical work (Unit 5) rather than a content outcome.' }),
  concept('WSM.EST', 'Estimation and orders of magnitude', 'Working scientifically & measurement', {
    AQA: ['3.1.3'],
    OCR: ['2.1.1'],
    Edexcel: ['3'],
  }, { note: 'WJEC assesses this through practical work (Unit 5) rather than a content outcome.' }),
  concept('WSM.VECTORS', 'Scalars and vectors: resolution, addition, resultants', 'Working scientifically & measurement', {
    AQA: ['3.4.1.1'],
    OCR: ['2.3.1'],
    Edexcel: ['12', '13', '14'],
    WJEC: ['1.1(d)', '1.1(e)', '1.1(f)'],
  }),
  concept('WSM.PRAC', 'Practical skills: planning, implementing, analysing and evaluating experiments', 'Working scientifically & measurement', {
    OCR: ['1.1.1', '1.1.2', '1.1.3', '1.1.4', '1.2.1', '1.2.2'],
    Edexcel: ['2'],
  }, { note: 'AQA and WJEC assess these skills through their required or specified practicals.' }),
  concept('WSM.NOS', 'How science works: communicating ideas, applications, validation and decision making', 'Working scientifically & measurement', {
    Edexcel: ['5', '6', '7', '8'],
  }),

  // ── Mechanics ─────────────────────────────────────────────────────────────
  concept('MECH.SUVAT', 'Uniformly accelerated motion (suvat), free fall', 'Mechanics', {
    AQA: ['3.4.1.3'],
    OCR: ['3.1.2'],
    Edexcel: ['9', '19'],
    WJEC: ['1.2(d)', '1.2(e)'],
  }),
  concept('MECH.GRAPHS', 'Motion graphs (s–t, v–t, a–t) and their interpretation', 'Mechanics', {
    AQA: ['3.4.1.3'],
    OCR: ['3.1.1', '3.2.2'],
    Edexcel: ['10', '11'],
    WJEC: ['1.2(a)', '1.2(b)', '1.2(c)'],
  }),
  concept('MECH.PROJ', 'Projectile motion', 'Mechanics', {
    AQA: ['3.4.1.4'],
    OCR: ['3.1.3'],
    Edexcel: ['15'],
    WJEC: ['1.2(f)', '1.2(g)', '4C(m)'],
  }),
  concept('MECH.NONUNIF', 'Non-uniform acceleration: graphical and numerical methods', 'Mechanics', {
    OCR: ['3.2.2'],
  }, { related: ['MECH.GRAPHS', 'MECH.SUVAT'] }),
  concept('MECH.N123', 'Newton\'s laws of motion, F = ma, weight', 'Mechanics', {
    AQA: ['3.4.1.5'],
    OCR: ['3.2.1', '3.5.1'],
    Edexcel: ['17', '18', '20'],
    WJEC: ['1.3(a)', '1.3(b)', '1.3(c)'],
  }),
  concept('MECH.FREEBODY', 'Free-body diagrams, friction, drag and terminal velocity', 'Mechanics', {
    AQA: ['3.4.1.4'],
    OCR: ['3.2.1'],
    Edexcel: ['16'],
    WJEC: ['1.2(d)', '1.2(e)', '1.3(a)', '1.3(b)', '1.3(c)', '1.4(e)', '1.4(f)', '1.4(g)'],
  }, { partial: ['WJEC'] }),
  concept('MECH.MOMENT', 'Moments of forces, couples, torque of a couple', 'Mechanics', {
    AQA: ['3.4.1.2'],
    OCR: ['3.2.3'],
    Edexcel: ['23'],
    WJEC: ['1.1(h)', '1.1(i)', '1.1(j)', '1.1(k)', '4C(a)', '4C(b)'],
  }),
  concept('MECH.EQUIL', 'Equilibrium, centre of mass/gravity, stability', 'Mechanics', {
    AQA: ['3.4.1.1', '3.4.1.2'],
    OCR: ['3.2.3'],
    Edexcel: ['24'],
    WJEC: ['1.1(h)', '1.1(i)', '1.1(j)', '1.1(k)'],
  }, { partial: ['AQA'] }),
  concept('MECH.DENSITY', 'Density', 'Mechanics', {
    AQA: ['3.4.2.1'],
    OCR: ['3.2.4'],
    Edexcel: ['49'],
    WJEC: ['1.1(g)'],
  }),
  concept('MECH.PRESSURE', 'Pressure, p = h ρ g, upthrust and Archimedes\' principle', 'Mechanics', {
    OCR: ['3.2.4'],
    Edexcel: ['50'],
  }, { partial: ['Edexcel'], related: ['MECH.DENSITY'] }),
  concept('MECH.WORK', 'Work done by a force, F cos θ, force-distance graphs', 'Mechanics', {
    AQA: ['3.4.1.7'],
    OCR: ['3.3.1'],
    Edexcel: ['25'],
    WJEC: ['1.4(a)', '1.4(b)'],
  }),
  concept('MECH.ENERGY', 'Kinetic and potential energy, conservation of energy', 'Mechanics', {
    AQA: ['3.4.1.8'],
    OCR: ['3.3.1', '3.3.2'],
    Edexcel: ['26', '27', '28'],
    WJEC: ['1.4(c)', '1.4(d)'],
  }),
  concept('MECH.POWER', 'Power and efficiency', 'Mechanics', {
    AQA: ['3.4.1.7'],
    OCR: ['3.3.3'],
    Edexcel: ['29', '30'],
    WJEC: ['1.4(e)', '1.4(f)', '1.4(g)'],
  }),
  concept('MECH.MOMENTUM1D', 'Momentum and its conservation in 1D; elastic/inelastic collisions', 'Mechanics', {
    AQA: ['3.4.1.6'],
    OCR: ['3.5.2'],
    Edexcel: ['21', '22', '101', '102'],
    WJEC: ['1.3(d)', '1.3(e)', '1.3(f)'],
  }),
  concept('MECH.IMPULSE', 'Impulse, F dt = dp, force-time graphs', 'Mechanics', {
    AQA: ['3.4.1.6'],
    OCR: ['3.5.1'],
    Edexcel: ['97', '98'],
    WJEC: ['1.3(d)', '1.3(e)', '1.3(f)'],
  }, { partial: ['WJEC'] }),
  concept('MECH.MOMENTUM2D', 'Conservation of momentum in two dimensions', 'Mechanics', {
    OCR: ['3.5.2'],
    Edexcel: ['99', '100'],
  }, { related: ['MECH.MOMENTUM1D'] }),

  // ── Materials ─────────────────────────────────────────────────────────────
  concept('MAT.HOOKE', 'Hooke\'s law, springs, spring constant, force-extension graphs', 'Materials', {
    AQA: ['3.4.2.1'],
    OCR: ['3.4.1'],
    Edexcel: ['53', '55'],
    WJEC: ['1.5(a)'],
  }),
  concept('MAT.ELASTICPE', 'Elastic strain energy / elastic potential energy', 'Materials', {
    AQA: ['3.4.2.1'],
    OCR: ['3.4.1'],
    Edexcel: ['58'],
    WJEC: ['1.5(c)'],
  }),
  concept('MAT.STRESS', 'Stress, strain and the Young modulus', 'Materials', {
    AQA: ['3.4.2.2'],
    OCR: ['3.4.2'],
    Edexcel: ['54', '56', '57'],
    WJEC: ['1.5(b)'],
  }, { partial: ['Edexcel'] }),
  concept('MAT.BEHAVIOUR', 'Material behaviour: elastic/plastic, ductile/brittle, hysteresis', 'Materials', {
    AQA: ['3.4.2.1'],
    OCR: ['3.4.2'],
    Edexcel: ['55', '56', '191'],
    WJEC: ['1.5(d)', '1.5(e)', '1.5(f)', '1.5(g)'],
  }),
  concept('MAT.FLUIDMOTION', 'Fluid flow: viscosity, Stokes\' law, laminar and turbulent flow', 'Materials', {
    Edexcel: ['51', '52'],
    WJEC: ['4C(n)', '4C(o)'],
  }, { partial: ['WJEC'], related: ['MECH.FREEBODY'] }),

  // ── Electricity ───────────────────────────────────────────────────────────
  concept('ELEC.CHARGE', 'Electric charge and current as rate of flow of charge', 'Electricity', {
    AQA: ['3.5.1.1'],
    OCR: ['4.1.1'],
    Edexcel: ['31'],
    WJEC: ['2.1(a)', '2.1(b)', '2.1(c)', '2.1(d)', '2.1(e)'],
  }),
  concept('ELEC.DRIFT', 'Mean drift velocity, I = nAvq, conduction mechanisms', 'Electricity', {
    OCR: ['4.1.2'],
    Edexcel: ['41'],
    WJEC: ['2.1(f)', '2.1(g)'],
  }, { related: ['ELEC.CHARGE', 'ELEC.RESISTIVITY'] }),
  concept('ELEC.PD', 'Potential difference, e.m.f. and energy transfer (W = QV)', 'Electricity', {
    AQA: ['3.5.1.1'],
    OCR: ['4.2.2'],
    Edexcel: ['32'],
    WJEC: ['2.2(a)', '2.2(b)', '2.3(f)', '2.3(g)', '2.3(h)', '2.3(i)'],
  }),
  concept('ELEC.RES', 'Resistance, Ohm\'s law and I–V characteristics', 'Electricity', {
    AQA: ['3.5.1.1', '3.5.1.2'],
    OCR: ['4.2.3'],
    Edexcel: ['33', '38'],
    WJEC: ['2.2(c)', '2.2(d)', '2.2(e)'],
  }),
  concept('ELEC.RESISTIVITY', 'Resistivity', 'Electricity', {
    AQA: ['3.5.1.3'],
    OCR: ['4.2.4'],
    Edexcel: ['39', '40'],
    WJEC: ['2.2(h)'],
  }),
  concept('ELEC.TEMP', 'Resistance vs temperature/light: thermistors, LDRs, diodes', 'Electricity', {
    AQA: ['3.5.1.2', '3.5.1.3'],
    OCR: ['4.2.3', '4.2.4'],
    Edexcel: ['44', '47', '48', '145'],
    WJEC: ['2.2(g)', '2.2(i)', '2.2(j)'],
  }),
  concept('ELEC.SUPER', 'Superconductivity and its applications', 'Electricity', {
    AQA: ['3.5.1.3'],
    WJEC: ['2.2(k)', '2.2(l)', '2.2(m)', '2.2(n)'],
  }, { related: ['ELEC.TEMP'] }),
  concept('ELEC.POWER', 'Electrical power and energy', 'Electricity', {
    AQA: ['3.5.1.4'],
    OCR: ['4.2.5'],
    Edexcel: ['37'],
    WJEC: ['2.2(f)'],
  }),
  concept('ELEC.KIRCH', 'Series and parallel circuits, Kirchhoff\'s laws, circuit analysis', 'Electricity', {
    AQA: ['3.5.1.4'],
    OCR: ['4.2.1', '4.3.1'],
    Edexcel: ['34', '35', '36'],
    WJEC: ['2.3(a)', '2.3(b)', '2.3(c)', '2.3(d)'],
  }),
  concept('ELEC.DIVIDER', 'Potential divider circuits', 'Electricity', {
    AQA: ['3.5.1.5'],
    OCR: ['4.3.3'],
    Edexcel: ['42', '43', '44'],
    WJEC: ['2.3(e)'],
  }),
  concept('ELEC.INTERNAL', 'E.m.f. and internal resistance', 'Electricity', {
    AQA: ['3.5.1.6'],
    OCR: ['4.3.2'],
    Edexcel: ['45', '46'],
    WJEC: ['2.3(f)', '2.3(g)', '2.3(h)', '2.3(i)'],
  }),

  // ── Waves & optics ────────────────────────────────────────────────────────
  concept('WAV.BASICS', 'Wave properties: amplitude, frequency, wavelength, v = f λ; transverse and longitudinal waves', 'Waves & optics', {
    AQA: ['3.3.1.1', '3.3.1.2'],
    OCR: ['4.4.1'],
    Edexcel: ['59', '60', '61', '62', '64'],
    WJEC: ['2.4(a)', '2.4(b)', '2.4(e)', '2.4(f)', '2.4(g)', '2.4(h)'],
  }, { partial: ['Edexcel'] }),
  concept('WAV.GRAPHS', 'Wave graphs, phase and phase difference', 'Waves & optics', {
    AQA: ['3.3.1.1'],
    OCR: ['4.4.1'],
    Edexcel: ['63'],
    WJEC: ['2.4(d)', '2.4(f)'],
  }),
  concept('WAV.POLAR', 'Polarisation', 'Waves & optics', {
    AQA: ['3.3.1.2'],
    OCR: ['4.4.2'],
    Edexcel: ['82'],
    WJEC: ['2.4(c)'],
  }),
  concept('WAV.EM', 'The electromagnetic spectrum and properties of EM waves', 'Waves & optics', {
    AQA: ['3.12.2.2', '3.12.2.3'],
    OCR: ['4.4.2'],
    WJEC: ['1.6(e)', '2.7(f)', '2.7(g)'],
  }, { partial: ['AQA', 'WJEC'] }),
  concept('WAV.INTENSITY', 'Intensity of a wave / radiation (I = P/A)', 'Waves & optics', {
    OCR: ['4.4.1'],
    Edexcel: ['70'],
  }),
  concept('WAV.SUPER', 'Superposition, coherence, interference and path difference', 'Waves & optics', {
    AQA: ['3.3.1.3', '3.3.2.1'],
    OCR: ['4.4.3'],
    Edexcel: ['65', '66'],
    WJEC: ['2.5(d)', '2.5(e)', '2.5(f)', '2.5(g)', '2.5(k)', '2.5(l)', '2.5(m)'],
  }),
  concept('WAV.YOUNG', 'Young\'s double-slit experiment', 'Waves & optics', {
    AQA: ['3.3.2.1'],
    OCR: ['4.4.3'],
    WJEC: ['2.5(e)', '2.5(h)'],
  }, { related: ['WAV.SUPER'] }),
  concept('WAV.GRATING', 'Diffraction gratings (n λ = d sin θ)', 'Waves & optics', {
    AQA: ['3.3.2.2'],
    OCR: ['4.4.3'],
    Edexcel: ['84', '85'],
    WJEC: ['2.5(i)', '2.5(j)'],
  }),
  concept('WAV.DIFFRACT', 'Diffraction (single slit and general)', 'Waves & optics', {
    AQA: ['3.3.2.2'],
    OCR: ['4.4.1'],
    Edexcel: ['83'],
    WJEC: ['2.5(a)', '2.5(b)', '2.5(c)'],
  }, { partial: ['OCR'] }),
  concept('WAV.STAT', 'Stationary waves, harmonics, waves on strings and in tubes', 'Waves & optics', {
    AQA: ['3.3.1.3'],
    OCR: ['4.4.4'],
    Edexcel: ['67', '68', '69'],
    WJEC: ['2.5(n)', '2.5(o)'],
  }),
  concept('WAV.REFRACT', 'Refraction and Snell\'s law, refractive index', 'Waves & optics', {
    AQA: ['3.3.2.3'],
    OCR: ['4.4.2'],
    Edexcel: ['71', '74', '88'],
    WJEC: ['2.6(a)', '2.6(b)', '2.6(c)'],
  }),
  concept('WAV.TIR', 'Total internal reflection and the critical angle', 'Waves & optics', {
    AQA: ['3.3.2.3'],
    OCR: ['4.4.2'],
    Edexcel: ['72', '73'],
    WJEC: ['2.6(d)', '2.6(e)'],
  }),
  concept('WAV.FIBRE', 'Optical fibres (structure, dispersion, communication/endoscopy)', 'Waves & optics', {
    AQA: ['3.3.2.3', '3.10.4.2', '3.13.6.2'],
    WJEC: ['2.6(f)', '2.6(g)', '2.6(h)'],
  }, { related: ['WAV.TIR'] }),
  concept('WAV.LENS', 'Lenses: ray diagrams, thin-lens equation, power, magnification', 'Waves & optics', {
    Edexcel: ['75', '76', '77', '78', '79', '80', '81'],
  }, { related: ['WAV.REFRACT'] }),
  concept('WAV.PULSEECHO', 'Pulse-echo techniques (reflection at interfaces, resolution)', 'Waves & optics', {
    Edexcel: ['88', '89'],
  }, { related: ['MED.ULTRA', 'WAV.REFRACT'] }),

  // ── Quantum physics ───────────────────────────────────────────────────────
  concept('QUA.PHOTON', 'The photon model, E = hf', 'Quantum physics', {
    AQA: ['3.2.1.3', '3.2.2.1'],
    OCR: ['4.5.1'],
    Edexcel: ['90', '91'],
    WJEC: ['2.7(a)', '2.7(e)', '2.7(f)', '2.7(g)', '2.7(n)'],
  }),
  concept('QUA.PHOTOELEC', 'The photoelectric effect, work function, threshold frequency', 'Quantum physics', {
    AQA: ['3.2.2.1', '3.12.2.4'],
    OCR: ['4.5.2'],
    Edexcel: ['92', '93', '95'],
    WJEC: ['2.7(b)', '2.7(c)', '2.7(d)', '2.7(e)'],
  }),
  concept('QUA.EV', 'The electronvolt and particle-physics energy/mass units', 'Quantum physics', {
    AQA: ['3.2.2.2'],
    OCR: ['4.5.1'],
    Edexcel: ['94', '138'],
  }),
  concept('QUA.LEVELS', 'Atomic energy levels, line spectra, excitation and ionisation', 'Quantum physics', {
    AQA: ['3.2.2.2', '3.2.2.3'],
    OCR: ['5.5.2'],
    Edexcel: ['96'],
    WJEC: ['2.7(h)', '2.7(i)', '2.7(j)', '2.7(k)'],
  }, { partial: ['OCR'] }),
  concept('QUA.DUALITY', 'Wave-particle duality, de Broglie wavelength, electron diffraction', 'Quantum physics', {
    AQA: ['3.2.2.4', '3.12.2.5', '3.12.2.6'],
    OCR: ['4.5.3'],
    Edexcel: ['86', '87', '90'],
    WJEC: ['2.7(l)', '2.7(m)'],
  }),
  concept('QUA.LASER', 'Lasers: stimulated emission, population inversion', 'Quantum physics', {
    WJEC: ['2.8'],
  }, { related: ['QUA.LEVELS', 'QUA.PHOTON'] }),

  // ── Particle physics ──────────────────────────────────────────────────────
  concept('PART.ATOM', 'Atomic/nuclear structure, isotopes, nuclide notation, specific charge', 'Particle physics', {
    AQA: ['3.2.1.1'],
    OCR: ['6.4.1'],
    Edexcel: ['130'],
  }),
  concept('PART.SNF', 'The strong nuclear force', 'Particle physics', {
    AQA: ['3.2.1.2'],
    OCR: ['6.4.1'],
    WJEC: ['1.7(g)'],
  }),
  concept('PART.ANTI', 'Antiparticles, annihilation and pair production', 'Particle physics', {
    AQA: ['3.2.1.3'],
    OCR: ['6.4.2'],
    Edexcel: ['137', '141'],
    WJEC: ['1.7(a)', '1.7(b)', '1.7(c)', '1.7(d)', '1.7(e)', '1.7(f)'],
  }, { partial: ['OCR', 'WJEC'] }),
  concept('PART.EXCHANGE', 'Exchange particles and Feynman diagrams', 'Particle physics', {
    AQA: ['3.2.1.4'],
    WJEC: ['1.7(g)'],
  }, { partial: ['WJEC'], related: ['PART.CLASS', 'PART.SNF'] }),
  concept('PART.CLASS', 'Classification of particles: hadrons, leptons, the standard model', 'Particle physics', {
    AQA: ['3.2.1.5'],
    OCR: ['6.4.2'],
    Edexcel: ['140'],
    WJEC: ['1.7(a)', '1.7(b)', '1.7(c)', '1.7(d)', '1.7(e)', '1.7(f)'],
  }),
  concept('PART.QUARK', 'Quarks, quark composition of hadrons, beta decay at quark level', 'Particle physics', {
    AQA: ['3.2.1.6'],
    OCR: ['6.4.2'],
    Edexcel: ['140'],
    WJEC: ['1.7(a)', '1.7(b)', '1.7(c)', '1.7(d)', '1.7(e)', '1.7(f)'],
  }),
  concept('PART.CONS', 'Conservation laws in particle interactions (charge, baryon, lepton number, strangeness)', 'Particle physics', {
    AQA: ['3.2.1.7'],
    Edexcel: ['135', '142'],
    WJEC: ['1.7(h)', '1.7(i)'],
  }),
  concept('PART.NEUTRINO', 'The neutrino hypothesis', 'Particle physics', {
    AQA: ['3.2.1.2'],
    WJEC: ['1.7(h)', '1.7(i)'],
  }, { partial: ['WJEC'], related: ['PART.CONS'] }),
  concept('PART.ACCEL', 'Particle accelerators and thermionic emission (linac, cyclotron)', 'Particle physics', {
    AQA: ['3.7.5.2', '3.12.1.1'],
    Edexcel: ['132', '133', '134'],
    WJEC: ['4.4(i)', '4.4(j)'],
  }, { partial: ['AQA'], related: ['MAG.MOVING', 'EF.MOTION'] }),
  concept('PART.HIGHENERGY', 'High-energy investigation of matter (deep inelastic scattering, energy scales)', 'Particle physics', {
    Edexcel: ['136'],
  }, { related: ['QUA.DUALITY', 'PART.QUARK'] }),
  concept('PART.RELATIVITY', 'Special relativity: time dilation, relativistic particle lifetimes (e.g. muons)', 'Particle physics', {
    AQA: ['3.12.3.1', '3.12.3.2', '3.12.3.3', '3.12.3.4'],
    Edexcel: ['139'],
  }, { related: ['NUC.MASSENERGY'] }),

  // ── Further mechanics (circular motion & oscillations) ────────────────────
  concept('FM.CIRC', 'Circular motion: angular velocity, centripetal acceleration and force', 'Further mechanics (circular motion & oscillations)', {
    AQA: ['3.6.1.1'],
    OCR: ['5.2.1', '5.2.2'],
    Edexcel: ['103', '104', '105', '106', '107'],
    WJEC: ['3.1'],
  }),
  concept('FM.SHMDEF', 'Simple harmonic motion: definition, equations and graphs', 'Further mechanics (circular motion & oscillations)', {
    AQA: ['3.6.1.2'],
    OCR: ['5.3.1'],
    Edexcel: ['181', '182', '184', '185'],
    WJEC: ['3.2(a)', '3.2(b)', '3.2(c)', '3.2(d)', '3.2(e)', '3.2(f)', '3.2(g)', '3.2(h)'],
  }),
  concept('FM.SHMSYS', 'SHM systems: mass-spring and simple pendulum', 'Further mechanics (circular motion & oscillations)', {
    AQA: ['3.6.1.3'],
    OCR: ['5.3.1'],
    Edexcel: ['183'],
    WJEC: ['3.2(i)', '3.2(j)'],
  }),
  concept('FM.SHMENERGY', 'Energy in simple harmonic motion', 'Further mechanics (circular motion & oscillations)', {
    AQA: ['3.6.1.3'],
    OCR: ['5.3.2'],
    Edexcel: ['188'],
    WJEC: ['3.2(k)'],
  }),
  concept('FM.DAMP', 'Damping of oscillations', 'Further mechanics (circular motion & oscillations)', {
    AQA: ['3.6.1.4'],
    OCR: ['5.3.3'],
    Edexcel: ['188', '191'],
    WJEC: ['3.2(l)', '3.2(m)', '3.2(n)'],
  }),
  concept('FM.RESON', 'Free and forced vibrations, resonance', 'Further mechanics (circular motion & oscillations)', {
    AQA: ['3.6.1.4'],
    OCR: ['5.3.3'],
    Edexcel: ['186', '187', '189', '190'],
    WJEC: ['3.2(o)', '3.2(p)', '3.2(q)'],
  }),

  // ── Thermal physics ───────────────────────────────────────────────────────
  concept('TH.TEMP', 'Temperature, thermal equilibrium, the kelvin scale, absolute zero', 'Thermal physics', {
    AQA: ['3.6.2.3'],
    OCR: ['5.1.1'],
    Edexcel: ['148'],
    WJEC: ['3.4(a)', '3.4(b)', '3.4(c)', '3.4(d)', '3.4(e)'],
  }, { partial: ['AQA'] }),
  concept('TH.INTERNAL', 'Internal energy', 'Thermal physics', {
    AQA: ['3.6.2.1'],
    OCR: ['5.1.2'],
    Edexcel: ['147'],
    WJEC: ['3.4(a)', '3.4(b)', '3.4(c)'],
  }),
  concept('TH.SHC', 'Specific heat capacity', 'Thermal physics', {
    AQA: ['3.6.2.1'],
    OCR: ['5.1.3'],
    Edexcel: ['144'],
    WJEC: ['3.4(j)', '3.4(k)'],
  }),
  concept('TH.LATENT', 'Latent heat and phase change', 'Thermal physics', {
    AQA: ['3.6.2.1'],
    OCR: ['5.1.3'],
    Edexcel: ['144', '146'],
  }),
  concept('TH.GASLAWS', 'Empirical gas laws (Boyle\'s, Charles\'s law etc.)', 'Thermal physics', {
    AQA: ['3.6.2.2'],
    OCR: ['5.1.4'],
    Edexcel: ['151'],
  }, { partial: ['OCR'], related: ['TH.IDEAL'] }),
  concept('TH.IDEAL', 'Ideal gas equation, moles and the Avogadro constant', 'Thermal physics', {
    AQA: ['3.6.2.2'],
    OCR: ['5.1.4'],
    Edexcel: ['150'],
    WJEC: ['3.3(a)', '3.3(d)', '3.3(e)'],
  }),
  concept('TH.KINETIC', 'Kinetic theory: derivation of pV = ⅓Nm⟨c²⟩', 'Thermal physics', {
    AQA: ['3.6.2.3'],
    OCR: ['5.1.4'],
    Edexcel: ['149'],
    WJEC: ['3.3(b)', '3.3(c)'],
  }),
  concept('TH.KE', 'Molecular kinetic energy and temperature, r.m.s. speed', 'Thermal physics', {
    AQA: ['3.6.2.3'],
    OCR: ['5.1.4'],
    Edexcel: ['148', '152'],
    WJEC: ['3.3(f)', '3.4(a)', '3.4(b)', '3.4(c)'],
  }),
  concept('TH.FIRSTLAW', 'First law of thermodynamics, work done by a gas (p–V)', 'Thermal physics', {
    AQA: ['3.11.2.1', '3.11.2.2'],
    WJEC: ['3.4(f)', '3.4(g)', '3.4(h)', '3.4(i)'],
  }, { related: ['TH.INTERNAL', 'TH.IDEAL'] }),

  // ── Gravitational fields ──────────────────────────────────────────────────
  concept('GRAV.NEWTON', 'Newton\'s law of gravitation', 'Gravitational fields', {
    AQA: ['3.7.2.1'],
    OCR: ['5.4.2'],
    Edexcel: ['176'],
    WJEC: ['4.2', '4.3(a)', '4.3(b)', '4.3(c)', '4.3(d)', '4.3(g)'],
  }),
  concept('GRAV.FIELD', 'Gravitational field strength, field lines, uniform and radial fields', 'Gravitational fields', {
    AQA: ['3.7.2.2'],
    OCR: ['5.4.1'],
    Edexcel: ['18', '174', '175', '177'],
    WJEC: ['4.2'],
  }),
  concept('GRAV.POT', 'Gravitational potential and potential energy', 'Gravitational fields', {
    AQA: ['3.7.2.3'],
    OCR: ['5.4.4'],
    Edexcel: ['178'],
    WJEC: ['4.2'],
  }),
  concept('GRAV.ORBIT', 'Orbits, Kepler\'s third law, satellites (incl. geostationary)', 'Gravitational fields', {
    AQA: ['3.7.2.4'],
    OCR: ['5.4.3'],
    Edexcel: ['180'],
    WJEC: ['4.3(a)', '4.3(b)', '4.3(c)', '4.3(d)', '4.3(g)'],
  }),
  concept('GRAV.ESCAPE', 'Escape velocity', 'Gravitational fields', {
    AQA: ['3.7.2.4'],
    OCR: ['5.4.4'],
  }, { related: ['GRAV.POT'] }),
  concept('GRAV.COMPARE', 'Comparison of gravitational and electric fields; the field concept', 'Gravitational fields', {
    AQA: ['3.7.1'],
    OCR: ['6.2.4'],
    Edexcel: ['179'],
    WJEC: ['4.2'],
  }, { partial: ['OCR'] }),

  // ── Electric fields ───────────────────────────────────────────────────────
  concept('EF.COULOMB', 'Coulomb\'s law', 'Electric fields', {
    AQA: ['3.7.3.1'],
    OCR: ['6.2.2'],
    Edexcel: ['110'],
    WJEC: ['4.2'],
  }),
  concept('EF.FIELD', 'Electric field strength, field lines, uniform fields and parallel plates', 'Electric fields', {
    AQA: ['3.7.3.2'],
    OCR: ['6.2.1', '6.2.3'],
    Edexcel: ['108', '109', '111', '113', '115'],
    WJEC: ['4.1(a)', '4.1(b)', '4.1(c)', '4.1(d)', '4.1(e)', '4.1(f)', '4.2'],
  }, { partial: ['WJEC'] }),
  concept('EF.POT', 'Electric potential and potential energy', 'Electric fields', {
    AQA: ['3.7.3.3'],
    OCR: ['6.2.4'],
    Edexcel: ['112', '114'],
    WJEC: ['4.2'],
  }),
  concept('EF.MOTION', 'Motion of charged particles in electric fields', 'Electric fields', {
    AQA: ['3.7.3.2', '3.12.1.2'],
    OCR: ['4.2.2', '6.2.3'],
    Edexcel: ['113'],
    WJEC: ['4.4(i)', '4.4(j)'],
  }, { partial: ['Edexcel', 'WJEC'] }),

  // ── Capacitance ───────────────────────────────────────────────────────────
  concept('CAP.DEF', 'Capacitance, C = Q/V', 'Capacitance', {
    AQA: ['3.7.4.1'],
    OCR: ['6.1.1'],
    Edexcel: ['116'],
    WJEC: ['4.1(a)', '4.1(b)', '4.1(c)', '4.1(d)', '4.1(e)', '4.1(f)'],
  }),
  concept('CAP.PLATE', 'Parallel-plate capacitor, permittivity and dielectrics', 'Capacitance', {
    AQA: ['3.7.4.2'],
    OCR: ['6.1.1'],
    WJEC: ['4.1(a)', '4.1(b)', '4.1(c)', '4.1(d)', '4.1(e)', '4.1(f)'],
  }, { partial: ['OCR'], related: ['CAP.DEF', 'EF.FIELD'] }),
  concept('CAP.ENERGY', 'Energy stored by a capacitor', 'Capacitance', {
    AQA: ['3.7.4.3'],
    OCR: ['6.1.2'],
    Edexcel: ['117'],
    WJEC: ['4.1(g)'],
  }),
  concept('CAP.EXP', 'Capacitor charge and discharge, time constant, exponential equations', 'Capacitance', {
    AQA: ['3.7.4.4'],
    OCR: ['6.1.3'],
    Edexcel: ['118', '119', '120'],
    WJEC: ['4.1(i)', '4.1(j)'],
  }),
  concept('CAP.COMBINE', 'Capacitors in series and parallel', 'Capacitance', {
    OCR: ['6.1.1'],
    WJEC: ['4.1(h)'],
  }, { related: ['CAP.DEF'] }),

  // ── Magnetic fields & electromagnetic induction ───────────────────────────
  concept('MAG.FLUXDENS', 'Magnetic flux density, F = BIl, Fleming\'s left-hand rule', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.1'],
    OCR: ['6.3.1'],
    Edexcel: ['121', '123'],
    WJEC: ['4.4(a)', '4.4(b)', '4.4(c)'],
  }),
  concept('MAG.MOVING', 'Force on moving charges (F = Bqv), circular paths, velocity selectors', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.2', '3.12.1.2'],
    OCR: ['6.3.2'],
    Edexcel: ['122', '134'],
    WJEC: ['4.4(a)', '4.4(b)', '4.4(c)', '4.4(d)', '4.4(i)', '4.4(j)'],
  }),
  concept('MAG.FLUX', 'Magnetic flux and flux linkage', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.3'],
    OCR: ['6.3.3'],
    Edexcel: ['121'],
    WJEC: ['4.5'],
  }),
  concept('MAG.INDUCTION', 'Electromagnetic induction: Faraday\'s and Lenz\'s laws', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.4'],
    OCR: ['6.3.3'],
    Edexcel: ['124', '125', '126', '127'],
    WJEC: ['4.5'],
  }),
  concept('MAG.GENERATOR', 'E.m.f. induced in a rotating coil; generators/alternators', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.4', '3.7.5.5'],
    OCR: ['6.3.3'],
    WJEC: ['4.5'],
  }, { partial: ['AQA'], related: ['MAG.INDUCTION'] }),
  concept('MAG.AC', 'Alternating current: peak and r.m.s. values', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.5'],
    Edexcel: ['128', '129'],
    WJEC: ['4A(a)', '4A(b)', '4A(c)', '4A(d)', '4A(e)', '4A(f)', '4A(g)'],
  }, { related: ['MAG.GENERATOR', 'MAG.INDUCTION'] }),
  concept('MAG.TRANSFORMER', 'Transformers and power transmission', 'Magnetic fields & electromagnetic induction', {
    AQA: ['3.7.5.6'],
    OCR: ['6.3.3'],
  }, { related: ['MAG.INDUCTION'] }),
  concept('MAG.FIELDPATTERNS', 'Magnetic field patterns of wires, coils and solenoids (B = μ₀ I / 2 pi a etc.)', 'Magnetic fields & electromagnetic induction', {
    WJEC: ['4.4(e)', '4.4(f)', '4.4(g)', '4.4(h)'],
  }, { related: ['MAG.FLUXDENS'] }),

  // ── Nuclear physics ───────────────────────────────────────────────────────
  concept('NUC.RUTHERFORD', 'Rutherford alpha-scattering and evidence for the nucleus', 'Nuclear physics', {
    AQA: ['3.8.1.1'],
    OCR: ['6.4.1'],
    Edexcel: ['131'],
  }),
  concept('NUC.ABG', 'Alpha, beta and gamma radiation: properties, absorption, inverse-square law', 'Nuclear physics', {
    AQA: ['3.8.1.2'],
    OCR: ['6.4.3'],
    Edexcel: ['169', '171'],
    WJEC: ['3.5(a)', '3.5(b)'],
  }),
  concept('NUC.DECAY', 'Radioactive decay: activity, decay constant, half-life, exponential law', 'Nuclear physics', {
    AQA: ['3.8.1.3', '3.10.6.2'],
    OCR: ['6.4.3'],
    Edexcel: ['172', '173'],
    WJEC: ['3.5(d)', '3.5(e)', '3.5(f)', '3.5(g)', '3.5(h)'],
  }),
  concept('NUC.EQUATIONS', 'Nuclear/decay equations and their balancing', 'Nuclear physics', {
    AQA: ['3.2.1.2', '3.8.1.2', '3.8.1.4'],
    OCR: ['6.4.3'],
    Edexcel: ['143', '170'],
    WJEC: ['3.5(a)', '3.5(b)'],
  }, { partial: ['AQA', 'WJEC'] }),
  concept('NUC.BACKGROUND', 'Background radiation and its correction', 'Nuclear physics', {
    AQA: ['3.8.1.2'],
    Edexcel: ['168'],
    WJEC: ['3.5(c)'],
  }),
  concept('NUC.APPS', 'Applications of radioactivity (dating, tracing)', 'Nuclear physics', {
    AQA: ['3.8.1.3'],
    OCR: ['6.4.3'],
  }, { related: ['NUC.DECAY'] }),
  concept('NUC.SAFETY', 'Safety, handling and storage of radioactive sources; risks', 'Nuclear physics', {
    AQA: ['3.8.1.8'],
  }, { related: ['NUC.ABG'] }),
  concept('NUC.STABILITY', 'N–Z stability curve, decay modes, nuclear excited states', 'Nuclear physics', {
    AQA: ['3.8.1.4'],
  }),
  concept('NUC.RADIUS', 'Nuclear radius (closest approach, R = r₀A^(1/3)) and nuclear density', 'Nuclear physics', {
    AQA: ['3.8.1.5'],
    OCR: ['6.4.1'],
  }),
  concept('NUC.MASSENERGY', 'Mass-energy equivalence, mass defect, binding energy, atomic mass unit', 'Nuclear physics', {
    AQA: ['3.8.1.6'],
    OCR: ['6.4.4'],
    Edexcel: ['137', '164', '165'],
    WJEC: ['3.6(a)', '3.6(b)', '3.6(c)'],
  }),
  concept('NUC.FISSFUS', 'Nuclear fission and fusion; binding energy per nucleon curve', 'Nuclear physics', {
    AQA: ['3.8.1.6', '3.8.1.7'],
    OCR: ['6.4.4'],
    Edexcel: ['166', '167'],
    WJEC: ['3.6(d)', '3.6(e)', '4D(b(iv))'],
  }),
  concept('NUC.REACTOR', 'Fission reactors: moderation, control, criticality', 'Nuclear physics', {
    AQA: ['3.8.1.7'],
    OCR: ['6.4.4'],
  }, { partial: ['OCR'], related: ['NUC.FISSFUS'] }),

  // ── Astrophysics & cosmology ──────────────────────────────────────────────
  concept('AST.DISTANCE', 'Astronomical distances: parallax, parsec, light year, standard candles', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.1', '3.9.2.2'],
    OCR: ['5.5.3'],
    Edexcel: ['157', '158'],
  }, { partial: ['Edexcel'] }),
  concept('AST.BLACKBODY', 'Black-body radiation, Wien\'s law and Stefan\'s law', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.3'],
    OCR: ['5.5.2'],
    Edexcel: ['153', '154', '155'],
    WJEC: ['1.6(b)', '1.6(c)', '1.6(d)'],
  }, { partial: ['Edexcel'] }),
  concept('AST.LUMINOSITY', 'Luminosity, intensity and the inverse-square law for starlight', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.1'],
    OCR: ['5.5.2'],
    Edexcel: ['156'],
    WJEC: ['1.6(b)', '1.6(c)', '1.6(d)'],
  }, { partial: ['AQA', 'OCR'] }),
  concept('AST.SPECTRA', 'Stellar spectra and spectral classification', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.4'],
    OCR: ['5.5.2'],
    WJEC: ['1.6(a)', '1.6(e)'],
  }),
  concept('AST.HR', 'Hertzsprung-Russell diagram and stellar evolution', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.5'],
    OCR: ['5.5.1'],
    Edexcel: ['159', '160'],
  }),
  concept('AST.SUPERNOVA', 'Supernovae, neutron stars and black holes', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.6'],
    OCR: ['5.5.1'],
  }, { related: ['AST.HR'] }),
  concept('AST.DOPPLER', 'The Doppler effect for light/sound (astronomical contexts)', 'Astrophysics & cosmology', {
    AQA: ['3.9.3.1'],
    OCR: ['5.5.3'],
    Edexcel: ['161'],
    WJEC: ['4.3(h)', '4.3(i)', '4.3(j)'],
  }),
  concept('AST.HUBBLE', 'Redshift, Hubble\'s law, the Big Bang and the age/fate of the universe', 'Astrophysics & cosmology', {
    AQA: ['3.9.3.2', '3.9.3.3'],
    OCR: ['5.5.3'],
    Edexcel: ['162', '163'],
    WJEC: ['4.3(k)', '4.3(l)', '4.3(m)'],
  }, { partial: ['Edexcel'] }),
  concept('AST.DARK', 'Dark matter and dark energy', 'Astrophysics & cosmology', {
    AQA: ['3.9.2.6'],
    OCR: ['5.5.3'],
    Edexcel: ['163'],
    WJEC: ['4.3(e)', '4.3(f)', '4.3(k)', '4.3(l)', '4.3(m)'],
  }, { partial: ['AQA', 'Edexcel'], related: ['AST.HUBBLE'] }),
  concept('AST.TELESCOPE', 'Telescopes: optical, radio, IR/UV/X-ray; resolving and collecting power', 'Astrophysics & cosmology', {
    AQA: ['3.9.1.1', '3.9.1.2', '3.9.1.3', '3.9.1.4'],
  }, { related: ['WAV.DIFFRACT'] }),
  concept('AST.EXOPLANET', 'Detection of exoplanets', 'Astrophysics & cosmology', {
    AQA: ['3.9.3.4'],
    WJEC: ['4.3(h)', '4.3(i)', '4.3(j)'],
  }, { partial: ['WJEC'], related: ['AST.DOPPLER', 'GRAV.ORBIT'] }),

  // ── Medical physics ───────────────────────────────────────────────────────
  concept('MED.XRAY-1', 'X-rays: production, image detection and attenuation', 'Medical physics', {
    AQA: ['3.10.5.1', '3.10.5.2', '3.10.5.3'],
    OCR: ['6.5.1'],
    WJEC: ['4B(a)', '4B(b)', '4B(d)', '4B(e)', '4B(f)'],
  }),
  concept('MED.XRAY-2', 'X-rays: CT scanning, X-ray therapy and comparing imaging methods', 'Medical physics', {
    AQA: ['3.10.5.4', '3.10.6.4', '3.10.6.6'],
    OCR: ['6.5.1'],
    WJEC: ['4B(c)', '4B(g)', '4B(n)'],
  }),
  concept('MED.ULTRA', 'Ultrasound imaging: A- and B- scans, acoustic impedance, coupling', 'Medical physics', {
    AQA: ['3.10.4.1', '3.10.6.6'],
    OCR: ['6.5.3'],
    WJEC: ['4B(h)', '4B(i)', '4B(j)', '4B(k)'],
  }),
  concept('MED.MRI', 'Magnetic resonance imaging (MRI)', 'Medical physics', {
    AQA: ['3.10.4.3', '3.10.6.6'],
    WJEC: ['4B(l)', '4B(m)'],
  }),
  concept('MED.NUCMED', 'Nuclear medicine: tracers, gamma camera, PET', 'Medical physics', {
    AQA: ['3.10.6.1', '3.10.6.2', '3.10.6.3', '3.10.6.4', '3.10.6.5', '3.10.6.6'],
    OCR: ['6.5.2'],
    WJEC: ['4B(q)', '4B(r)', '4B(s)'],
  }),
  concept('MED.EYE', 'Physics of the eye and correction of vision defects', 'Medical physics', {
    AQA: ['3.10.1.1', '3.10.1.2'],
  }, { related: ['WAV.LENS'] }),
  concept('MED.EAR', 'Physics of the ear and hearing', 'Medical physics', {
    AQA: ['3.10.2.1', '3.10.2.2', '3.10.2.3'],
  }, { related: ['WAV.INTENSITY'] }),
  concept('MED.ECG', 'ECG and biological potentials', 'Medical physics', {
    AQA: ['3.10.3.1'],
  }),
  concept('MED.DOSE', 'Radiation dosimetry: absorbed/equivalent/effective dose', 'Medical physics', {
    AQA: ['3.10.6.1'],
    WJEC: ['4B(o-1)', '4B(o-2)', '4B(p)'],
  }, { related: ['NUC.SAFETY', 'NUC.ABG'] }),

  // ── Specialist option content ─────────────────────────────────────────────
  concept('OPT.ROT-1', 'Rotational dynamics: moment of inertia, rotational kinetic energy and rotational motion', 'Specialist option content', {
    AQA: ['3.11.1.1', '3.11.1.2', '3.11.1.3'],
    WJEC: ['4C(e)', '4C(f)', '4C(k)'],
  }, { partial: ['WJEC'], related: ['FM.CIRC'] }),
  concept('OPT.ROT-2', 'Rotational dynamics: torque, angular acceleration, angular momentum, work and power', 'Specialist option content', {
    AQA: ['3.11.1.4', '3.11.1.5', '3.11.1.6'],
    WJEC: ['4C(g)', '4C(h)', '4C(i)', '4C(j)'],
  }, { partial: ['WJEC'], related: ['FM.CIRC'] }),
  concept('OPT.ENGINES-1', 'Thermodynamics: non-flow processes and p–V diagrams', 'Specialist option content', {
    AQA: ['3.11.2.2', '3.11.2.3'],
  }, { related: ['TH.FIRSTLAW', 'TH.IDEAL'] }),
  concept('OPT.ENGINES-2', 'Heat engines: engine cycles, second law, heat pumps and refrigerators', 'Specialist option content', {
    AQA: ['3.11.2.4', '3.11.2.5', '3.11.2.6'],
  }, { related: ['TH.FIRSTLAW', 'TH.IDEAL'] }),
  concept('OPT.TURNING-1', 'Turning points: cathode rays, thermionic emission, e/m and Millikan', 'Specialist option content', {
    AQA: ['3.12.1.1', '3.12.1.2', '3.12.1.3', '3.12.1.4'],
  }),
  concept('OPT.TURNING-2', 'Turning points: the nature of light, photoelectricity and electron microscopes', 'Specialist option content', {
    AQA: ['3.12.2.1', '3.12.2.2', '3.12.2.3', '3.12.2.4', '3.12.2.5', '3.12.2.6'],
  }),
  concept('OPT.ELEC-1', 'Electronics: MOSFET, Zener diode, photodiode and Hall effect sensor', 'Specialist option content', {
    AQA: ['3.13.1.1', '3.13.1.2', '3.13.1.3', '3.13.1.4'],
  }),
  concept('OPT.ELEC-2', 'Electronics: analogue and digital signals; LC resonance filters', 'Specialist option content', {
    AQA: ['3.13.2.1', '3.13.3.1'],
  }),
  concept('OPT.ELEC-3', 'Electronics: operational amplifiers', 'Specialist option content', {
    AQA: ['3.13.3.2', '3.13.4.1', '3.13.4.2', '3.13.4.3', '3.13.4.4'],
  }),
  concept('OPT.ELEC-4', 'Electronics: combinational and sequential logic, astables', 'Specialist option content', {
    AQA: ['3.13.5.1', '3.13.5.2', '3.13.5.3'],
  }),
  concept('OPT.ELEC-5', 'Electronics: communication systems, transmission media, multiplexing, AM and FM', 'Specialist option content', {
    AQA: ['3.13.6.1', '3.13.6.2', '3.13.6.3', '3.13.6.4'],
  }),
  concept('OPT.AC-1', 'A.C. circuits: reactance of inductors and capacitors, phasors', 'Specialist option content', {
    WJEC: ['4A(h)', '4A(i)', '4A(j)', '4A(k)', '4A(l)'],
  }, { related: ['MAG.AC'] }),
  concept('OPT.AC-2', 'A.C. circuits: impedance, RCL resonance and Q factor', 'Specialist option content', {
    WJEC: ['4A(m)', '4A(n)', '4A(o)', '4A(p)'],
  }, { related: ['MAG.AC'] }),
  concept('OPT.SPORT', 'Physics of sports (Bernoulli, drag coefficient, sporting applications)', 'Specialist option content', {
    WJEC: ['4C(a)', '4C(b)', '4C(c)', '4C(d)', '4C(l)', '4C(m)', '4C(n)', '4C(o)'],
  }, { related: ['MECH.PROJ', 'MECH.MOMENT'] }),
  concept('OPT.ENERGY-1', 'Energy and the environment: Earth\'s energy balance, solar, wind, tidal and nuclear power', 'Specialist option content', {
    WJEC: ['4D(a(i))', '4D(a(ii))', '4D(a(iii))', '4D(a(iv))', '4D(b(i))', '4D(b(ii))', '4D(b(iii))', '4D(b(iv))'],
  }, { related: ['NUC.FISSFUS', 'MECH.POWER'] }),
  concept('OPT.ENERGY-2', 'Energy and the environment: fuel cells and thermal conduction', 'Specialist option content', {
    WJEC: ['4D(c)', '4D(d)', '4D(e)'],
  }, { related: ['NUC.FISSFUS', 'MECH.POWER'] }),

  // ── Practicals ────────────────────────────────────────────────────────────
  concept('PRAC.G', 'Determining g by free fall', 'Practicals', {
    AQA: ['3.4.1.3'],
    Edexcel: ['19'],
    WJEC: ['1.2(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.RESISTIVITY', 'Resistivity of a wire', 'Practicals', {
    AQA: ['3.5.1.3'],
    Edexcel: ['40'],
    WJEC: ['2.2(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.EMF', 'E.m.f. and internal resistance of a cell', 'Practicals', {
    AQA: ['3.5.1.6'],
    Edexcel: ['46'],
    WJEC: ['2.3(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.YOUNG', 'Young modulus of a wire', 'Practicals', {
    AQA: ['3.4.2.2'],
    Edexcel: ['57'],
    WJEC: ['1.5(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.STRING', 'Stationary waves on a string: frequency, length, tension and mass per unit length', 'Practicals', {
    AQA: ['3.3.1.3'],
    Edexcel: ['69'],
  }, { kind: 'practical' }),
  concept('PRAC.WAVELENGTH', 'Wavelength of light with a double slit and a diffraction grating', 'Practicals', {
    AQA: ['3.3.2.1'],
    Edexcel: ['85'],
    WJEC: ['2.5(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.SHM', 'Simple harmonic motion: mass–spring and pendulum', 'Practicals', {
    AQA: ['3.6.1.3'],
    Edexcel: ['187'],
    WJEC: ['3.2(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.GAS', 'Gas laws: pressure, volume and temperature; estimating absolute zero', 'Practicals', {
    AQA: ['3.6.2.2'],
    Edexcel: ['151'],
    WJEC: ['3.4(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.CAPACITOR', 'Capacitor charge and discharge: finding the time constant', 'Practicals', {
    AQA: ['3.7.4.4'],
    Edexcel: ['119'],
    WJEC: ['4.1(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.BFIELD', 'Force on a current-carrying wire in a magnetic field; Hall probe', 'Practicals', {
    AQA: ['3.7.5.1'],
    WJEC: ['4.4(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.SEARCHCOIL', 'Search coil: flux linkage and angle', 'Practicals', {
    AQA: ['3.7.5.3'],
  }, { kind: 'practical' }),
  concept('PRAC.GAMMA', 'Gamma radiation: inverse-square law and absorption', 'Practicals', {
    AQA: ['3.8.1.2'],
    Edexcel: ['171'],
    WJEC: ['3.5(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.VISCOSITY', 'Viscosity by the falling-ball method', 'Practicals', {
    Edexcel: ['52'],
  }, { kind: 'practical' }),
  concept('PRAC.SOUND', 'Speed of sound in air', 'Practicals', {
    Edexcel: ['64'],
  }, { kind: 'practical' }),
  concept('PRAC.IMPULSE', 'Force on an object and its change of momentum', 'Practicals', {
    Edexcel: ['98'],
  }, { kind: 'practical' }),
  concept('PRAC.COLLISIONS', 'Collisions between small spheres using video analysis', 'Practicals', {
    Edexcel: ['100'],
  }, { kind: 'practical' }),
  concept('PRAC.THERMISTOR', 'Calibrating a thermistor in a potential divider', 'Practicals', {
    Edexcel: ['145'],
  }, { kind: 'practical' }),
  concept('PRAC.LATENT', 'Specific latent heat of a phase change', 'Practicals', {
    Edexcel: ['146'],
  }, { kind: 'practical' }),
  concept('PRAC.SHC', 'Specific heat capacity of a solid', 'Practicals', {
    WJEC: ['3.4(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.DENSITY', 'Density of solids; unknown masses by the principle of moments', 'Practicals', {
    WJEC: ['1.1(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.N2', 'Investigating Newton\'s second law', 'Practicals', {
    WJEC: ['1.3(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.POLARISATION', 'Intensity variations for polarisation', 'Practicals', {
    WJEC: ['2.4(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.REFRACTIVE', 'Refractive index of a material', 'Practicals', {
    WJEC: ['2.6(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.PLANCK', 'Planck constant using LEDs', 'Practicals', {
    WJEC: ['2.7(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.DAMPING', 'Damping of a spring oscillator', 'Practicals', {
    WJEC: ['3.2(P)'],
  }, { kind: 'practical' }),
  concept('PRAC.IV', 'I–V characteristics of a filament lamp and a wire; resistance against temperature', 'Practicals', {
    WJEC: ['2.2(P)'],
  }, { kind: 'practical' }),
]
