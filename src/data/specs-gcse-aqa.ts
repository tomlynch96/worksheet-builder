import type { SpecTopic } from './specs'

// AQA GCSE Biology (8461) v1.0, Chemistry (8462) v1.2 and Physics (8463) v1.1, for teaching
// from September 2016. Every numbered sub-section that has no numbered children has an entry
// (e.g. 4.5.6.1.2 Speed), using AQA's own numbers as refs. AQA does not number the statements
// inside a sub-section, so each title is AQA's heading followed by a short paraphrase of what it
// covers. "(biology only)" etc. marks separate-science content (not in Combined Science);
// "(HT only)" marks Higher Tier content, as in the specification headings.
// A topic is one third-level section (e.g. 4.5.6 Forces and motion), titled "Section · Topic".
// "Key ideas" (4.8 / 4.9 / 4.11) is not assessed content and is left out.

const topic = (ref: string, title: string, points: [string, string][]): SpecTopic => ({
  ref, title, points: points.map(([ref, title]) => ({ ref, title })),
})

export const aqaGCSEBiologyTopics: SpecTopic[] = [
  topic('4.1.1', 'Cell biology · Cell structure', [
    ['4.1.1.1', 'Eukaryotes and prokaryotes: cell structures, size and scale, orders of magnitude; bacterial cells'],
    ['4.1.1.2', 'Animal and plant cells: nucleus, cytoplasm, membrane, mitochondria, ribosomes; cell wall, chloroplasts, vacuole'],
    ['4.1.1.3', 'Cell specialisation: sperm, nerve, muscle, root hair, xylem and phloem cells'],
    ['4.1.1.4', 'Cell differentiation: differentiation in animals and plants; cells gain sub-cellular structures'],
    ['4.1.1.5', 'Microscopy: light vs electron microscopes; magnification = image size ÷ real size; resolution'],
    ['4.1.1.6', 'Culturing microorganisms: binary fission, aseptic technique, culturing on agar, zones of inhibition, mean division time (biology only)'],
  ]),
  topic('4.1.2', 'Cell biology · Cell division', [
    ['4.1.2.1', 'Chromosomes: chromosomes, DNA and genes in the nucleus; pairs of chromosomes'],
    ['4.1.2.2', 'Mitosis and the cell cycle: cell cycle stages, mitosis, growth and repair'],
    ['4.1.2.3', 'Stem cells: embryonic and adult stem cells, meristems, therapeutic cloning, benefits and issues'],
  ]),
  topic('4.1.3', 'Cell biology · Transport in cells', [
    ['4.1.3.1', 'Diffusion: diffusion, factors affecting rate, surface area to volume ratio, exchange surfaces'],
    ['4.1.3.2', 'Osmosis: osmosis through a partially permeable membrane; required practical on plant tissue'],
    ['4.1.3.3', 'Active transport: active transport against a concentration gradient using energy from respiration'],
  ]),
  topic('4.2.1', 'Organisation · Principles of organisation', [
    ['4.2.1', 'Principles of organisation: cells, tissues, organs, organ systems and organisms'],
  ]),
  topic('4.2.2', 'Organisation · Animal tissues, organs and organ systems', [
    ['4.2.2.1', 'The human digestive system: digestive system, enzymes, lock and key, bile; food tests and pH required practicals'],
    ['4.2.2.2', 'The heart and blood vessels: heart structure, pacemaker, coronary arteries, lungs, arteries, veins and capillaries'],
    ['4.2.2.3', 'Blood: plasma, red and white blood cells, platelets'],
    ['4.2.2.4', 'Coronary heart disease: a non-communicable disease: coronary heart disease, stents, statins, faulty valves, heart transplants'],
    ['4.2.2.5', 'Health issues: health, communicable and non-communicable disease, interacting factors'],
    ['4.2.2.6', 'The effect of lifestyle on some non-communicable diseases: risk factors: diet, smoking, exercise, alcohol, carcinogens; interpreting data'],
    ['4.2.2.7', 'Cancer: benign and malignant tumours; risk factors for cancer'],
  ]),
  topic('4.2.3', 'Organisation · Plant tissues, organs and systems', [
    ['4.2.3.1', 'Plant tissues: epidermal, palisade and spongy mesophyll, xylem, phloem, meristem tissue'],
    ['4.2.3.2', 'Plant organ system: transpiration, translocation, stomata and guard cells; factors affecting transpiration'],
  ]),
  topic('4.3.1', 'Infection and response · Communicable diseases', [
    ['4.3.1.1', 'Communicable (infectious) diseases: pathogens (viruses, bacteria, protists, fungi) and how they spread'],
    ['4.3.1.2', 'Viral diseases: measles, HIV, tobacco mosaic virus'],
    ['4.3.1.3', 'Bacterial diseases: Salmonella and gonorrhoea'],
    ['4.3.1.4', 'Fungal diseases: rose black spot'],
    ['4.3.1.5', 'Protist diseases: malaria and mosquito vectors'],
    ['4.3.1.6', 'Human defence systems: non-specific defences; white blood cells: phagocytosis, antibodies, antitoxins'],
    ['4.3.1.7', 'Vaccination: vaccination and herd immunity'],
    ['4.3.1.8', 'Antibiotics and painkillers: antibiotics vs painkillers; antibiotic resistance'],
    ['4.3.1.9', 'Discovery and development of drugs: drug discovery and development, preclinical and clinical trials, placebos, double blind'],
  ]),
  topic('4.3.2', 'Infection and response · Monoclonal antibodies (biology only) (HT only)', [
    ['4.3.2.1', 'Producing monoclonal antibodies: hybridoma cells, producing monoclonal antibodies'],
    ['4.3.2.2', 'Uses of monoclonal antibodies: pregnancy tests, diagnosis, research, cancer treatment; side effects'],
  ]),
  topic('4.3.3', 'Infection and response · Plant disease (biology only)', [
    ['4.3.3.1', 'Detection and identification of plant diseases: signs of plant disease, identification; ion deficiencies (nitrate, magnesium)'],
    ['4.3.3.2', 'Plant defence responses: physical, chemical and mechanical plant defences'],
  ]),
  topic('4.4.1', 'Bioenergetics · Photosynthesis', [
    ['4.4.1.1', 'Photosynthetic reaction: photosynthesis word and symbol equations; endothermic reaction'],
    ['4.4.1.2', 'Rate of photosynthesis: limiting factors, inverse square law (HT), greenhouse economics; required practical'],
    ['4.4.1.3', 'Uses of glucose from photosynthesis: respiration, starch, cellulose, amino acids, fats and oils'],
  ]),
  topic('4.4.2', 'Bioenergetics · Respiration', [
    ['4.4.2.1', 'Aerobic and anaerobic respiration: aerobic and anaerobic respiration equations, fermentation; exothermic reaction'],
    ['4.4.2.2', 'Response to exercise: heart rate, breathing rate, oxygen debt, lactic acid'],
    ['4.4.2.3', 'Metabolism: metabolism: building and breaking down carbohydrates, lipids and proteins; urea'],
  ]),
  topic('4.5.1', 'Homeostasis and response · Homeostasis', [
    ['4.5.1', 'Homeostasis: homeostasis, receptors, coordination centres and effectors'],
  ]),
  topic('4.5.2', 'Homeostasis and response · The human nervous system', [
    ['4.5.2.1', 'Structure and function: nervous system, reflex arc, synapses; reaction time required practical'],
    ['4.5.2.2', 'The brain: cerebral cortex, cerebellum, medulla; studying and treating the brain (biology only)'],
    ['4.5.2.3', 'The eye: structure of the eye, accommodation, myopia and hyperopia (biology only)'],
    ['4.5.2.4', 'Control of body temperature: thermoregulatory centre, sweating, vasodilation and vasoconstriction (biology only)'],
  ]),
  topic('4.5.3', 'Homeostasis and response · Hormonal coordination in humans', [
    ['4.5.3.1', 'Human endocrine system: endocrine glands and their hormones; pituitary as master gland'],
    ['4.5.3.2', 'Control of blood glucose concentration: insulin, glucagon (HT), type 1 and type 2 diabetes'],
    ['4.5.3.3', 'Maintaining water and nitrogen balance in the body: kidneys, ADH (HT), urea, dialysis and transplants (biology only)'],
    ['4.5.3.4', 'Hormones in human reproduction: oestrogen, progesterone, FSH, LH; the menstrual cycle'],
    ['4.5.3.5', 'Contraception: hormonal and non-hormonal contraception'],
    ['4.5.3.6', 'The use of hormones to treat infertility: FSH and LH in fertility drugs; IVF (HT only)'],
    ['4.5.3.7', 'Negative feedback: adrenaline and thyroxine; negative feedback (HT only)'],
  ]),
  topic('4.5.4', 'Homeostasis and response · Plant hormones (biology only)', [
    ['4.5.4.1', 'Control and coordination: auxin, phototropism and gravitropism, gibberellins; required practical'],
    ['4.5.4.2', 'Use of plant hormones: uses of auxins, ethene and gibberellins (HT only)'],
  ]),
  topic('4.6.1', 'Inheritance, variation and evolution · Reproduction', [
    ['4.6.1.1', 'Sexual and asexual reproduction: gametes, meiosis and fertilisation; asexual reproduction by mitosis'],
    ['4.6.1.2', 'Meiosis: meiosis producing four genetically different haploid gametes'],
    ['4.6.1.3', 'Advantages and disadvantages of sexual and asexual reproduction: malaria, fungi, plants: reproducing both ways (biology only)'],
    ['4.6.1.4', 'DNA and the genome: DNA double helix, genes, the genome and the Human Genome Project'],
    ['4.6.1.5', 'DNA structure: nucleotides, complementary bases, protein synthesis (HT), mutations (biology only)'],
    ['4.6.1.6', 'Genetic inheritance: alleles, dominant/recessive, genotype/phenotype, Punnett squares'],
    ['4.6.1.7', 'Inherited disorders: polydactyly, cystic fibrosis, embryo screening'],
    ['4.6.1.8', 'Sex determination: X and Y chromosomes, sex inheritance'],
  ]),
  topic('4.6.2', 'Inheritance, variation and evolution · Variation and evolution', [
    ['4.6.2.1', 'Variation: genetic and environmental variation; mutations'],
    ['4.6.2.2', 'Evolution: evolution by natural selection'],
    ['4.6.2.3', 'Selective breeding: selective breeding and its risks'],
    ['4.6.2.4', 'Genetic engineering: genetic engineering, GM crops, vectors and plasmids (HT)'],
    ['4.6.2.5', 'Cloning: tissue culture, cuttings, embryo transplants, adult cell cloning (biology only)'],
  ]),
  topic('4.6.3', 'Inheritance, variation and evolution · The development of understanding of genetics and evolution', [
    ['4.6.3.1', 'Theory of evolution: Darwin, Wallace and Lamarck (biology only)'],
    ['4.6.3.2', 'Speciation: Wallace and speciation (biology only)'],
    ['4.6.3.3', 'The understanding of genetics: Mendel and the development of genetics (biology only)'],
    ['4.6.3.4', 'Evidence for evolution: fossils and antibiotic resistance as evidence for evolution'],
    ['4.6.3.5', 'Fossils: how fossils form; gaps in the fossil record'],
    ['4.6.3.6', 'Extinction: causes of extinction'],
    ['4.6.3.7', 'Resistant bacteria: MRSA and antibiotic-resistant bacteria'],
  ]),
  topic('4.6.4', 'Inheritance, variation and evolution · Classification of living organisms', [
    ['4.6.4', 'Classification of living organisms: Linnaean classification, binomial names, three-domain system, evolutionary trees'],
  ]),
  topic('4.7.1', 'Ecology · Adaptations, interdependence and competition', [
    ['4.7.1.1', 'Communities: ecosystems, competition, interdependence and stable communities'],
    ['4.7.1.2', 'Abiotic factors: light, temperature, moisture, soil pH and minerals, wind, CO₂, O₂'],
    ['4.7.1.3', 'Biotic factors: food, predators, new pathogens, competition'],
    ['4.7.1.4', 'Adaptations: structural, behavioural and functional adaptations; extremophiles'],
  ]),
  topic('4.7.2', 'Ecology · Organisation of an ecosystem', [
    ['4.7.2.1', 'Levels of organisation: food chains, producers and consumers, predator–prey cycles; quadrats and transects'],
    ['4.7.2.2', 'How materials are cycled: carbon cycle, water cycle, decomposers'],
    ['4.7.2.3', 'Decomposition: factors affecting decay, compost, biogas; required practical (biology only)'],
    ['4.7.2.4', 'Impact of environmental change: environmental change and species distribution (biology only) (HT only)'],
  ]),
  topic('4.7.3', 'Ecology · Biodiversity and the effect of human interaction on ecosystems', [
    ['4.7.3.1', 'Biodiversity: biodiversity and human population growth'],
    ['4.7.3.2', 'Waste management: pollution of water, air and land'],
    ['4.7.3.3', 'Land use: land use and peat bogs'],
    ['4.7.3.4', 'Deforestation: deforestation in tropical areas'],
    ['4.7.3.5', 'Global warming: greenhouse gases and the biological consequences of global warming'],
    ['4.7.3.6', 'Maintaining biodiversity: breeding programmes, habitat protection, hedgerows, recycling'],
  ]),
  topic('4.7.4', 'Ecology · Trophic levels in an ecosystem (biology only)', [
    ['4.7.4.1', 'Trophic levels: trophic levels, apex predators, decomposers'],
    ['4.7.4.2', 'Pyramids of biomass: constructing and interpreting pyramids of biomass'],
    ['4.7.4.3', 'Transfer of biomass: efficiency of biomass transfer between trophic levels'],
  ]),
  topic('4.7.5', 'Ecology · Food production (biology only)', [
    ['4.7.5.1', 'Factors affecting food security: factors affecting food security'],
    ['4.7.5.2', 'Farming techniques: efficiency of food production, factory farming'],
    ['4.7.5.3', 'Sustainable fisheries: fishing quotas and net size'],
    ['4.7.5.4', 'Role of biotechnology: mycoprotein from Fusarium; GM crops such as golden rice'],
  ]),
]

