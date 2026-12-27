import {
  FROCK_DAMANS,
  FROCK_NECKLINES,
  FROCK_SLEEVES,
  FROCK_STYLES,
  MEN_COLLARS,
  MEN_CUFFS,
  MEN_DAMANS,
  MEN_SHALWARS,
  MEN_TROUSERS,
  PANT_COAT_CUFFS,
  PANT_COAT_LAPELS,
  PANT_COAT_POCKETS,
  PANT_COAT_STYLES,
  PANT_COAT_TROUSER_DESIGNS,
  PANT_COAT_VENTS,
  SHERWANI_STYLES,
  WAISTCOAT_COLLARS,
  WAISTCOAT_SLEEVES,
  WOMEN_COLLARS,
  WOMEN_CUFFS,
  WOMEN_DAMANS,
  WOMEN_SHALWARS,
  WOMEN_SHIRT_FRONT_OPENINGS,
  WOMEN_SHIRT_SLEEVE_TYPES,
  WOMEN_SLEEVES,
  WOMEN_TROUSERS,
  type DesignOption,
} from '@/lib/constants/customizations';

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

export function formatStitchingTierDisplay(
  tier?: unknown,
  serviceType?: unknown
): string | null {
  const t = cleanStr(tier)?.toLowerCase();
  if (!t) return null;
  if (cleanStr(serviceType)?.toLowerCase() === 'alteration') {
    if (t === 'basic') return 'Basic Alteration';
    if (t === 'standard') return 'Standard Alteration';
    if (t === 'luxury') return 'Luxury Alteration';
    return `${titleCase(t)} Alteration`;
  }
  if (t === 'basic') return 'Basic Stitching';
  if (t === 'standard') return 'Standard Stitching';
  if (t === 'luxury') return 'Luxury Designer';
  return `${titleCase(t)} Stitching`;
}

export interface DisplayEntry {
  label: string;
  value: string;
}

function findOptionImage(
  lists: DesignOption[][],
  value: string
): string | null {
  const needle = value.trim().toLowerCase();
  if (!needle) return null;
  for (const list of lists) {
    const match = list.find((o) => o.name.trim().toLowerCase() === needle);
    if (match?.image) return match.image;
  }
  return null;
}

/**
 * Resolves the visual preview image path (`/images/tailor/...`) for a selected
 * customization entry produced by `formatStyleSnapshotEntries`, taking gender
 * and garment subtype into account so shared names (e.g. "Round", "Straight")
 * always resolve to the exact right garment photo.
 */
