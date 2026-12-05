export type EyeAnatomyMeshName =
  | 'Cornea'
  | 'Iris'
  | 'Pupil'
  | 'Lens'
  | 'Retina'
  | 'Sclera'
  | 'Choroid'
  | 'Vitreous_Humor'
  | 'Optic_Nerve'
  | 'Ciliary_Body';

export type EyeAnatomyLayer = 'outer' | 'middle' | 'inner';

export type EyeAnimationMode =
  | 'none'
  | 'pupilDilation'
  | 'visionPath'
  | 'lensAccommodation';

export interface EyeAnatomyPart {
  meshName: EyeAnatomyMeshName;
  name: string;
  latinName: string;
  layer: EyeAnatomyLayer;
  colorHex: string;
  dimensions: string;
  opticalRole: string;
  bloodAndNerveSupply: string;
  shortDescription: string;
  functionDesc: string;
  location: string;
  funFact: string;
  relatedTopics: string;
}

export const EYE_GLOBAL_SPECS = [
  { label: 'Globe Diameter', value: '~24 mm' },
  { label: 'Total Power', value: '~60 Diopters' },
  { label: 'Photoreceptors', value: '~126M cells' },
  { label: 'Weight', value: '~7.5 grams' },
] as const;

export const EYE_ANATOMY_CATALOG: readonly EyeAnatomyPart[] = [
  {
    meshName: 'Cornea',
    name: 'Cornea',
    latinName: 'Cornea',
    layer: 'outer',
    colorHex: '#BAE6FD',
    dimensions: '~11.5 mm diameter · ~0.55 mm central thickness',
    opticalRole: 'Refractive index 1.376 · ~43 Diopters (~2/3 of eye focus)',
    bloodAndNerveSupply:
      'Avascular (nourished by tear film & aqueous humor) · Sensory: CN V1',
    shortDescription:
      'The crystal-clear, dome-shaped front window of the eye.',
    functionDesc:
      'Bends (refracts) incoming light rays first—providing roughly two-thirds of the eye’s total focusing power—and shields inner tissues from dust and germs.',
    location: 'Anterior center of the outer eye, continuous with the sclera.',
    funFact:
      'The cornea contains no blood vessels; it receives oxygen directly from the air and nutrients from tears and aqueous humor.',
    relatedTopics: 'Astigmatism, Keratoconus, Corneal Reflex',
  },
  {
    meshName: 'Iris',
    name: 'Iris',
    latinName: 'Iris',
    layer: 'middle',
    colorHex: '#2894B8',
    dimensions: '~12 mm outer diameter · ~0.4 mm thickness',
    opticalRole: 'Optical diaphragm controlling aperture size (f/2.1 to f/8)',
    bloodAndNerveSupply:
      'Major arterial circle · Autonomic CN III (parasympathetic) & sympathetic',
    shortDescription:
      'The colored muscular ring surrounding the pupil.',
    functionDesc:
      'Contracts and relaxes radial and circular smooth muscles to adjust pupil diameter and control how much light enters the eye.',
    location: 'Between the cornea and the lens in the anterior segment.',
    funFact:
      'Every person’s iris texture pattern is unique, shaped by melanin pigment and microscopic tissue fibers.',
    relatedTopics: 'Iris Melanin, Heterochromia, Pupillary Light Reflex',
  },
  {
    meshName: 'Pupil',
    name: 'Pupil',
    latinName: 'Pupilla',
    layer: 'middle',
    colorHex: '#0F172A',
    dimensions: '~2 mm (bright light) to ~8 mm (dim light) diameter',
    opticalRole: 'Central aperture regulating retinal irradiance & depth of field',
    bloodAndNerveSupply:
      'Controlled by iris sphincter (CN III) and dilator (sympathetic) muscles',
    shortDescription:
      'The dark circular opening at the center of the iris.',
    functionDesc:
      'Acts like a camera aperture, constricting in bright light to protect the retina and dilating in dim light to let more photons in.',
    location: 'Center of the iris.',
    funFact:
      'The pupil looks black because light entering it is mostly absorbed by tissues inside the eye rather than reflected back out.',
    relatedTopics: 'Miosis (Constriction), Mydriasis (Dilation), Depth of Field',
  },
  {
    meshName: 'Lens',
    name: 'Crystalline Lens',
    latinName: 'Lens crystallina',
    layer: 'inner',
    colorHex: '#D8F2FF',
    dimensions: '~9–10 mm diameter · ~3.5–4.5 mm axial thickness',
    opticalRole: 'Refractive index 1.386–1.406 · ~18–20 Diopters (adjustable)',
    bloodAndNerveSupply:
      'Avascular in adults (nourished by aqueous humor) · Suspended by zonules',
    shortDescription:
      'A flexible, transparent biconvex structure behind the iris.',
    functionDesc:
      'Fine-tunes focus onto the retina by changing its curvature (accommodation) for near and distant objects.',
    location: 'Directly behind the pupil and iris, suspended by zonular fibers.',
    funFact:
      'Unlike the cornea, the lens changes shape dynamically throughout youth—becoming rounder for reading and flatter for distant views.',
    relatedTopics: 'Accommodation, Presbyopia, Cataract',
  },
  {
    meshName: 'Ciliary_Body',
    name: 'Ciliary Body',
    latinName: 'Corpus ciliare',
    layer: 'middle',
    colorHex: '#BD424D',
    dimensions: '~6 mm wide ring around the anterior uvea',
    opticalRole: 'Drives lens accommodation & secretes clear aqueous humor',
    bloodAndNerveSupply:
      'Long posterior & anterior ciliary arteries · Parasympathetic CN III',
    shortDescription:
      'A ring of muscle and secretory tissue encircling the lens.',
    functionDesc:
      'Controls lens shape during accommodation and produces aqueous humor to nourish the front of the eye and maintain intraocular pressure.',
    location: 'Behind the iris, forming a belt around the crystalline lens.',
    funFact:
      'When the ciliary muscle contracts, tension on the suspensory ligaments relaxes, allowing the elastic lens to thicken for near focus.',
    relatedTopics: 'Aqueous Humor Flow, Intraocular Pressure, Accommodation',
  },
  {
    meshName: 'Sclera',
    name: 'Sclera',
    latinName: 'Sclera',
    layer: 'outer',
    colorHex: '#EDEDE8',
    dimensions: '~0.3 mm (muscle insertions) to ~1.0 mm (posterior) thick',
    opticalRole: 'Opaque structural shell preventing stray off-axis light',
    bloodAndNerveSupply:
      'Episcleral & choroidal vessels · Short & long ciliary nerves',
    shortDescription:
      'The tough, white fibrous outer shell of the eyeball.',
    functionDesc:
      'Maintains the spherical shape of the eye, protects delicate internal structures, and anchors the extraocular muscles that move the eye.',
    location: 'Surrounds the eyeball from the corneal limbus to the optic nerve.',
    funFact:
      'Humans have a uniquely visible white sclera compared to most primates, making gaze direction easy to read socially.',
    relatedTopics: 'Collagen Matrix, Extraocular Muscle Insertion, Limbus',
  },
  {
    meshName: 'Choroid',
    name: 'Choroid',
    latinName: 'Choroidea',
    layer: 'middle',
    colorHex: '#751F29',
    dimensions: '~0.2–0.3 mm thick vascular pigmented membrane',
    opticalRole: 'Absorbs stray photons like the matte black interior of a camera',
    bloodAndNerveSupply:
      'Short & long posterior ciliary arteries · Vortex veins',
    shortDescription:
      'A darkly pigmented, blood-vessel-rich middle layer.',
    functionDesc:
      'Supplies oxygen and nutrients to the outer retina and absorbs stray light inside the eye to prevent internal reflections.',
    location: 'Sandwiched between the outer sclera and the inner retina.',
    funFact:
      'The choroid has one of the highest blood-flow rates per gram of tissue in the entire human body.',
    relatedTopics: 'Uveal Tract, Melanin Absorption, Photoreceptor Nutrition',
  },
  {
    meshName: 'Retina',
    name: 'Retina',
    latinName: 'Retina',
    layer: 'inner',
    colorHex: '#EBA83D',
    dimensions: '~0.1 mm (fovea) to ~0.5 mm thick · 10 histological layers',
    opticalRole: 'Image sensor converting focused light into neural impulses',
    bloodAndNerveSupply:
      'Central retinal artery (inner) & choroid (outer) · Photoreceptors',
    shortDescription:
      'The light-sensitive neural tissue lining the back of the eye.',
    functionDesc:
      'Converts focused light into electrical neural signals using rod (low-light) and cone (color/detail) photoreceptors.',
    location: 'Innermost posterior wall of the eye cavity.',
    funFact:
      'The central macula and fovea pack cones densely to give sharp, detailed vision for reading and recognizing faces.',
    relatedTopics: 'Rods & Cones, Macula & Fovea, Phototransduction',
  },
  {
    meshName: 'Vitreous_Humor',
    name: 'Vitreous Humor',
    latinName: 'Corpus vitreum',
    layer: 'inner',
    colorHex: '#ADE6F5',
    dimensions: '~4 mL volume (~80% of total eyeball volume)',
    opticalRole: 'Refractive index 1.336 · Clear optical transmission medium',
    bloodAndNerveSupply: 'Avascular transparent hydrogel (99% water + collagen)',
    shortDescription:
      'The clear, gel-like substance filling the main eye cavity.',
    functionDesc:
      'Supports the eyeball’s round shape, keeps the retina gently pressed against the choroid, and lets light pass cleanly to the back.',
    location: 'Between the back of the lens and the retina.',
    funFact:
      'The vitreous humor is about 99% water stabilized by a delicate mesh of collagen fibers and hyaluronic acid.',
    relatedTopics: 'Posterior Segment, Eye Floaters, Optical Clarity',
  },
  {
    meshName: 'Optic_Nerve',
    name: 'Optic Nerve',
    latinName: 'Nervus opticus (CN II)',
    layer: 'inner',
    colorHex: '#F0D18A',
    dimensions: '~1.2 million axons · ~3–4 mm diameter with meningeal sheath',
    opticalRole: 'High-bandwidth neural data cable to the visual cortex',
    bloodAndNerveSupply:
      'Central retinal artery & ophthalmic artery branches · Cranial Nerve II',
    shortDescription:
      'The cable of over one million nerve fibers exiting the back of the eye.',
    functionDesc:
      'Transmits visual electrical signals from the retina to the visual cortex of the brain for image interpretation.',
    location: 'Exits the posterior pole of the eye toward the brain.',
    funFact:
      'Where the optic nerve leaves the retina there are no photoreceptors, creating a small natural blind spot that the brain seamlessly fills in.',
    relatedTopics: 'Optic Disc, Physiological Blind Spot, Visual Pathway',
  },
] as const;

export function findAnatomyPart(
  meshName: string | null | undefined,
): EyeAnatomyPart | undefined {
  if (!meshName) return undefined;
  return EYE_ANATOMY_CATALOG.find((p) => p.meshName === meshName);
}

export const EYE_ANIMATION_MODES: readonly {
  mode: EyeAnimationMode;
  label: string;
  description: string;
}[] = [
  {
    mode: 'none',
    label: 'Explore',
    description: 'Free 360° orbit, zoom, and tap-to-inspect mode.',
  },
  {
    mode: 'pupilDilation',
    label: 'Pupil Dilation',
    description:
      'Simulates how the pupil constricts in bright light and dilates in dim light.',
  },
  {
    mode: 'visionPath',
    label: 'How Vision Works',
    description:
      'Animates light entering the cornea, passing the pupil and lens, focusing on the retina, and traveling via the optic nerve.',
  },
  {
    mode: 'lensAccommodation',
    label: 'Lens Focus',
    description:
      'Shows the crystalline lens thickening for near objects and flattening for distant focus.',
  },
] as const;
