export type EyeShapeKey =
  | 'almond'
  | 'round'
  | 'monolid'
  | 'hooded'
  | 'upturned'
  | 'downturned'
  | 'deep_set'
  | 'protruding';

export interface EyeShapeInfo {
  key: EyeShapeKey;
  name: string;
  observableVia2D: boolean;
  summary: string;
  traits: string;
  whatItMeans: string;
  visualTip: string;
}

export const EYE_SHAPE_CATALOG: readonly EyeShapeInfo[] = [
  {
    key: 'almond',
    name: 'Almond',
    observableVia2D: true,
    summary: 'Balanced oval opening with tapered inner and outer corners.',
    traits: 'Moderate aspect ratio; iris usually touches upper and lower lids slightly.',
    whatItMeans:
      'Almond proportions indicate a balanced horizontal-to-vertical eye width with softly pointed corners. It is one of the most symmetrical baseline eye proportions for framing glasses and natural camera angles.',
    visualTip:
      'Most eyewear frames and natural straight-on camera angles complement almond proportions evenly.',
  },
  {
    key: 'round',
    name: 'Round',
    observableVia2D: true,
    summary: 'Taller vertical opening with a fuller, circular eye contour.',
    traits: 'Higher aspect ratio; more sclera visible around the iris.',
    whatItMeans:
      'Round proportions indicate a wider vertical opening relative to horizontal width, creating an open, expressive appearance where more of the iris and surrounding sclera are visible.',
    visualTip:
      'Angular or rectangular eyewear frames and slightly elevated camera angles help balance the circular contour.',
  },
  {
    key: 'upturned',
    name: 'Upturned',
    observableVia2D: true,
    summary: 'Outer corner sits noticeably higher than the inner corner.',
    traits: 'Positive canthal tilt angle; often pairs with Almond or Round.',
    whatItMeans:
      'An upturned orientation indicates a positive canthal tilt where the outer corner lifts slightly above the inner corner, giving the eyes a naturally lifted silhouette.',
    visualTip:
      'Softening outer-corner lines or choosing rounded/aviator frames pairs naturally with an upward tilt.',
  },
  {
    key: 'downturned',
    name: 'Downturned',
    observableVia2D: true,
    summary: 'Outer corner slopes gently lower than the inner corner.',
    traits: 'Negative canthal tilt angle; upper lid curves downward toward the outer edge.',
    whatItMeans:
      'A downturned orientation indicates a gentle downward slope toward the outer corner, creating a relaxed, soft eye contour.',
    visualTip:
      'Frames with a slight upward browline (such as subtle cat-eye or upswept shapes) add visual lift.',
  },
  {
    key: 'monolid',
    name: 'Monolid',
    observableVia2D: false,
    summary: 'Smooth upper eyelid surface without a pronounced supratarsal crease.',
    traits: 'Requires dedicated eyelid-crease model (not reliably inferred from 2D contours alone).',
    whatItMeans:
      'Monolid indicates a smooth upper eyelid plane with minimal or no visible crease fold when looking straight ahead, which is a common natural anatomical variation.',
    visualTip:
      'Even front lighting helps camera-based tracking read eye-openness cleanly without brow shadows.',
  },
  {
    key: 'hooded',
    name: 'Hooded',
    observableVia2D: false,
    summary: 'Upper brow-bone skin folds over part of the eyelid crease.',
    traits: 'Requires upper-lid crease/fold model (not reliably inferred from 2D contours alone).',
    whatItMeans:
      'Hooded proportions indicate that the brow-area skin naturally drapes over the eyelid crease, making the mobile lid look smaller when the eyes are open.',
    visualTip:
      'Holding the camera at eye level rather than from above avoids exaggerating the upper lid fold.',
  },
  {
    key: 'deep_set',
    name: 'Deep-set',
    observableVia2D: false,
    summary: 'Eyes sit deeper beneath a more prominent brow bone.',
    traits: 'Requires 3D depth or validated orbital appearance model.',
    whatItMeans:
      'Deep-set proportions indicate eyes positioned slightly further back under the brow ridge, which naturally casts subtle shadow across the upper lid.',
    visualTip:
      'Direct front-facing light reduces brow-ridge shadows for clearer eye visibility.',
  },
  {
    key: 'protruding',
    name: 'Protruding',
    observableVia2D: false,
    summary: 'Eyes project slightly forward relative to the brow bone.',
    traits: 'Requires 3D depth or validated orbital appearance model.',
    whatItMeans:
      'Protruding proportions indicate a more forward-set eye contour relative to the brow bone, giving a prominent, wide-open lid appearance.',
    visualTip:
      'Soft diffused lighting minimizes harsh specular highlights on the eyelids.',
  },
] as const;

export function findEyeShapeInfo(name: string): EyeShapeInfo | undefined {
  return EYE_SHAPE_CATALOG.find(
    (item) => item.name.toLowerCase() === name.toLowerCase(),
  );
}