export function resolveStyleOptionImage(
  label: string,
  value: string,
  context: {
    gender?: unknown;
    garmentSubtype?: unknown;
    waistcoatStyle?: unknown;
  } = {}
): string | null {
  const gender = cleanStr(context.gender)?.toLowerCase();
  const subtype = cleanStr(context.garmentSubtype)?.toLowerCase();

  switch (label) {
    case 'Sherwani Style':
      return findOptionImage([SHERWANI_STYLES], value);
    case 'Coat / Blazer Style':
      return findOptionImage([PANT_COAT_STYLES], value);
    case 'Lapel Style':
      return findOptionImage([PANT_COAT_LAPELS], value);
    case 'Sleeve Cuff':
      return findOptionImage([PANT_COAT_CUFFS], value);
    case 'Coat Vent':
      return findOptionImage([PANT_COAT_VENTS], value);
    case 'Coat Pockets':
      return findOptionImage([PANT_COAT_POCKETS], value);
    case 'Trouser Fit':
    case 'Trouser Waistband':
    case 'Trouser Pockets':
    case 'Trouser Hem':
      return findOptionImage([PANT_COAT_TROUSER_DESIGNS], value);
    case 'Neck / Gala':
      return findOptionImage(
        subtype === 'frock_maxi'
          ? [FROCK_NECKLINES, WOMEN_COLLARS]
          : [WOMEN_COLLARS, FROCK_NECKLINES],
        value
      );
    case 'Collar / Neck':
      return findOptionImage(
        subtype === 'waistcoat'
          ? [WAISTCOAT_COLLARS, MEN_COLLARS]
          : [MEN_COLLARS, WAISTCOAT_COLLARS],
        value
      );
    case 'Front Opening':
      return findOptionImage([WOMEN_SHIRT_FRONT_OPENINGS], value);
    case 'Sleeves':
      if (subtype === 'frock_maxi') {
        return findOptionImage([FROCK_SLEEVES], value);
      }
      if (subtype === 'waistcoat') {
        return findOptionImage([WAISTCOAT_SLEEVES], value);
      }
      if (gender === 'female') {
        return findOptionImage([WOMEN_SLEEVES, FROCK_SLEEVES], value);
      }
      return findOptionImage([MEN_CUFFS, WAISTCOAT_SLEEVES], value);
    case 'Sleeve Design':
      return findOptionImage(
        subtype === 'kameez_only'
          ? [WOMEN_SHIRT_SLEEVE_TYPES, WOMEN_CUFFS]
          : [WOMEN_CUFFS, WOMEN_SHIRT_SLEEVE_TYPES],
        value
      );
    case 'Cuff Design':
      return findOptionImage([MEN_CUFFS, WAISTCOAT_SLEEVES], value);
    case 'Frock Style':
      return findOptionImage([FROCK_STYLES], value);
    case 'Daman / Hem':
      if (subtype === 'frock_maxi') {
        return findOptionImage([FROCK_DAMANS], value);
      }
      if (gender === 'male') {
        return findOptionImage([MEN_DAMANS], value);
      }
      return findOptionImage([WOMEN_DAMANS, FROCK_DAMANS], value);
    case 'Bottom / Trouser':
      return findOptionImage(
        gender === 'male'
          ? [MEN_TROUSERS, MEN_SHALWARS]
          : [WOMEN_TROUSERS, WOMEN_SHALWARS],
        value
      );
    default:
      return null;
  }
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
  const serviceType = cleanStr(style.serviceType)?.toLowerCase();

  const pockets =
    cleanStr(style.pocketStyle) || cleanStr(style.pocketPreference);
  const specialInstr = cleanStr(style.specialInstructions);

  if (serviceType === 'alteration') {
    entries.push({
      label: 'Service',
      value: 'Alter Existing Outfit (Ready-Made)',
    });
    if (options.includeSpecialInstructions && specialInstr) {
      entries.push({ label: 'Alteration Instructions', value: specialInstr });
    }
    return entries;
  }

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
  if (
    pantCoatPieces === 'only_coat' ||
    pantCoatPieces === '2_piece' ||
    pantCoatPieces === '3_piece'
  ) {
    entries.push({
      label: 'Suit Type',
      value:
        pantCoatPieces === 'only_coat'
          ? 'Only Coat (Coat Only)'
          : pantCoatPieces === '3_piece'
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
  product: Record<string, unknown> | null | undefined,
  options: { hidePrice?: boolean } = {}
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
  if (!options.hidePrice && priceOriginal > 0) {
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

export interface OrderSuitItem {
  index: number;
  title: string;
  brand: string | null;
  garmentType: string;
  garmentSubtype: string;
  gender: string;
  serviceType?: 'stitching' | 'alteration';
  stitchingTier: string;
  productId: string | null;
  isInHouseStock: boolean;
  productSnapshot: Record<string, unknown>;
  styleSnapshot: Record<string, unknown>;
  measurementSnapshot: Record<string, unknown>;
  fabricFee: number;
  stitchingFee: number;
  addonFee: number;
  subtotal: number;
  internalNotes: string | null;
  assignedUnitId?: string | null;
  assignedUnitName?: string | null;
  assignedTailorId?: string | null;
  assignedTailorName?: string | null;
}

/**
 * Returns the array of suits stored in `order.metadata.items` when an order
 * contains multiple suits (`length > 1`), or `null` for single-suit orders.
 */
export function getOrderSuits(order: {
  metadata?: unknown;
}): OrderSuitItem[] | null {
  const meta =
    order?.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : null;
  if (!meta || !Array.isArray(meta.items) || meta.items.length <= 1) {
    return null;
  }
  return meta.items as OrderSuitItem[];
}

export function getOrderAssignedUnitIds(order: {
  assignedUnitId?: string | null;
  metadata?: unknown;
}): string[] {
  const ids = new Set<string>();
  const suits = getOrderSuits(order);
  if (suits) {
    for (const s of suits) {
      if (typeof s.assignedUnitId === 'string' && s.assignedUnitId) {
        ids.add(s.assignedUnitId);
      }
    }
  }
  const meta =
    order?.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : null;
  if (meta && Array.isArray(meta.assignedUnitIds)) {
    for (const id of meta.assignedUnitIds) {
      if (typeof id === 'string' && id) ids.add(id);
    }
  }
  if (
    ids.size === 0 &&
    typeof order?.assignedUnitId === 'string' &&
    order.assignedUnitId
  ) {
    ids.add(order.assignedUnitId);
  }
  return Array.from(ids);
}

export function isOrderSplitAcrossUnits(order: {
  assignedUnitId?: string | null;
  metadata?: unknown;
}): boolean {
  const meta =
    order?.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : null;
  if (meta?._dispatchManagedBySuperAdmin === true) {
    return true;
  }
  return getOrderAssignedUnitIds(order).length > 1;
}

export function getOrderSuitCount(order: { metadata?: unknown }): number {
  const suits = getOrderSuits(order);
  if (suits) return suits.length;
  const meta =
    order?.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : null;
  const count = Number(meta?.suitCount || 1);
  return Number.isFinite(count) && count > 1 ? count : 1;
}
