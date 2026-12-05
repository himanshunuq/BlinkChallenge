import {
  EYE_ANATOMY_CATALOG,
  EYE_ANIMATION_MODES,
  findAnatomyPart,
} from '../src/features/eye3d/eyeAnatomyCatalog';

describe('3D Eye Anatomy Catalog', () => {
  test('includes all 10 required anatomical structures with full educational details', () => {
    const expectedMeshes = [
      'Cornea',
      'Iris',
      'Pupil',
      'Lens',
      'Retina',
      'Sclera',
      'Choroid',
      'Vitreous_Humor',
      'Optic_Nerve',
      'Ciliary_Body',
    ];

    expect(EYE_ANATOMY_CATALOG.length).toBe(10);
    for (const mesh of expectedMeshes) {
      const part = findAnatomyPart(mesh);
      expect(part).toBeDefined();
      expect(part?.name.length).toBeGreaterThan(2);
      expect(part?.latinName.length).toBeGreaterThan(2);
      expect(part?.dimensions.length).toBeGreaterThan(5);
      expect(part?.opticalRole.length).toBeGreaterThan(5);
      expect(part?.bloodAndNerveSupply.length).toBeGreaterThan(5);
      expect(part?.shortDescription.length).toBeGreaterThan(10);
      expect(part?.functionDesc.length).toBeGreaterThan(10);
      expect(part?.location.length).toBeGreaterThan(5);
      expect(part?.funFact.length).toBeGreaterThan(10);
    }
  });

  test('provides all required animated learning modes', () => {
    const modes = EYE_ANIMATION_MODES.map((m) => m.mode);
    expect(modes).toContain('pupilDilation');
    expect(modes).toContain('visionPath');
    expect(modes).toContain('lensAccommodation');
  });
});
