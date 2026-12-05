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
}

export const EYE_SHAPE_CATALOG: readonly EyeShapeInfo[] = [
  {
    key: 'almond',
    name: 'Almond',
    observableVia2D: true,
    summary: 'Balanced oval opening with tapered inner and outer corners.',
    traits: 'Moderate aspect ratio; iris usually touches upper and lower lids slightly.',
  },
  {
    key: 'round',
    name: 'Round',
    observableVia2D: true,
    summary: 'Taller vertical opening with a fuller, circular eye contour.',
    traits: 'Higher aspect ratio; more sclera visible around the iris.',
  },
  {
    key: 'upturned',
    name: 'Upturned',
    observableVia2D: true,
    summary: 'Outer corner sits noticeably higher than the inner corner.',
    traits: 'Positive canthal tilt angle; often pairs with Almond or Round.',
  },
  {
    key: 'downturned',
    name: 'Downturned',
    observableVia2D: true,
    summary: 'Outer corner slopes gently lower than the inner corner.',
    traits: 'Negative canthal tilt angle; upper lid curves downward toward the outer edge.',
  },
  {
    key: 'monolid',
    name: 'Monolid',
    observableVia2D: false,
    summary: 'Smooth upper eyelid surface without a pronounced supratarsal crease.',
    traits: 'Requires dedicated eyelid-crease model (not reliably inferred from 2D contours alone).',
  },
  {
    key: 'hooded',
    name: 'Hooded',
    observableVia2D: false,
    summary: 'Upper brow-bone skin folds over part of the eyelid crease.',
    traits: 'Requires upper-lid crease/fold model (not reliably inferred from 2D contours alone).',
  },
  {
    key: 'deep_set',
    name: 'Deep-set',
    observableVia2D: false,
    summary: 'Eyes sit deeper beneath a more prominent brow bone.',
    traits: 'Requires 3D depth or validated orbital appearance model.',
  },
  {
    key: 'protruding',
    name: 'Protruding',
    observableVia2D: false,
    summary: 'Eyes project slightly forward relative to the brow bone.',
    traits: 'Requires 3D depth or validated orbital appearance model.',
  },
] as const;