export const aqaGCSEChemistryTopics: SpecTopic[] = [
  topic('4.1.1', 'Atomic structure and the periodic table · A simple model of the atom, symbols, relative atomic mass, electronic charge and isotopes', [
    ['4.1.1.1', 'Atoms, elements and compounds: atoms, elements, compounds; naming compounds; word and symbol equations'],
    ['4.1.1.2', 'Mixtures: mixtures and separation: filtration, crystallisation, distillation, chromatography'],
    ['4.1.1.3', 'The development of the model of the atom: plum pudding model, alpha scattering, Bohr model, discovery of the neutron'],
    ['4.1.1.4', 'Relative electrical charges of subatomic particles: charges of protons, neutrons and electrons'],
    ['4.1.1.5', 'Size and mass of atoms: atomic radius, mass number, atomic number'],
    ['4.1.1.6', 'Relative atomic mass: relative atomic mass from isotope abundance'],
    ['4.1.1.7', 'Electronic structure: electron arrangement in energy levels (shells), e.g. 2,8,1'],
  ]),
  topic('4.1.2', 'Atomic structure and the periodic table · The periodic table', [
    ['4.1.2.1', 'The periodic table: arrangement by atomic number; groups and periods'],
    ['4.1.2.2', 'Development of the periodic table: Mendeleev, early periodic tables, gaps for undiscovered elements'],
    ['4.1.2.3', 'Metals and non-metals: metals form positive ions; where metals and non-metals are in the table'],
    ['4.1.2.4', 'Group 0: noble gases: unreactive, boiling point trend'],
    ['4.1.2.5', 'Group 1: alkali metals: reactions with oxygen, chlorine and water; reactivity trend'],
    ['4.1.2.6', 'Group 7: halogens: diatomic molecules, displacement reactions, reactivity trend'],
  ]),
  topic('4.1.3', 'Atomic structure and the periodic table · Properties of transition metals (chemistry only)', [
    ['4.1.3.1', 'Comparison with Group 1 elements: transition metals vs Group 1: melting point, density, strength, reactivity'],
    ['4.1.3.2', 'Typical properties: ions with different charges, coloured compounds, catalysts'],
  ]),
  topic('4.2.1', 'Bonding, structure, and the properties of matter · Chemical bonds, ionic, covalent and metallic', [
    ['4.2.1.1', 'Chemical bonds: ionic, covalent and metallic bonding overview'],
    ['4.2.1.2', 'Ionic bonding: electron transfer; dot and cross diagrams for ions'],
    ['4.2.1.3', 'Ionic compounds: giant ionic lattices; formula from a diagram'],
    ['4.2.1.4', 'Covalent bonding: shared pairs of electrons; small molecules, polymers, giant covalent structures'],
    ['4.2.1.5', 'Metallic bonding: delocalised electrons in a lattice of positive ions'],
  ]),
  topic('4.2.2', 'Bonding, structure, and the properties of matter · How bonding and structure are related to the properties of substances', [
    ['4.2.2.1', 'The three states of matter: solids, liquids and gases; melting and boiling points; particle model limitations'],
    ['4.2.2.2', 'State symbols: state symbols (s), (l), (g), (aq)'],
    ['4.2.2.3', 'Properties of ionic compounds: high melting points; conduct when melted or dissolved'],
    ['4.2.2.4', 'Properties of small molecules: low melting and boiling points; intermolecular forces; do not conduct'],
    ['4.2.2.5', 'Polymers: polymers: large molecules, strong covalent bonds, solid at room temperature'],
    ['4.2.2.6', 'Giant covalent structures: diamond, graphite and silicon dioxide: very high melting points'],
    ['4.2.2.7', 'Properties of metals and alloys: metallic properties; alloys are harder than pure metals'],
    ['4.2.2.8', 'Metals as conductors: delocalised electrons conduct electricity and heat'],
  ]),
  topic('4.2.3', 'Bonding, structure, and the properties of matter · Structure and bonding of carbon', [
    ['4.2.3.1', 'Diamond: four covalent bonds, very hard, high melting point, no conduction'],
    ['4.2.3.2', 'Graphite: layers of hexagonal rings, delocalised electrons, soft, conducts'],
    ['4.2.3.3', 'Graphene and fullerenes: graphene, Buckminsterfullerene C₆₀, nanotubes'],
  ]),
  topic('4.2.4', 'Bonding, structure, and the properties of matter · Bulk and surface properties of matter including nanoparticles', [
    ['4.2.4.1', 'Sizes of particles and their properties: nanoparticle size, surface area to volume ratio'],
    ['4.2.4.2', 'Uses of nanoparticles: uses and possible risks of nanoparticles'],
  ]),
  topic('4.3.1', 'Quantitative chemistry · Chemical measurements, conservation of mass and the quantitative interpretation of chemical equations', [
    ['4.3.1.1', 'Conservation of mass and balanced chemical equations: law of conservation of mass; balancing equations'],
    ['4.3.1.2', 'Relative formula mass: relative formula mass Mr'],
    ['4.3.1.3', 'Mass changes when a reactant or product is a gas: apparent mass changes when a gas is a reactant or product'],
    ['4.3.1.4', 'Chemical measurements: uncertainty in measurements; range of results'],
  ]),
  topic('4.3.2', 'Quantitative chemistry · Use of amount of substance in relation to masses of pure substances', [
    ['4.3.2.1', 'Moles: the mole, Avogadro constant, moles = mass ÷ Mr (HT only)'],
    ['4.3.2.2', 'Amounts of substances in equations: calculating masses from balanced equations (HT only)'],
    ['4.3.2.3', 'Using moles to balance equations: balancing equations from masses of reactants and products (HT only)'],
    ['4.3.2.4', 'Limiting reactants: limiting reactants and reactants in excess (HT only)'],
    ['4.3.2.5', 'Concentration of solutions: concentration in g/dm³'],
  ]),
  topic('4.3.3', 'Quantitative chemistry · Yield and atom economy of chemical reactions (chemistry only)', [
    ['4.3.3.1', 'Percentage yield: percentage yield = actual ÷ theoretical × 100'],
    ['4.3.3.2', 'Atom economy: atom economy = Mr of desired product ÷ total Mr of reactants × 100'],
  ]),
  topic('4.3.4', 'Quantitative chemistry · Using concentrations of solutions in mol/dm3 (chemistry only)', [
    ['4.3.4', 'Using concentrations of solutions in mol/dm3: concentration in mol/dm³; titration calculations (HT for calculations) (chemistry only)'],
  ]),
  topic('4.3.5', 'Quantitative chemistry · Use of amount of substance in relation to volumes of gases', [
    ['4.3.5', 'Use of amount of substance in relation to volumes of gases: molar gas volume 24 dm³ at room temperature and pressure (HT)'],
  ]),
  topic('4.4.1', 'Chemical changes · Reactivity of metals', [
    ['4.4.1.1', 'Metal oxides: metals react with oxygen to form oxides; oxidation and reduction'],
    ['4.4.1.2', 'The reactivity series: reactivity series from reactions with water and acids; displacement'],
    ['4.4.1.3', 'Extraction of metals and reduction: extraction by reduction with carbon; native metals'],
    ['4.4.1.4', 'Oxidation and reduction in terms of electrons: ionic equations, half equations; OILRIG (HT only)'],
  ]),
  topic('4.4.2', 'Chemical changes · Reactions of acids', [
    ['4.4.2.1', 'Reactions of acids with metals: acids with metals to give salt + hydrogen; redox (HT)'],
    ['4.4.2.2', 'Neutralisation of acids and salt production: acids with alkalis, bases and carbonates; naming salts'],
    ['4.4.2.3', 'Soluble salts: making soluble salts from insoluble oxides/carbonates; required practical'],
    ['4.4.2.4', 'The pH scale and neutralisation: pH scale, indicators, H⁺ and OH⁻ ions in neutralisation'],
    ['4.4.2.5', 'Titrations: titration method; required practical (chemistry only)'],
    ['4.4.2.6', 'Strong and weak acids: strong vs weak, concentrated vs dilute acids; pH and H⁺ concentration (HT only)'],
  ]),
  topic('4.4.3', 'Chemical changes · Electrolysis', [
    ['4.4.3.1', 'The process of electrolysis: electrolytes, cathode and anode, ions moving to electrodes'],
    ['4.4.3.2', 'Electrolysis of molten ionic compounds: electrolysis of molten lead bromide and other molten compounds'],
    ['4.4.3.3', 'Using electrolysis to extract metals: aluminium extraction from aluminium oxide and cryolite'],
    ['4.4.3.4', 'Electrolysis of aqueous solutions: products at electrodes in aqueous solutions; required practical'],
    ['4.4.3.5', 'Representation of reactions at electrodes as half equations: half equations at the electrodes (HT only)'],
  ]),
  topic('4.5.1', 'Energy changes · Exothermic and endothermic reactions', [
    ['4.5.1.1', 'Energy transfer during exothermic and endothermic reactions: exothermic and endothermic reactions and examples; temperature change required practical'],
    ['4.5.1.2', 'Reaction profiles: reaction profiles, activation energy'],
    ['4.5.1.3', 'The energy change of reactions: bond breaking and making; calculating energy change from bond energies (HT only)'],
  ]),
  topic('4.5.2', 'Energy changes · Chemical cells and fuel cells (chemistry only)', [
    ['4.5.2.1', 'Cells and batteries: chemical cells and batteries; factors affecting voltage'],
    ['4.5.2.2', 'Fuel cells: hydrogen fuel cells, half equations (HT); fuel cells vs batteries'],
  ]),
  topic('4.6.1', 'The rate and extent of chemical change · Rate of reaction', [
    ['4.6.1.1', 'Calculating rates of reactions: mean rate = quantity ÷ time; gradients of tangents (HT)'],
    ['4.6.1.2', 'Factors which affect the rates of chemical reactions: concentration, pressure, surface area, temperature, catalysts; required practical'],
    ['4.6.1.3', 'Collision theory and activation energy: collision theory and activation energy'],
    ['4.6.1.4', 'Catalysts: catalysts lower activation energy; enzymes; reaction profiles'],
  ]),
  topic('4.6.2', 'The rate and extent of chemical change · Reversible reactions and dynamic equilibrium', [
    ['4.6.2.1', 'Reversible reactions: reversible reactions, e.g. ammonium chloride'],
    ['4.6.2.2', 'Energy changes and reversible reactions: energy changes in reversible reactions, hydrated copper sulfate'],
    ['4.6.2.3', 'Equilibrium: dynamic equilibrium in a closed system'],
    ['4.6.2.4', 'The effect of changing conditions on equilibrium: Le Chatelier\'s principle (HT only)'],
    ['4.6.2.5', 'The effect of changing concentration: effect of concentration on equilibrium position (HT only)'],
    ['4.6.2.6', 'The effect of temperature changes on equilibrium: effect of temperature on equilibrium position (HT only)'],
    ['4.6.2.7', 'The effect of pressure changes on equilibrium: effect of pressure on gaseous equilibria (HT only)'],
  ]),
  topic('4.7.1', 'Organic chemistry · Carbon compounds as fuels and feedstock', [
    ['4.7.1.1', 'Crude oil, hydrocarbons and alkanes: crude oil, alkanes CnH2n+2: methane to butane'],
    ['4.7.1.2', 'Fractional distillation and petrochemicals: fractional distillation, fractions and petrochemicals'],
    ['4.7.1.3', 'Properties of hydrocarbons: boiling point, viscosity, flammability; complete combustion'],
    ['4.7.1.4', 'Cracking and alkenes: catalytic and steam cracking; alkenes and the bromine water test'],
  ]),
  topic('4.7.2', 'Organic chemistry · Reactions of alkenes and alcohols (chemistry only)', [
    ['4.7.2.1', 'Structure and formulae of alkenes: alkenes CnH2n, the C=C double bond'],
    ['4.7.2.2', 'Reactions of alkenes: combustion and addition reactions of alkenes with H₂, H₂O and halogens'],
    ['4.7.2.3', 'Alcohols: alcohols, fermentation, reactions and uses'],
    ['4.7.2.4', 'Carboxylic acids: carboxylic acids, reactions and esters'],
  ]),
  topic('4.7.3', 'Organic chemistry · Synthetic and naturally occurring polymers (chemistry only)', [
    ['4.7.3.1', 'Addition polymerisation: addition polymers, repeating units, monomers'],
    ['4.7.3.2', 'Condensation polymerisation: condensation polymers from two functional groups (HT only)'],
    ['4.7.3.3', 'Amino acids: amino acids and polypeptides (HT only)'],
    ['4.7.3.4', 'DNA (deoxyribonucleic acid) and other naturally occurring polymers: DNA, proteins, starch and cellulose as natural polymers'],
  ]),
  topic('4.8.1', 'Chemical analysis · Purity, formulations and chromatography', [
    ['4.8.1.1', 'Pure substances: pure substances, melting and boiling points'],
    ['4.8.1.2', 'Formulations: formulations such as fuels, paints, medicines, alloys'],
    ['4.8.1.3', 'Chromatography: paper chromatography, Rf values; required practical'],
  ]),
  topic('4.8.2', 'Chemical analysis · Identification of common gases', [
    ['4.8.2.1', 'Test for hydrogen: squeaky pop test for hydrogen'],
    ['4.8.2.2', 'Test for oxygen: glowing splint test for oxygen'],
    ['4.8.2.3', 'Test for carbon dioxide: limewater test for carbon dioxide'],
    ['4.8.2.4', 'Test for chlorine: damp litmus paper bleached by chlorine'],
  ]),
  topic('4.8.3', 'Chemical analysis · Identification of ions by chemical and spectroscopic means', [
    ['4.8.3.1', 'Flame tests: flame tests for lithium, sodium, potassium, calcium and copper ions'],
    ['4.8.3.2', 'Metal hydroxides: sodium hydroxide precipitates for metal ions'],
    ['4.8.3.3', 'Carbonates: carbonate test with dilute acid and limewater'],
    ['4.8.3.4', 'Halides: halide test with silver nitrate'],
    ['4.8.3.5', 'Sulfates: sulfate test with barium chloride'],
    ['4.8.3.6', 'Instrumental methods: advantages of instrumental methods'],
    ['4.8.3.7', 'Flame emission spectroscopy: flame emission spectroscopy'],
  ]),
  topic('4.9.1', 'Chemistry of the atmosphere · The composition and evolution of the Earth\'s atmosphere', [
    ['4.9.1.1', 'The proportions of different gases in the atmosphere: composition of today\'s atmosphere'],
    ['4.9.1.2', 'The Earth\'s early atmosphere: volcanic activity, carbon dioxide, water vapour, oceans'],
    ['4.9.1.3', 'How oxygen increased: algae, plants and photosynthesis'],
    ['4.9.1.4', 'How carbon dioxide decreased: dissolving in oceans, sedimentary rocks, fossil fuels'],
  ]),
  topic('4.9.2', 'Chemistry of the atmosphere · Carbon dioxide and methane as greenhouse gases', [
    ['4.9.2.1', 'Greenhouse gases: the greenhouse effect'],
    ['4.9.2.2', 'Human activities which contribute to an increase in greenhouse gases in the atmosphere: human activities increasing greenhouse gases; peer review and uncertainty'],
    ['4.9.2.3', 'Global climate change: effects of global climate change'],
    ['4.9.2.4', 'The carbon footprint and its reduction: carbon footprint and ways to reduce it'],
  ]),
  topic('4.9.3', 'Chemistry of the atmosphere · Common atmospheric pollutants and their sources', [
    ['4.9.3.1', 'Atmospheric pollutants from fuels: carbon monoxide, soot, sulfur dioxide, oxides of nitrogen'],
    ['4.9.3.2', 'Properties and effects of atmospheric pollutants: effects of atmospheric pollutants on health and the environment'],
  ]),
  topic('4.10.1', 'Using resources · Using the Earth\'s resources and obtaining potable water', [
    ['4.10.1.1', 'Using the Earth\'s resources and sustainable development: finite and renewable resources, sustainable development'],
    ['4.10.1.2', 'Potable water: potable water: filtration, sterilisation, desalination; required practical'],
    ['4.10.1.3', 'Waste water treatment: sewage treatment'],
    ['4.10.1.4', 'Alternative methods of extracting metals: phytomining and bioleaching (HT only)'],
  ]),
  topic('4.10.2', 'Using resources · Life cycle assessment and recycling', [
    ['4.10.2.1', 'Life cycle assessment: life cycle assessments'],
    ['4.10.2.2', 'Ways of reducing the use of resources: reuse and recycling'],
  ]),
  topic('4.10.3', 'Using resources · Using materials (chemistry only)', [
    ['4.10.3.1', 'Corrosion and its prevention: rusting, barriers and sacrificial protection'],
    ['4.10.3.2', 'Alloys as useful materials: bronze, brass, steels, gold and aluminium alloys'],
    ['4.10.3.3', 'Ceramics, polymers and composites: glass, clay ceramics, polymers and composites'],
  ]),
  topic('4.10.4', 'Using resources · The Haber process and the use of NPK fertilisers (chemistry only)', [
    ['4.10.4.1', 'The Haber process: Haber process conditions and equilibrium'],
    ['4.10.4.2', 'Production and uses of NPK fertilisers: NPK fertilisers and their production'],
  ]),
]

