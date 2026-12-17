const GARMENT_LABEL_MAP: Record<string, string> = {
  full_suit: 'Shalwar Kameez / Trousers',
  shalwar_kameez: 'Shalwar Kameez / Trousers',
  kameez_only: 'Only Shirt',
  kurta: 'Kurta / Shirt',
  frock_maxi: 'Frock / Maxi',
  waistcoat: 'Waistcoat / Sherwani',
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
  const garmentSubtype = cleanStr(style.garmentSubtype)?.toLowerCase();
  const isPantCoat = garmentSubtype === 'pant_coat';
  const isFrock = garmentSubtype === 'frock_maxi';
  const stitchMode = cleanStr(style.stitchMode)?.toLowerCase();

  const pockets =
    cleanStr(style.pocketStyle) || cleanStr(style.pocketPreference);
  const specialInstr = cleanStr(style.specialInstructions);

  const waistcoatStyle = cleanStr(style.waistcoatStyle);

  if (stitchMode === 'same_as_image') {
    entries.push({
      label: 'Stitching Mode',
      value: 'Same as Product Image',
    });
    if (waistcoatStyle === 'waistcoat' || waistcoatStyle === 'sherwani') {
      entries.push({
        label: 'Garment Style',
        value: waistcoatStyle === 'sherwani' ? 'Sherwani' : 'Waistcoat',
      });
    }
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

  if (waistcoatStyle === 'waistcoat' || waistcoatStyle === 'sherwani') {
    entries.push({
      label: 'Garment Style',
      value: waistcoatStyle === 'sherwani' ? 'Sherwani' : 'Waistcoat',
    });
  }

  const sherwaniStyle = cleanStr(style.sherwaniStyle);
  if (sherwaniStyle) {
    entries.push({ label: 'Sherwani Style', value: sherwaniStyle });
  }

  const pantCoatStyle = cleanStr(style.pantCoatStyle);
  if (pantCoatStyle) {
    entries.push({ label: 'Coat / Blazer Style', value: pantCoatStyle });
  }

  if (isPantCoat) {
    const lapel =
      cleanStr(style.pantCoatLapel) ||
      cleanStr(style.collarStyle) ||
      cleanStr(style.neckStyle);
    if (lapel) {
      entries.push({ label: 'Lapel Style', value: lapel });
    }

    const coatCuff =
      cleanStr(style.pantCoatCuff) ||
      cleanStr(style.cuffStyle) ||
      cleanStr(style.sleeveStyle);
    if (coatCuff) {
      entries.push({ label: 'Sleeve Cuff', value: coatCuff });
    }

    const coatVent = cleanStr(style.pantCoatVent);
    if (coatVent) {
      entries.push({ label: 'Coat Vent', value: coatVent });
    }

    const coatPocket = cleanStr(style.pantCoatPocket) || pockets;
    if (coatPocket) {
      entries.push({ label: 'Coat Pockets', value: coatPocket });
    }

    const trouserFit =
      cleanStr(style.pantCoatTrouserFit) || cleanStr(style.trouserStyle);
    if (trouserFit) {
      entries.push({ label: 'Trouser Fit', value: trouserFit });
    }

    const trouserWaist = cleanStr(style.pantCoatTrouserWaist);
    if (trouserWaist) {
      entries.push({ label: 'Trouser Waistband', value: trouserWaist });
    }

    const trouserPocket = cleanStr(style.pantCoatTrouserPocket);
    if (trouserPocket) {
      entries.push({ label: 'Trouser Pockets', value: trouserPocket });
    }

    const trouserBottom = cleanStr(style.pantCoatTrouserBottom);
    if (trouserBottom) {
      entries.push({ label: 'Trouser Hem', value: trouserBottom });
    }
  } else {
    const neckCollar = isFrock
      ? cleanStr(style.neckStyle) ||
        cleanStr(style.galaStyle) ||
        cleanStr(style.collarStyle)
      : cleanStr(style.collarStyle) ||
        cleanStr(style.neckStyle) ||
        cleanStr(style.galaStyle);
    if (neckCollar) {
      entries.push({
        label: gender === 'male' ? 'Collar / Neck' : 'Neck / Gala',
        value: neckCollar,
      });
    }

    const frontOpening = cleanStr(style.frontOpening);
    if (frontOpening) {
      entries.push({ label: 'Front Opening', value: frontOpening });
    }

    const sleeves = cleanStr(style.sleeveStyle);
    if (sleeves) {
      entries.push({ label: 'Sleeves', value: sleeves });
    }

    const cuffDesign = cleanStr(style.cuffStyle);
    if (
      cuffDesign &&
      cuffDesign.toLowerCase() !== (sleeves || '').toLowerCase()
    ) {
      entries.push({
        label: gender === 'female' ? 'Sleeve Design' : 'Cuff Design',
        value: cuffDesign,
      });
    }

    const frockStyle = cleanStr(style.frockStyle);
    if (frockStyle) {
      entries.push({ label: 'Frock Style', value: frockStyle });
    }

    const damanHem =
      cleanStr(style.damanStyle) || cleanStr(style.kameezHemStyle);
    if (damanHem) {
      entries.push({ label: 'Daman / Hem', value: damanHem });
    }

    const bottom = cleanStr(style.trouserStyle);
    if (bottom) {
      entries.push({ label: 'Bottom / Trouser', value: bottom });
    }

    if (pockets) {
      entries.push({ label: 'Pockets', value: pockets });
    }
  }

  const fit = cleanStr(style.fitType);
  if (fit) {
    entries.push({ label: 'Fit', value: fit });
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
  if (priceOriginal > 0) {
    entries.push({
      label: isInHouse ? 'Fabric Price' : 'Suit Retail Price',
      value: `Rs ${Math.round(priceOriginal).toLocaleString()}`,
    });
  }
  entries.push({
    label: 'Source',
    value: isInHouse ? 'In-House Stock' : 'External Brand Link',
  });

  return entries;
}

/**
 * Resolves the authoritative fabric/suit price charged on an order:
 * prefers metadata.fabricPrice when stored, otherwise uses productSnapshot.priceOriginal
 * only when totalAmount actually includes it (protecting legacy pre-fix orders).
 */
export function getOrderFabricFee(order: {
  metadata?: unknown;
  productSnapshot?: unknown;
  totalAmount?: unknown;
  stitchingFee?: unknown;
  addonFee?: unknown;
  deliveryFee?: unknown;
  discountAmount?: unknown;
}): number {
  const meta =
    order.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : {};
  const metaFabric = Number(meta.fabricPrice ?? 0);
  if (Number.isFinite(metaFabric) && metaFabric > 0) return metaFabric;

  const snap =
    order.productSnapshot && typeof order.productSnapshot === 'object'
      ? (order.productSnapshot as Record<string, unknown>)
      : {};
  const snapPrice = Number(snap.priceOriginal ?? 0);
  if (!Number.isFinite(snapPrice) || snapPrice <= 0) return 0;

  const total = Number(order.totalAmount ?? 0);
  const nonFabric =
    Number(order.stitchingFee ?? 0) +
    Number(order.addonFee ?? 0) +
    Number(order.deliveryFee ?? 0) -
    Number(order.discountAmount ?? 0);
  if (total >= nonFabric + snapPrice - 1) return snapPrice;
  return 0;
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
