import { formatStyleSnapshotEntries } from '@/lib/utils/order-display';

function toMap(entries: Array<{ label: string; value: string }>) {
  return Object.fromEntries(entries.map((e) => [e.label, e.value]));
}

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

  it("renders Women's Only Shirt without bottom or daman leakage", () => {
    const entries = formatStyleSnapshotEntries({
      stitchMode: 'custom',
      gender: 'female',
      garmentSubtype: 'kameez_only',
      collarStyle: 'V-Neck',
      sleeveStyle: 'Half sleeve',
      cuffStyle: 'Flared Sleeve',
      fitType: 'Tailored Fit',
    });

    const map = toMap(entries);
    expect(map['Neck / Gala']).toBe('V-Neck');
    expect(map['Sleeves']).toBe('Half sleeve');
    expect(map['Sleeve Design']).toBe('Flared Sleeve');
    expect(map['Bottom / Trouser']).toBeUndefined();
    expect(map['Daman / Hem']).toBeUndefined();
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
});