export const aqaGCSEPhysicsTopics: SpecTopic[] = [
  topic('4.1.1', 'Energy · Energy changes in a system, and the ways energy is stored', [
    ['4.1.1.1', 'Energy stores and systems: energy stores and systems, energy transfers'],
    ['4.1.1.2', 'Changes in energy: Ek = ½mv², Ee = ½ke², Ep = mgh'],
    ['4.1.1.3', 'Energy changes in systems: specific heat capacity, ΔE = mcΔθ; required practical'],
    ['4.1.1.4', 'Power: power as rate of energy transfer, P = E/t and P = W/t'],
  ]),
  topic('4.1.2', 'Energy · Conservation and dissipation of energy', [
    ['4.1.2.1', 'Energy transfers in a system: conservation of energy, wasted energy, thermal conductivity; insulation required practical (physics only)'],
    ['4.1.2.2', 'Efficiency: efficiency = useful output ÷ total input; increasing efficiency (HT)'],
  ]),
  topic('4.1.3', 'Energy · National and global energy resources', [
    ['4.1.3', 'National and global energy resources: renewable and non-renewable energy resources; trends in their use'],
  ]),
  topic('4.2.1', 'Electricity · Current, potential difference and resistance', [
    ['4.2.1.1', 'Standard circuit diagram symbols: standard circuit diagram symbols'],
    ['4.2.1.2', 'Electrical charge and current: charge flow Q = It; current in a single closed loop'],
    ['4.2.1.3', 'Current, resistance and potential difference: V = IR; resistance required practical'],
    ['4.2.1.4', 'Resistors: I–V characteristics of resistors, lamps and diodes; thermistors and LDRs; required practical'],
  ]),
  topic('4.2.2', 'Electricity · Series and parallel circuits', [
    ['4.2.2', 'Series and parallel circuits: current, p.d. and resistance in series and parallel circuits'],
  ]),
  topic('4.2.3', 'Electricity · Domestic uses and safety', [
    ['4.2.3.1', 'Direct and alternating potential difference: a.c. and d.c.; UK mains 230 V, 50 Hz'],
    ['4.2.3.2', 'Mains electricity: live, neutral and earth wires; three-core cables'],
  ]),
  topic('4.2.4', 'Electricity · Energy transfers', [
    ['4.2.4.1', 'Power: P = VI and P = I²R'],
    ['4.2.4.2', 'Energy transfers in everyday appliances: energy transferred E = Pt and E = QV in appliances'],
    ['4.2.4.3', 'The National Grid: step-up and step-down transformers in the National Grid'],
  ]),
  topic('4.2.5', 'Electricity · Static electricity (physics only)', [
    ['4.2.5.1', 'Static charge: charging by friction, sparks, attraction and repulsion'],
    ['4.2.5.2', 'Electric fields: electric field around a charged object'],
  ]),
  topic('4.3.1', 'Particle model of matter · Changes of state and the particle model', [
    ['4.3.1.1', 'Density of materials: density ρ = m/V; required practical'],
    ['4.3.1.2', 'Changes of state: melting, boiling, sublimation; mass is conserved'],
  ]),
  topic('4.3.2', 'Particle model of matter · Internal energy and energy transfers', [
    ['4.3.2.1', 'Internal energy: internal energy = kinetic + potential energy of particles'],
    ['4.3.2.2', 'Temperature changes in a system and specific heat capacity: ΔE = mcΔθ'],
    ['4.3.2.3', 'Changes of state and specific latent heat: E = mL; latent heat of fusion and vaporisation; heating and cooling graphs'],
  ]),
  topic('4.3.3', 'Particle model of matter · Particle model and pressure', [
    ['4.3.3.1', 'Particle motion in gases: particle motion, temperature and gas pressure'],
    ['4.3.3.2', 'Pressure in gases: pV = constant at constant temperature (physics only)'],
    ['4.3.3.3', 'Increasing the pressure of a gas: doing work on a gas raises its temperature (physics only) (HT only)'],
  ]),
  topic('4.4.1', 'Atomic structure · Atoms and isotopes', [
    ['4.4.1.1', 'The structure of an atom: radius of atom and nucleus; energy levels and electron transitions'],
    ['4.4.1.2', 'Mass number, atomic number and isotopes: atomic number, mass number, isotopes, ions'],
    ['4.4.1.3', 'The development of the model of the atom: plum pudding, alpha scattering, Bohr, Chadwick'],
  ]),
  topic('4.4.2', 'Atomic structure · Atoms and nuclear radiation', [
    ['4.4.2.1', 'Radioactive decay and nuclear radiation: alpha, beta, gamma and neutron radiation; activity in becquerels'],
    ['4.4.2.2', 'Nuclear equations: alpha and beta decay equations'],
    ['4.4.2.3', 'Half-lives and the random nature of radioactive decay: half-life, random decay; net decline as a ratio (HT)'],
    ['4.4.2.4', 'Radioactive contamination: contamination vs irradiation; peer review'],
  ]),
  topic('4.4.3', 'Atomic structure · Hazards and uses of radioactive emissions and of background radiation', [
    ['4.4.3.1', 'Background radiation: natural and man-made background radiation; dose in sieverts'],
    ['4.4.3.2', 'Different half-lives of radioactive isotopes: how half-life affects hazards'],
    ['4.4.3.3', 'Uses of nuclear radiation: medical tracers and radiotherapy'],
  ]),
  topic('4.4.4', 'Atomic structure · Nuclear fission and fusion (physics only)', [
    ['4.4.4.1', 'Nuclear fission: fission of uranium/plutonium, chain reactions'],
    ['4.4.4.2', 'Nuclear fusion: fusion of light nuclei'],
  ]),
  topic('4.5.1', 'Forces · Forces and their interactions', [
    ['4.5.1.1', 'Scalar and vector quantities: scalars and vectors; vector arrows'],
    ['4.5.1.2', 'Contact and non-contact forces: contact and non-contact forces'],
    ['4.5.1.3', 'Gravity: weight W = mg; centre of mass'],
    ['4.5.1.4', 'Resultant forces: resultant forces, free body diagrams; resolving forces (HT)'],
  ]),
  topic('4.5.2', 'Forces · Work done and energy transfer', [
    ['4.5.2', 'Work done and energy transfer: work done W = Fs; 1 J = 1 N m'],
  ]),
  topic('4.5.3', 'Forces · Forces and elasticity', [
    ['4.5.3', 'Forces and elasticity: elastic and inelastic deformation; F = ke; Ee = ½ke²; required practical'],
  ]),
  topic('4.5.4', 'Forces · Moments, levers and gears (physics only)', [
    ['4.5.4', 'Moments, levers and gears: moments M = Fd, levers and gears (physics only)'],
  ]),
  topic('4.5.5', 'Forces · Pressure and pressure differences in fluids (physics only)', [
    ['4.5.5.1.1', 'Pressure in a fluid 1: pressure p = F/A at a surface'],
    ['4.5.5.1.2', 'Pressure in a fluid 2: p = hρg; upthrust, floating and sinking (HT only)'],
    ['4.5.5.2', 'Atmospheric pressure: atmospheric pressure decreasing with height'],
  ]),
  topic('4.5.6', 'Forces · Forces and motion', [
    ['4.5.6.1.1', 'Distance and displacement: distance (scalar) and displacement (vector)'],
    ['4.5.6.1.2', 'Speed: typical speeds; s = vt'],
    ['4.5.6.1.3', 'Velocity: velocity as speed in a given direction; circular motion'],
    ['4.5.6.1.4', 'The distance–time relationship: distance–time graphs; speed from the gradient'],
    ['4.5.6.1.5', 'Acceleration: a = Δv/t; velocity–time graphs; v² − u² = 2as; g ≈ 9.8 m/s²; terminal velocity'],
    ['4.5.6.2.1', 'Newton\'s First Law: balanced forces, inertia'],
    ['4.5.6.2.2', 'Newton\'s Second Law: F = ma; inertial mass (HT); required practical'],
    ['4.5.6.2.3', 'Newton\'s Third Law: equal and opposite interaction pairs'],
    ['4.5.6.3.1', 'Stopping distance: stopping distance = thinking distance + braking distance'],
    ['4.5.6.3.2', 'Reaction time: reaction times and factors affecting them'],
    ['4.5.6.3.3', 'Factors affecting braking distance 1: road and brake conditions'],
    ['4.5.6.3.4', 'Factors affecting braking distance 2: braking force, work done by brakes; large decelerations'],
  ]),
  topic('4.5.7', 'Forces · Momentum (HT only)', [
    ['4.5.7.1', 'Momentum is a property of moving objects: p = mv'],
    ['4.5.7.2', 'Conservation of momentum: conservation of momentum in collisions and explosions'],
    ['4.5.7.3', 'Changes in momentum: F = mΔv/Δt; safety features (physics only)'],
  ]),
  topic('4.6.1', 'Waves · Waves in air, fluids and solids', [
    ['4.6.1.1', 'Transverse and longitudinal waves: transverse and longitudinal waves'],
    ['4.6.1.2', 'Properties of waves: amplitude, wavelength, frequency, period; the wave equation v = fλ, T = 1/f; ripple tank required practical'],
    ['4.6.1.3', 'Reflection of waves: reflection, absorption and transmission at boundaries (physics only)'],
    ['4.6.1.4', 'Sound waves: sound in solids, the human ear, frequency range of hearing (physics only) (HT only)'],
    ['4.6.1.5', 'Waves for detection and exploration: ultrasound, seismic P- and S-waves, echo sounding (physics only) (HT only)'],
  ]),
  topic('4.6.2', 'Waves · Electromagnetic waves', [
    ['4.6.2.1', 'Types of electromagnetic waves: the electromagnetic spectrum in order'],
    ['4.6.2.2', 'Properties of electromagnetic waves 1: refraction and ray diagrams; wave front diagrams (HT)'],
    ['4.6.2.3', 'Properties of electromagnetic waves 2: production and absorption by atoms; hazards of UV, X-rays and gamma rays'],
    ['4.6.2.4', 'Uses and applications of electromagnetic waves: uses of radio waves, microwaves, infrared, visible light, UV, X-rays and gamma rays'],
    ['4.6.2.5', 'Lenses: convex and concave lenses, ray diagrams, magnification = image height ÷ object height (physics only)'],
    ['4.6.2.6', 'Visible light: colour, specular and diffuse reflection, filters (physics only)'],
  ]),
  topic('4.6.3', 'Waves · Black body radiation (physics only)', [
    ['4.6.3.1', 'Emission and absorption of infrared radiation: all bodies emit and absorb infrared; required practical'],
    ['4.6.3.2', 'Perfect black bodies and radiation: perfect black bodies; radiation and the temperature of the Earth'],
  ]),
  topic('4.7.1', 'Magnetism and electromagnetism · Permanent and induced magnetism, magnetic forces and fields', [
    ['4.7.1.1', 'Poles of a magnet: magnetic poles, attraction and repulsion; permanent and induced magnets'],
    ['4.7.1.2', 'Magnetic fields: magnetic field lines, compasses, the Earth\'s field'],
  ]),
  topic('4.7.2', 'Magnetism and electromagnetism · The motor effect', [
    ['4.7.2.1', 'Electromagnetism: field around a wire and a solenoid; electromagnets'],
    ['4.7.2.2', 'Fleming\'s left-hand rule: Fleming\'s left-hand rule, F = BIl (HT only)'],
    ['4.7.2.3', 'Electric motors: how a coil rotates in a magnetic field (HT only)'],
    ['4.7.2.4', 'Loudspeakers: loudspeakers and headphones (physics only) (HT only)'],
  ]),
  topic('4.7.3', 'Magnetism and electromagnetism · Induced potential, transformers and the National Grid (physics only) (HT only)', [
    ['4.7.3.1', 'Induced potential: the generator effect; factors affecting induced p.d. (HT only)'],
    ['4.7.3.2', 'Uses of the generator effect: alternators and dynamos; output graphs (HT only)'],
    ['4.7.3.3', 'Microphones: dynamic microphones (HT only)'],
    ['4.7.3.4', 'Transformers: transformers, Vp/Vs = np/ns, VsIs = VpIp (HT only)'],
  ]),
  topic('4.8.1', 'Space physics (physics only) · Solar system; stability of orbital motions; satellites (physics only)', [
    ['4.8.1.1', 'Our solar system: Sun, planets, dwarf planets, moons; the Milky Way'],
    ['4.8.1.2', 'The life cycle of a star: nebula to main sequence, red giant/supergiant, white dwarf, supernova, neutron star, black hole'],
    ['4.8.1.3', 'Orbital motion, natural and artificial satellites: circular orbits, changing velocity at constant speed; artificial satellites'],
  ]),
  topic('4.8.2', 'Space physics (physics only) · Red-shift (physics only)', [
    ['4.8.2', 'Red-shift: red-shift, the expanding universe, the Big Bang, dark matter and dark energy (physics only)'],
  ]),
]
