import {
  formatProductSnapshotEntries,
  formatStyleSnapshotEntries,
  getOrderFabricFee,
  resolveStyleOptionImage,
} from '@/lib/utils/order-display';
import {
  calculateStitchingFee,
  getStitchingTiers,
} from '@/lib/constants/pricing';
import {
  calculateFrockAddonFee,
  calculatePantCoatAddonFee,
  calculateWaistcoatSherwaniAddonFee,
  calculateWomenOnlyShirtAddonFee,
  calculateWomenSuitAddonFee,
  calculateMenSuitAddonFee,
} from '@/lib/constants/customizations';

function toMap(entries: Array<{ label: string; value: string }>) {
  return Object.fromEntries(entries.map((e) => [e.label, e.value]));
}

describe('Waistcoat / Sherwani Step 2 pricing & tiers', () => {
  it('returns Sherwani prices (6,999 / 7,499 / 7,999), days, and Premium Stitching tier', () => {
    const tiers = getStitchingTiers(
      'male',
      'waistcoat',
      null,
      undefined,
      'sherwani'
    );
    expect(tiers).toHaveLength(3);
    expect(tiers[0]).toMatchObject({
      key: 'basic',
      name: 'Basic Stitching',
      days: '9-10 Days',
      price: 6999,
    });
    expect(tiers[1]).toMatchObject({
      key: 'standard',
      name: 'Standard Stitching',
      days: '7-8 Days',
      price: 7499,
    });
    expect(tiers[2]).toMatchObject({
      key: 'luxury',
      name: 'Premium Stitching',
      days: '5 Days',
      price: 7999,
    });
    expect(
      calculateStitchingFee(
        'male',
        'waistcoat',
        'luxury',
        null,
        undefined,
        'sherwani'
      )
    ).toBe(7999);
    expect(
      calculateStitchingFee(
        'male',
        'waistcoat',
        'standard',
        null,
        undefined,
        'waistcoat'
      )
    ).toBe(4000);
  });

  it('renders Sherwani garment style and design style in Admin/PDF formatter', () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'male',
      garmentSubtype: 'waistcoat',
      waistcoatStyle: 'sherwani',
      sherwaniStyle: 'Double Breast Coat',
      sleeveStyle: 'Plain Sleeve',
      fitType: 'Tailored Fit',
    });
    const map = toMap(entries);
    expect(map['Garment Style']).toBe('Sherwani');
    expect(map['Sherwani Style']).toBe('Double Breast Coat');
    expect(map['Sleeves']).toBe('Plain Sleeve');
  });

  it('calculates Waistcoat collar and Sherwani style add-on prices accurately', () => {
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'waistcoat',
        collarStyle: 'Classic V Neck Collar',
        stitchMode: 'custom',
      }).total
    ).toBe(0);
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'waistcoat',
        collarStyle: 'Sherwani Collar',
        stitchMode: 'custom',
      }).total
    ).toBe(300);
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'waistcoat',
        collarStyle: 'Waistcoat Style',
        stitchMode: 'custom',
      }).total
    ).toBe(500);
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'sherwani',
        sherwaniStyle: 'Classic Long Coat',
        stitchMode: 'custom',
      }).total
    ).toBe(0);
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'sherwani',
        sherwaniStyle: 'Button Long Coat',
        stitchMode: 'custom',
      }).total
    ).toBe(750);
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'sherwani',
        sherwaniStyle: 'Double Breast Coat',
        stitchMode: 'custom',
      }).total
    ).toBe(1500);
    expect(
      calculateWaistcoatSherwaniAddonFee({
        waistcoatStyle: 'sherwani',
        sherwaniStyle: 'Double Breast Coat',
        stitchMode: 'same_as_image',
      }).total
    ).toBe(0);
  });

  it("calculates Women's Shalwar Kameez and Only Shirt add-on prices accurately", () => {
    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Straight Sleeve',
        sleeveStyle: 'Full sleeve',
        trouserStyle: 'Straight Trouser',
        hasTrouser: true,
        stitchMode: 'custom',
      }).total
    ).toBe(0);

    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Regular Cuff Sleeve',
        sleeveStyle: 'Full sleeve',
        trouserStyle: 'Wide-Leg Trouser',
        hasTrouser: true,
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveDesignExtra: 100, bottomExtra: 200, total: 300 });

    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Flared Sleeve',
        sleeveStyle: 'Three Quarter',
        trouserStyle: 'Tapered Trouser',
        hasTrouser: true,
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveDesignExtra: 150, bottomExtra: 200, total: 350 });

    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Bell Sleeve',
        sleeveStyle: 'Full sleeve',
        trouserStyle: 'Patiala Shalwar',
        hasTrouser: true,
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveDesignExtra: 150, bottomExtra: 300, total: 450 });

    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Bell Sleeve',
        sleeveStyle: 'Full sleeve',
        trouserStyle: 'Dhoti Shalwar',
        hasTrouser: false, // Only Shirt ignores bottom selection
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveDesignExtra: 150, bottomExtra: 0, total: 150 });

    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Bell Sleeve',
        sleeveStyle: 'Sleeveless', // Sleeveless ignores sleeve design
        trouserStyle: 'Patiala Shalwar',
        hasTrouser: true,
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveDesignExtra: 0, bottomExtra: 300, total: 300 });

    expect(
      calculateWomenSuitAddonFee({
        cuffStyle: 'Bell Sleeve',
        sleeveStyle: 'Full sleeve',
        trouserStyle: 'Patiala Shalwar',
        hasTrouser: true,
        stitchMode: 'same_as_image',
      }).total
    ).toBe(0);
  });

  it('resolves fabric fee consistently for stock and external brand links without mislabeling legacy orders', () => {
    // External brand link order created with fabricPrice included in totalAmount
    expect(
      getOrderFabricFee({
        metadata: { fabricPrice: 6500 },
        productSnapshot: { isInHouseStock: false, priceOriginal: 6500 },
        stitchingFee: 4000,
        addonFee: 300,
        deliveryFee: 150,
        totalAmount: 10950,
      })
    ).toBe(6500);

    // Stock order without metadata.fabricPrice but with totalAmount matching fabric + fees
    expect(
      getOrderFabricFee({
        metadata: {},
        productSnapshot: { isInHouseStock: true, priceOriginal: 5000 },
        stitchingFee: 2500,
        addonFee: 0,
        deliveryFee: 150,
        totalAmount: 7650,
      })
    ).toBe(5000);

    // Legacy pre-fix external order where fabric price was NOT included in totalAmount
    expect(
      getOrderFabricFee({
        metadata: {},
        productSnapshot: { isInHouseStock: false, priceOriginal: 6500 },
        stitchingFee: 4000,
        addonFee: 0,
        deliveryFee: 150,
        totalAmount: 4150,
      })
    ).toBe(0);

    // Product snapshot entries show Suit Retail Price for external brand links
    const extProductEntries = toMap(
      formatProductSnapshotEntries({
        name: 'Boski Waistcoat Suit',
        brand: 'J.',
        priceOriginal: 6500,
        isInHouseStock: false,
      })
    );
    expect(extProductEntries['Suit Retail Price']).toBe('Rs 6,500');
    expect(extProductEntries['Source']).toBe('External Brand Link');
  });

  it('calculates Frock and Pent Coat add-on fees accurately', () => {
    expect(
      calculateFrockAddonFee({
        neckStyle: 'Keyhole',
        sleeveStyle: 'Puff',
        frockStyle: 'Tiered',
        damanStyle: 'Scalloped',
        stitchMode: 'custom',
      }).total
    ).toBe(300 + 500 + 1500 + 500);

    expect(
      calculateFrockAddonFee({
        neckStyle: 'Round',
        sleeveStyle: 'Full',
        frockStyle: 'Flared',
        damanStyle: 'Curved',
        stitchMode: 'custom',
      })
    ).toEqual({
      neckExtra: 0,
      sleeveExtra: 0,
      frockStyleExtra: 1000,
      damanExtra: 0,
      total: 1000,
    });

    expect(
      calculateFrockAddonFee({
        neckStyle: 'Round',
        sleeveStyle: 'Full',
        frockStyle: 'A-Line',
        damanStyle: 'Round',
        stitchMode: 'custom',
      }).damanExtra
    ).toBe(300);

    expect(
      calculateFrockAddonFee({
        neckStyle: 'Round',
        sleeveStyle: 'Full',
        frockStyle: 'A-Line',
        damanStyle: 'High-Low',
        stitchMode: 'custom',
      }).damanExtra
    ).toBe(500);

    expect(
      calculateMenSuitAddonFee({
        trouserStyle: 'Kandahari Shalwar',
        hasTrouser: true,
        stitchMode: 'custom',
      }).total
    ).toBe(250);

    expect(
      calculateMenSuitAddonFee({
        trouserStyle: 'Dhoti Shalwar',
        hasTrouser: true,
        stitchMode: 'custom',
      }).total
    ).toBe(250);

    expect(
      calculateMenSuitAddonFee({
        trouserStyle: 'Classic Shalwar',
        hasTrouser: true,
        stitchMode: 'custom',
      }).total
    ).toBe(0);

    expect(
      calculatePantCoatAddonFee({
        coatStyle: 'Double-Breasted 6 Button',
        coatLapel: 'Peak Lapel',
        coatPocket: 'Patch Pocket',
        stitchMode: 'custom',
      }).total
    ).toBe(300 + 400 + 300);
  });

  it('returns Alteration tiers (1,200 / 1,499 / 1,799) and formats Alteration order snapshots cleanly', () => {
    const tiers = getStitchingTiers(
      'female',
      'full_suit',
      null,
      undefined,
      undefined,
      'alteration'
    );
    expect(tiers).toHaveLength(3);
    expect(tiers[0]).toMatchObject({
      key: 'basic',
      name: 'Basic Alteration',
      days: '6-7 Days',
      price: 1200,
    });
    expect(tiers[1]).toMatchObject({
      key: 'standard',
      name: 'Standard Alteration',
      days: '5-6 Days',
      price: 1499,
    });
    expect(tiers[2]).toMatchObject({
      key: 'luxury',
      name: 'Luxury Alteration',
      days: '3-4 Days',
      price: 1799,
    });
    expect(
      calculateStitchingFee(
        'male',
        'pant_coat',
        'luxury',
        null,
        '3_piece',
        undefined,
        'alteration'
      )
    ).toBe(1799);

    const altEntries = formatStyleSnapshotEntries(
      {
        serviceType: 'alteration',
        gender: 'female',
        garmentSubtype: 'full_suit',
        collarStyle: 'Round Neck', // ignored for alteration
        specialInstructions: 'Shorten sleeves by 1 inch',
      },
      { includeSpecialInstructions: true }
    );
    expect(altEntries).toEqual([
      { label: 'Service', value: 'Alter Existing Outfit (Ready-Made)' },
      {
        label: 'Alteration Instructions',
        value: 'Shorten sleeves by 1 inch',
      },
    ]);
  });
});

