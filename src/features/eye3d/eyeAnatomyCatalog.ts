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
  layer: EyeAnatomyLayer;
  shortDescription: string;
  functionDesc: string;
  location: string;
  funFact: string;
}

export const EYE_ANATOMY_CATALOG: readonly EyeAnatomyPart[] = [
  {
    meshName: 'Cornea',
    name: 'Cornea',
    layer: 'outer',
    shortDescription:
      'The crystal-clear, dome-shaped front window of the eye.',
    functionDesc:
      'Bends (refracts) incoming light rays first—providing roughly two-thirds of the eye’s total focusing power—and shields inner tissues from dust and germs.',
    location: 'Anterior center of the outer eye, continuous with the sclera.',
    funFact:
      'The cornea contains no blood vessels; it receives oxygen directly from the air and nutrients from tears and aqueous humor.',
  },
  {
    meshName: 'Iris',
    name: 'Iris',
    layer: 'middle',
    shortDescription:
      'The colored muscular ring surrounding the pupil.',
    functionDesc:
      'Contracts and relaxes radial and circular smooth muscles to adjust pupil diameter and control how much light enters the eye.',
    location: 'Between the cornea and the lens in the anterior segment.',
    funFact:
      'Every person’s iris texture pattern is unique, shaped by melanin pigment and microscopic tissue fibers.',
  },
  {
    meshName: 'Pupil',
    name: 'Pupil',
    layer: 'middle',
    shortDescription:
      'The dark circular opening at the center of the iris.',
    functionDesc:
      'Acts like a camera aperture, constricting in bright light to protect the retina and dilating in dim light to let more photons in.',
    location: 'Center of the iris.',
    funFact:
      'The pupil looks black because light entering it is mostly absorbed by tissues inside the eye rather than reflected back out.',
  },
  {
    meshName: 'Lens',
    name: 'Crystalline Lens',
    layer: 'inner',
    shortDescription:
      'A flexible, transparent biconvex structure behind the iris.',
    functionDesc:
      'Fine-tunes focus onto the retina by changing its curvature (accommodation) for near and distant objects.',
    location: 'Directly behind the pupil and iris, suspended by zonular fibers.',
    funFact:
      'Unlike the cornea, the lens changes shape dynamically throughout youth—becoming rounder for reading and flatter for distant views.',
  },
  {
    meshName: 'Ciliary_Body',
    name: 'Ciliary Body',
    layer: 'middle',
    shortDescription:
      'A ring of muscle and secretory tissue encircling the lens.',
    functionDesc:
      'Controls lens shape during accommodation and produces aqueous humor to nourish the front of the eye and maintain intraocular pressure.',
    location: 'Behind the iris, forming a belt around the crystalline lens.',
    funFact:
      'When the ciliary muscle contracts, tension on the suspensory ligaments relaxes, allowing the elastic lens to thicken for near focus.',
  },
  {
    meshName: 'Sclera',
    name: 'Sclera',
    layer: 'outer',
    shortDescription:
      'The tough, white fibrous outer shell of the eyeball.',
    functionDesc:
      'Maintains the spherical shape of the eye, protects delicate internal structures, and anchors the extraocular muscles that move the eye.',
    location: 'Surrounds the eyeball from the corneal limbus to the optic nerve.',
    funFact:
      'Humans have a uniquely visible white sclera compared to most primates, making gaze direction easy to read socially.',
  },
  {
    meshName: 'Choroid',
    name: 'Choroid',
    layer: 'middle',
    shortDescription:
      'A darkly pigmented, blood-vessel-rich middle layer.',
    functionDesc:
      'Supplies oxygen and nutrients to the outer retina and absorbs stray light inside the eye to prevent internal reflections.',
    location: 'Sandwiched between the outer sclera and the inner retina.',
    funFact:
      'The choroid has one of the highest blood-flow rates per gram of tissue in the entire human body.',
  },
  {
    meshName: 'Retina',
    name: 'Retina',
    layer: 'inner',
    shortDescription:
      'The light-sensitive neural tissue lining the back of the eye.',
    functionDesc:
      'Converts focused light into electrical neural signals using rod (low-light) and cone (color/detail) photoreceptors.',
    location: 'Innermost posterior wall of the eye cavity.',
    funFact:
      'The central macula and fovea pack cones densely to give sharp, detailed vision for reading and recognizing faces.',
  },
  {
    meshName: 'Vitreous_Humor',
    name: 'Vitreous Humor',
    layer: 'inner',
    shortDescription:
      'The clear, gel-like substance filling the main eye cavity.',
    functionDesc:
      'Supports the eyeball’s round shape, keeps the retina gently pressed against the choroid, and lets light pass cleanly to the back.',
    location: 'Between the back of the lens and the retina.',
    funFact:
      'The vitreous humor is about 99% water stabilized by a delicate mesh of collagen fibers and hyaluronic acid.',
  },
  {
    meshName: 'Optic_Nerve',
    name: 'Optic Nerve',
    layer: 'inner',
    shortDescription:
      'The cable of over one million nerve fibers exiting the back of the eye.',
    functionDesc:
      'Transmits visual electrical signals from the retina to the visual cortex of the brain for image interpretation.',
    location: 'Exits the posterior pole of the eye toward the brain.',
    funFact:
      'Where the optic nerve leaves the retina there are no photoreceptors, creating a small natural blind spot that the brain seamlessly fills in.',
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
