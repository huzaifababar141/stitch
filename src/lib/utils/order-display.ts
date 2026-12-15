const GARMENT_LABEL_MAP: Record<string, string> = {
  full_suit: 'Shalwar Kameez / Trousers',
  shalwar_kameez: 'Shalwar Kameez / Trousers',
  kameez_only: 'Only Shirt',
  kurta: 'Kurta / Shirt',
  frock_maxi: 'Frock / Maxi',
  waistcoat: 'Waist Coat',
  pant_coat: 'Pent Coat',
  trouser_only: 'Trouser Only',
  shalwar: 'Shalwar',
  trouser: 'Trouser',
};

function cleanStr(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function titleCase(s: string): string {
  return s
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_.-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function formatGarmentDisplay(
  garmentSubtype?: unknown,
  garmentType?: unknown,
  gender?: unknown
): string {
  const key = cleanStr(garmentSubtype) || cleanStr(garmentType) || 'full_suit';
  const baseLabel = GARMENT_LABEL_MAP[key] || titleCase(key);
  const g = cleanStr(gender)?.toLowerCase();
  if (g === 'male') return `Men's ${baseLabel}`;
  if (g === 'female') return `Women's ${baseLabel}`;
  return baseLabel;
}

export function formatStitchingTierDisplay(tier?: unknown): string | null {
  const t = cleanStr(tier)?.toLowerCase();
  if (!t) return null;
  if (t === 'basic') return 'Basic Stitching';
  if (t === 'standard') return 'Standard Stitching';
  if (t === 'luxury') return 'Luxury Designer';
  return `${titleCase(t)} Stitching`;
}

export interface DisplayEntry {
  label: string;
  value: string;
}

export function formatStyleSnapshotEntries(
  style: Record<string, unknown> | null | undefined,
  options: { includeSpecialInstructions?: boolean } = {}
): DisplayEntry[] {
  if (!style || typeof style !== 'object') return [];

  const entries: DisplayEntry[] = [];
  const gender = cleanStr(style.gender)?.toLowerCase();
  const stitchMode = cleanStr(style.stitchMode)?.toLowerCase();

  const pockets =
    cleanStr(style.pocketStyle) || cleanStr(style.pocketPreference);
  const specialInstr = cleanStr(style.specialInstructions);

  if (stitchMode === 'same_as_image') {
    entries.push({
      label: 'Stitching Mode',
      value: 'Same as Product Image',
    });
    if (pockets && pockets !== 'Same as Product Image') {
      entries.push({ label: 'Pockets', value: pockets });
    }
    if (options.includeSpecialInstructions && specialInstr) {
      entries.push({ label: 'Special Instructions', value: specialInstr });
    }
    return entries;
  }

  const pantCoatPieces = cleanStr(style.pantCoatPieces);
  if (pantCoatPieces === '2_piece' || pantCoatPieces === '3_piece') {
    entries.push({
      label: 'Suit Type',
      value:
        pantCoatPieces === '3_piece'
          ? '3-Piece (Coat + Waistcoat + Pant)'
          : '2-Piece (Coat + Pant)',
    });
  }

  const pantCoatStyle = cleanStr(style.pantCoatStyle);
  if (pantCoatStyle) {
    entries.push({ label: 'Coat / Blazer Style', value: pantCoatStyle });
  }

  const neckCollar =
    cleanStr(style.collarStyle) ||
    cleanStr(style.neckStyle) ||
    cleanStr(style.galaStyle);
  if (neckCollar) {
    entries.push({
      label: gender === 'male' ? 'Collar / Neck' : 'Neck / Gala',
      value: neckCollar,
    });
  }

  const sleeves = cleanStr(style.sleeveStyle);
  if (sleeves) {
    entries.push({ label: 'Sleeves', value: sleeves });
  }

  const frockStyle = cleanStr(style.frockStyle);
  if (frockStyle) {
    entries.push({ label: 'Frock Style', value: frockStyle });
  }

  const damanHem = cleanStr(style.damanStyle) || cleanStr(style.kameezHemStyle);
  if (damanHem) {
    entries.push({ label: 'Daman / Hem', value: damanHem });
  }

  const bottom = cleanStr(style.trouserStyle);
  if (bottom) {
    entries.push({ label: 'Bottom / Trouser', value: bottom });
  }

  const fit = cleanStr(style.fitType);
  if (fit) {
    entries.push({ label: 'Fit', value: fit });
  }

  if (pockets) {
    entries.push({ label: 'Pockets', value: pockets });
  }

  const addOnMap: Array<[string, string]> = [
    ['liningRequired', 'Lining'],
    ['embroideryOnGala', 'Gala Embroidery'],
    ['embroideryOnSleeve', 'Sleeve Embroidery'],
  ];
  const activeAddOns = addOnMap
    .filter(([k]) => style[k] === true)
    .map(([, label]) => label);
  if (activeAddOns.length > 0) {
    entries.push({ label: 'Extras', value: activeAddOns.join(', ') });
  }

  if (options.includeSpecialInstructions && specialInstr) {
    entries.push({ label: 'Special Instructions', value: specialInstr });
  }

  return entries;
}

export function formatProductSnapshotEntries(
  product: Record<string, unknown> | null | undefined
): DisplayEntry[] {
  if (!product || typeof product !== 'object') return [];

  const entries: DisplayEntry[] = [];
  const name = cleanStr(product.name);
  const brand = cleanStr(product.brand);
  const fabricType = cleanStr(product.fabricType);
  const priceOriginal = Number(product.priceOriginal || 0);
  const isInHouse = Boolean(product.isInHouseStock);

  if (name) entries.push({ label: 'Article', value: name });
  if (brand) entries.push({ label: 'Brand', value: brand });
  if (fabricType) {
    entries.push({ label: 'Fabric', value: titleCase(fabricType) });
  }
  if (isInHouse && priceOriginal > 0) {
    entries.push({
      label: 'Fabric Price',
      value: `Rs ${Math.round(priceOriginal).toLocaleString()}`,
    });
  }
  entries.push({
    label: 'Source',
    value: isInHouse ? 'In-House Stock' : 'External Brand Link',
  });

  return entries;
}

export function formatAddressSnapshotEntries(
  address: Record<string, unknown> | null | undefined
): DisplayEntry[] {
  if (!address || typeof address !== 'object') return [];

  const entries: DisplayEntry[] = [];
  const recipient = cleanStr(address.fullName);
  const phone = cleanStr(address.phone);
  const line = [
    cleanStr(address.addressLine1),
    cleanStr(address.addressLine2),
    cleanStr(address.city),
    cleanStr(address.province),
  ]
    .filter(Boolean)
    .join(', ');
  const landmark = cleanStr(address.landmark);

  if (recipient) entries.push({ label: 'Recipient', value: recipient });
  if (phone) entries.push({ label: 'Phone', value: phone });
  if (line) entries.push({ label: 'Address', value: line });
  if (landmark) entries.push({ label: 'Landmark', value: landmark });

  return entries;
}