describe('formatStyleSnapshotEntries across all garment categories', () => {
  it("renders Women's Shalwar Kameez sleeve length AND sleeve design (Bell Sleeve)", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'female',
      garmentSubtype: 'full_suit',
      collarStyle: 'Open Neck Collar',
      sleeveStyle: 'Three Quarter',
      cuffStyle: 'Bell Sleeve',
      trouserStyle: 'Straight Shalwar',
      fitType: 'Regular Fit',
    });

    const map = toMap(entries);
    expect(map['Neck / Gala']).toBe('Open Neck Collar');
    expect(map['Sleeves']).toBe('Three Quarter');
    expect(map['Sleeve Design']).toBe('Bell Sleeve');
    expect(map['Bottom / Trouser']).toBe('Straight Shalwar');
    expect(map['Fit']).toBe('Regular Fit');
    expect(map['Daman / Hem']).toBeUndefined();
  });

  it("renders Women's Only Shirt with Front Opening and Puff Sleeve without bottom or daman leakage", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'female',
      garmentSubtype: 'kameez_only',
      collarStyle: 'V-Neck',
      frontOpening: 'Full Front Button',
      sleeveStyle: 'Half sleeve',
      cuffStyle: 'Puff Sleeve',
      fitType: 'Tailored Fit',
    });

    const map = toMap(entries);
    expect(map['Neck / Gala']).toBe('V-Neck');
    expect(map['Front Opening']).toBe('Full Front Button');
    expect(map['Sleeves']).toBe('Half sleeve');
    expect(map['Sleeve Design']).toBe('Puff Sleeve');
    expect(map['Bottom / Trouser']).toBeUndefined();
    expect(map['Daman / Hem']).toBeUndefined();
  });

  it("calculates Women's Only Shirt Front Opening and Sleeve Type add-on prices accurately", () => {
    expect(
      calculateWomenOnlyShirtAddonFee({
        sleeveType: 'Regular Sleeve',
        sleeveStyle: 'Full sleeve',
        frontOpening: undefined,
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveTypeExtra: 0, frontOpeningExtra: 0, total: 0 });

    expect(
      calculateWomenOnlyShirtAddonFee({
        sleeveType: 'Puff Sleeve',
        sleeveStyle: 'Half sleeve',
        frontOpening: 'Full Front Button',
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveTypeExtra: 500, frontOpeningExtra: 500, total: 1000 });

    expect(
      calculateWomenOnlyShirtAddonFee({
        sleeveType: 'Regular Sleeve',
        sleeveStyle: 'Three Quarter',
        frontOpening: 'Half Front Button',
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveTypeExtra: 0, frontOpeningExtra: 300, total: 300 });

    expect(
      calculateWomenOnlyShirtAddonFee({
        sleeveType: 'Puff Sleeve',
        sleeveStyle: 'Sleeveless', // sleeveless skips sleeve add-on
        frontOpening: 'Decorative Button',
        stitchMode: 'custom',
      })
    ).toEqual({ sleeveTypeExtra: 0, frontOpeningExtra: 300, total: 300 });

    expect(
      calculateWomenOnlyShirtAddonFee({
        sleeveType: 'Puff Sleeve',
        sleeveStyle: 'Full sleeve',
        frontOpening: 'Concealed Button',
        stitchMode: 'same_as_image',
      }).total
    ).toBe(0);
  });

  it("renders Women's Frock with selected neckStyle even if legacy collarStyle is present", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'female',
      garmentSubtype: 'frock_maxi',
      neckStyle: 'Keyhole',
      collarStyle: 'Band Collar', // legacy stale field should not win for frock_maxi
      sleeveStyle: 'Puff',
      frockStyle: 'Anarkali',
      damanStyle: 'Scalloped',
      fitType: 'Loose Fit',
    });

    const map = toMap(entries);
    expect(map['Neck / Gala']).toBe('Keyhole');
    expect(map['Sleeves']).toBe('Puff');
    expect(map['Sleeve Design']).toBeUndefined();
    expect(map['Frock Style']).toBe('Anarkali');
    expect(map['Daman / Hem']).toBe('Scalloped');
    expect(map['Fit']).toBe('Loose Fit');
  });

  it("renders Men's Shalwar Kameez with Cuff Design and Pockets", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'male',
      garmentSubtype: 'shalwar_kameez',
      collarStyle: 'Sherwani Ban Collar',
      sleeveStyle: 'Full Sleeve',
      cuffStyle: 'Stud Cuff',
      trouserStyle: 'Classic Shalwar',
      pocketStyle:
        'Single Chest Pocket · Both Side Pockets (2) · Zippered Side Pocket',
      fitType: 'Regular Fit',
    });

    const map = toMap(entries);
    expect(map['Collar / Neck']).toBe('Sherwani Ban Collar');
    expect(map['Sleeves']).toBe('Full Sleeve');
    expect(map['Cuff Design']).toBe('Stud Cuff');
    expect(map['Bottom / Trouser']).toBe('Classic Shalwar');
    expect(map['Pockets']).toBe(
      'Single Chest Pocket · Both Side Pockets (2) · Zippered Side Pocket'
    );
    expect(map['Fit']).toBe('Regular Fit');
  });

  it("renders Men's Waistcoat without duplicate cuff design", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'male',
      garmentSubtype: 'waistcoat',
      collarStyle: 'Mandarin Collar',
      sleeveStyle: 'Plain Sleeve',
      pocketStyle: 'Welt Chest + Two Lower Pockets',
      fitType: 'Slim Fit',
    });

    const map = toMap(entries);
    expect(map['Collar / Neck']).toBe('Mandarin Collar');
    expect(map['Sleeves']).toBe('Plain Sleeve');
    expect(map['Cuff Design']).toBeUndefined();
    expect(map['Pockets']).toBe('Welt Chest + Two Lower Pockets');
    expect(map['Fit']).toBe('Slim Fit');
  });

  it("renders all 10 Men's Pent Coat options without duplicates", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'male',
      garmentSubtype: 'pant_coat',
      pantCoatPieces: '3_piece',
      pantCoatStyle: 'Double-Breasted 6 Button',
      pantCoatLapel: 'Peak Lapel',
      pantCoatCuff: 'Button Cuff',
      pantCoatVent: 'Double Vent',
      pantCoatPocket: 'Patch Pocket',
      pantCoatTrouserFit: 'Slim Fit',
      pantCoatTrouserWaist: 'Side Adjusters',
      pantCoatTrouserPocket: 'Side Slant Pockets',
      pantCoatTrouserBottom: 'Cuffed Hem',
      fitType: 'Tailored Fit',
    });

    const map = toMap(entries);
    expect(map['Suit Type']).toBe('3-Piece (Coat + Waistcoat + Pant)');
    expect(map['Coat / Blazer Style']).toBe('Double-Breasted 6 Button');
    expect(map['Lapel Style']).toBe('Peak Lapel');
    expect(map['Sleeve Cuff']).toBe('Button Cuff');
    expect(map['Coat Vent']).toBe('Double Vent');
    expect(map['Coat Pockets']).toBe('Patch Pocket');
    expect(map['Trouser Fit']).toBe('Slim Fit');
    expect(map['Trouser Waistband']).toBe('Side Adjusters');
    expect(map['Trouser Pockets']).toBe('Side Slant Pockets');
    expect(map['Trouser Hem']).toBe('Cuffed Hem');
    expect(map['Fit']).toBe('Tailored Fit');
    // Ensure generic duplicate labels aren't emitted
    expect(map['Pockets']).toBeUndefined();
    expect(map['Bottom / Trouser']).toBeUndefined();
    expect(map['Daman / Hem']).toBeUndefined();
  });

  it('resolves exact customization option images for Order PDF across all garment categories', () => {
    expect(
      resolveStyleOptionImage('Sherwani Style', 'Double Breast Coat', {
        gender: 'male',
        garmentSubtype: 'waistcoat',
        waistcoatStyle: 'sherwani',
      })
    ).toBe('/images/tailor/m_sherwani_double_breast.jpg');

    expect(
      resolveStyleOptionImage('Collar / Neck', 'Sherwani Collar', {
        gender: 'male',
        garmentSubtype: 'waistcoat',
      })
    ).toBe('/images/tailor/m_waistcoat_collar_sherwani_v3.jpg');

    expect(
      resolveStyleOptionImage('Collar / Neck', 'Sherwani Collar', {
        gender: 'male',
        garmentSubtype: 'full_suit',
      })
    ).toBe('/images/tailor/m_collar_sherwani_v2.png');

    expect(
      resolveStyleOptionImage('Neck / Gala', 'Boat', {
        gender: 'female',
        garmentSubtype: 'frock_maxi',
      })
    ).toBe('/images/tailor/frock_neck_boat_v2.png');

    expect(
      resolveStyleOptionImage('Sleeve Design', 'Bell Sleeve', {
        gender: 'female',
        garmentSubtype: 'full_suit',
      })
    ).toBe('/images/tailor/w_cuff_bell_v2.png');

    expect(
      resolveStyleOptionImage('Front Opening', 'Full Front Button', {
        gender: 'female',
        garmentSubtype: 'kameez_only',
      })
    ).toBe('/images/tailor/w_shirt_front_full_button.jpg');

    expect(
      resolveStyleOptionImage('Lapel Style', 'Peak Lapel', {
        gender: 'male',
        garmentSubtype: 'pant_coat',
      })
    ).toBe('/images/tailor/m_suit_lapel_peak_v2.png');

    expect(
      resolveStyleOptionImage('Daman / Hem', 'Curved', {
        gender: 'female',
        garmentSubtype: 'full_suit',
      })
    ).toBe('/images/tailor/w_daman_curved.jpg');

    expect(
      resolveStyleOptionImage('Daman / Hem', 'Round', {
        gender: 'male',
        garmentSubtype: 'full_suit',
      })
    ).toBe('/images/tailor/m_daman_round.jpg');

    expect(
      resolveStyleOptionImage('Fit', 'Tailored Fit', {
        gender: 'male',
        garmentSubtype: 'full_suit',
      })
    ).toBeNull();
  });
});
