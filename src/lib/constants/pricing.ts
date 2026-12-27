/**
 * Canonical Pakistani Stitching Pricing Matrix
 * Defines official PKR pricing per gender, garment type, and craftsmanship tier.
 */

export type StitchingTierKey = 'basic' | 'standard' | 'luxury';

export type ServiceType = 'stitching' | 'alteration';

export type PantCoatPieceOption = 'only_coat' | '2_piece' | '3_piece';

export type WaistcoatStyleOption = 'waistcoat' | 'sherwani';

export const ALTERATION_TIERS: Record<
  StitchingTierKey,
  { name: string; days: string; price: number; highlights: string[] }
> = {
  basic: {
    name: 'Basic Alteration',
    days: '6-7 Days',
    price: 1200,
    highlights: [
      'Essential fitting & length adjustments',
      'Neat seam finishing & pressing',
    ],
  },
  standard: {
    name: 'Standard Alteration',
    days: '5-6 Days',
    price: 1499,
    highlights: [
      'Full tailored fit (chest, waist, sleeves & length)',
      'Clean re-stitching & refined finishing',
    ],
  },
  luxury: {
    name: 'Luxury Alteration',
    days: '3-4 Days',
    price: 1799,
    highlights: [
      'Priority 3–4 day turnaround',
      'Precision bespoke refitting & delicate finish',
    ],
  },
};

export const PANT_COAT_PIECE_TIERS: Record<
  PantCoatPieceOption,
  Record<StitchingTierKey, number>
> = {
  only_coat: { basic: 6500, standard: 7000, luxury: 8000 },
  '2_piece': { basic: 12999, standard: 13999, luxury: 15999 },
  '3_piece': { basic: 14999, standard: 16999, luxury: 17999 },
};

const PANT_COAT_2_PIECE_DAYS: Record<StitchingTierKey, string> = {
  basic: '9-10 Days',
  standard: '7-8 Days',
  luxury: '4-6 Days',
};

export function normalizePantCoatPieces(
  value?: string | null
): PantCoatPieceOption {
  if (value === 'only_coat') return 'only_coat';
  if (value === '3_piece') return '3_piece';
  return '2_piece';
}

export const WAISTCOAT_STYLE_TIERS: Record<
  WaistcoatStyleOption,
  Record<StitchingTierKey, number>
> = {
  waistcoat: { basic: 3500, standard: 4000, luxury: 4500 },
  sherwani: { basic: 6999, standard: 7499, luxury: 7999 },
};

export const SHERWANI_TIER_CONFIG: Record<
  StitchingTierKey,
  { name: string; days: string; highlights: string[] }
> = {
  basic: {
    name: 'Basic Stitching',
    days: '9-10 Days',
    highlights: [
      'Clean, comfortable fit with simple buttons',
      'Standard lining & neat finishing',
    ],
  },
  standard: {
    name: 'Standard Stitching',
    days: '7-8 Days',
    highlights: [
      'Fancy buttons & improved lining',
      'Refined collar, cuff detailing & superior finish',
    ],
  },
  luxury: {
    name: 'Premium Stitching',
    days: '5 Days',
    highlights: [
      'Designer buttons & premium lining',
      'Precision fit, fine detailing & hand-finished touches',
    ],
  },
};

export type CustomStitchingPrices =
  Partial<Record<StitchingTierKey, number>> | null | undefined;

export interface StitchingTierInfo {
  key: StitchingTierKey;
  name: string;
  price: number;
  days: string;
  desc: string;
  highlights: string[];
}

export interface GarmentPricingOption {
  key: string;
  label: string;
  sublabel?: string;
  image?: string; // path to illustration SVG in /public/images/garments/
  prismaGarmentType:
    | 'full_suit'
    | 'kameez_only'
    | 'trouser_only'
    | 'other'
    | 'kurta'
    | 'shalwar'
    | 'trouser';
  tiers: Record<StitchingTierKey, number>;
}

// ── Female Pricing Structure ────────────────────────────────────────────────
// Stitching Type            Basic        Standard     Luxury
// Shalwar Kameez / Trousers Rs. 2,099    Rs. 2,500    Rs. 3,000
// Only Shirt                Rs. 1,800    Rs. 2,000    Rs. 2,400
// Frock / Maxi              Rs. 3,500    Rs. 3,800    Rs. 4,000
export const FEMALE_GARMENTS: GarmentPricingOption[] = [
  {
    key: 'full_suit',
    label: 'Shalwar Kameez / Trousers',
    sublabel: 'Traditional and comfortable for everyday wear.',
    image: '/images/tailor/garment_w_shalwarkameez_v2.png',
    prismaGarmentType: 'full_suit',
    tiers: {
      basic: 2099,
      standard: 2500,
      luxury: 3000,
    },
  },
  {
    key: 'kameez_only',
    label: 'Only Shirt',
    sublabel: 'Simple, elegant and versatile for any occasion.',
    image: '/images/tailor/garment_w_onlyshirt_v2.png',
    prismaGarmentType: 'kameez_only',
    tiers: {
      basic: 1800,
      standard: 2000,
      luxury: 2400,
    },
  },
  {
    key: 'frock_maxi',
    label: 'Frock / Maxi',
    sublabel: 'Stylish and graceful for special moments.',
    image: '/images/tailor/garment_w_frockmaxi_v2.png',
    prismaGarmentType: 'other',
    tiers: {
      basic: 3500,
      standard: 3800,
      luxury: 4000,
    },
  },
];

// ── MENS Pricing Structure ──────────────────────────────────────────────────
// Stitching Type            Basic        Standard     Luxury
// Shalwar Kameez / Trousers Rs. 2,200    Rs. 2,500    Rs. 3,000
// Waist Coat                Rs. 3,500    Rs. 4,000    Rs. 4,500
// Pent Coat (2-Piece)       Rs. 12,999   Rs. 13,999   Rs. 15,999
// Pent Coat (3-Piece)       Rs. 14,999   Rs. 16,999   Rs. 17,999
export const MENS_GARMENTS: GarmentPricingOption[] = [
  {
    key: 'full_suit',
    label: 'Shalwar Kameez / Trousers',
    sublabel: 'Traditional and comfortable for everyday wear.',
    image: '/images/tailor/garment_m_shalwarkameez_v2.png',
    prismaGarmentType: 'full_suit',
    tiers: {
      basic: 2200,
      standard: 2500,
      luxury: 3000,
    },
  },
  {
    key: 'waistcoat',
    label: 'Waistcoat / Sherwani',
    sublabel: 'Formal waistcoat / sadri or tailored sherwani with lining.',
    image: '/images/tailor/garment_m_waistcoat_v2.png',
    prismaGarmentType: 'other',
    tiers: {
      basic: 3500,
      standard: 4000,
      luxury: 4500,
    },
  },
  {
    key: 'pant_coat',
    label: 'Pent Coat',
    sublabel:
      '2-Piece (Coat & Pant) or 3-Piece (with Waistcoat) tailored suit.',
    image: '/images/tailor/garment_m_pentcoat_v2.png',
    prismaGarmentType: 'other',
    tiers: {
      basic: 12999,
      standard: 13999,
      luxury: 15999,
    },
  },
];

export const TIER_METADATA: Record<
  StitchingTierKey,
  { name: string; days: string; desc: string }
> = {
  basic: {
    name: 'Basic Stitching',
    days: '7-10 Days',
    desc: 'Plain stitching with clean standard finishing.',
  },
  standard: {
    name: 'Standard Stitching',
    days: '6-8 Days',
    desc: 'Customized fit and style options with enhanced finishing.',
  },
  luxury: {
    name: 'Luxury Designer',
    days: '5 Days',
    desc: 'Priority 5-day craftsmanship with designer finishing.',
  },
};

const FEMALE_TIER_HIGHLIGHTS: Record<StitchingTierKey, string[]> = {
  basic: ['Plain stitching only', 'No lace or extras included'],
  standard: ['Custom neck, sleeves & fit', 'Lace / extras billed if added'],
  luxury: ['Priority 5-day delivery', 'Lace / extras billed if added'],
};

const MENS_TIER_HIGHLIGHTS: Record<
  string,
  Record<StitchingTierKey, string[]>
> = {
  full_suit: {
    basic: ['Simple standard design', 'Clean everyday finishing'],
    standard: ['Customized fitting', 'Collar, cuff & style options'],
    luxury: ['Exclusive designer details', 'Premium finish & precise fit'],
  },
  pant_coat: {
    basic: ['Classic coat style', 'Standard lapel & regular pockets'],
    standard: ['Customized tailored fit', 'Lapel, pocket & trouser options'],
    luxury: ['Bespoke-style tailoring', 'Refined build & detailed finish'],
  },
  waistcoat: {
    basic: ['Standard collar & buttons', 'Regular pockets & neat stitch'],
    standard: [
      'Custom collar, button & pockets',
      'Enhanced lining & finishing',
    ],
    luxury: ['Designer styling accents', 'Premium finishing details'],
  },
};

/**
 * Safely extracts per-stock custom stitching prices from product parseMetadata.
 */
export function extractCustomStitchingPrices(
  meta: unknown
): Partial<Record<StitchingTierKey, number>> | null {
  if (!meta || typeof meta !== 'object') return null;
  const raw = (meta as Record<string, unknown>).customStitchingPrices;
  if (!raw || typeof raw !== 'object') return null;

  const src = raw as Record<string, unknown>;
  const out: Partial<Record<StitchingTierKey, number>> = {};
  for (const key of ['basic', 'standard', 'luxury'] as const) {
    const val = src[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      out[key] = val;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * Returns dynamic stitching tiers with prices calculated for the selected gender & garment
 */
export function getStitchingTiers(
  gender: 'female' | 'male',
  garmentKey: string = 'full_suit',
  customPrices?: CustomStitchingPrices,
  pantCoatPieces?: PantCoatPieceOption,
  waistcoatStyle?: WaistcoatStyleOption,
  serviceType: ServiceType = 'stitching'
): StitchingTierInfo[] {
  const tierKeys: StitchingTierKey[] = ['basic', 'standard', 'luxury'];

  if (serviceType === 'alteration') {
    return tierKeys.map((key) => {
      const cfg = ALTERATION_TIERS[key];
      return {
        key,
        name: cfg.name,
        days: cfg.days,
        desc: cfg.highlights.join(' · '),
        highlights: cfg.highlights,
        price: cfg.price,
      };
    });
  }

  const garments = gender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS;
  const garment =
    garments.find((g) => g.key === garmentKey) ||
    garments.find((g) => g.prismaGarmentType === garmentKey) ||
    garments[0];
  const normalizedPieces: PantCoatPieceOption =
    normalizePantCoatPieces(pantCoatPieces);
  const normalizedWaistcoatStyle: WaistcoatStyleOption =
    waistcoatStyle === 'sherwani' ? 'sherwani' : 'waistcoat';
  const isSherwani =
    gender === 'male' &&
    garment.key === 'waistcoat' &&
    normalizedWaistcoatStyle === 'sherwani';
  const isPantCoat2Piece =
    gender === 'male' &&
    garment.key === 'pant_coat' &&
    normalizedPieces === '2_piece';

  return tierKeys.map((key) => {
    const customVal = customPrices?.[key];
    const defaultPrice =
      gender === 'male' && garment.key === 'pant_coat'
        ? PANT_COAT_PIECE_TIERS[normalizedPieces][key]
        : gender === 'male' && garment.key === 'waistcoat'
          ? WAISTCOAT_STYLE_TIERS[normalizedWaistcoatStyle][key]
          : garment.tiers[key];
    const resolvedPrice =
      typeof customVal === 'number' &&
      Number.isFinite(customVal) &&
      customVal >= 0
        ? customVal
        : defaultPrice;
    const highlights = isSherwani
      ? SHERWANI_TIER_CONFIG[key].highlights
      : gender === 'male'
        ? (MENS_TIER_HIGHLIGHTS[garment.key] || MENS_TIER_HIGHLIGHTS.full_suit)[
            key
          ]
        : FEMALE_TIER_HIGHLIGHTS[key];
    return {
      key,
      name: isSherwani
        ? SHERWANI_TIER_CONFIG[key].name
        : TIER_METADATA[key].name,
      days: isSherwani
        ? SHERWANI_TIER_CONFIG[key].days
        : isPantCoat2Piece
          ? PANT_COAT_2_PIECE_DAYS[key]
          : TIER_METADATA[key].days,
      desc: highlights.join(' · '),
      highlights,
      price: resolvedPrice,
    };
  });
}

/**
 * Returns exact PKR stitching fee for a given gender, garment, and tier
 */
export function calculateStitchingFee(
  gender: 'female' | 'male',
  garmentKey: string = 'full_suit',
  tier: string = 'standard',
  customPrices?: CustomStitchingPrices,
  pantCoatPieces?: PantCoatPieceOption,
  waistcoatStyle?: WaistcoatStyleOption,
  serviceType: ServiceType = 'stitching'
): number {
  const normalizedTier: StitchingTierKey =
    tier === 'basic' ? 'basic' : tier === 'luxury' ? 'luxury' : 'standard';

  if (serviceType === 'alteration') {
    return ALTERATION_TIERS[normalizedTier].price;
  }

  const customVal = customPrices?.[normalizedTier];
  if (
    typeof customVal === 'number' &&
    Number.isFinite(customVal) &&
    customVal >= 0
  ) {
    return customVal;
  }

  const garments = gender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS;
  const garment =
    garments.find((g) => g.key === garmentKey) ||
    garments.find((g) => g.prismaGarmentType === garmentKey) ||
    garments[0];

  if (gender === 'male' && garment.key === 'pant_coat') {
    const normalizedPieces: PantCoatPieceOption =
      normalizePantCoatPieces(pantCoatPieces);
    return PANT_COAT_PIECE_TIERS[normalizedPieces][normalizedTier];
  }

  if (gender === 'male' && garment.key === 'waistcoat') {
    const normalizedStyle: WaistcoatStyleOption =
      waistcoatStyle === 'sherwani' ? 'sherwani' : 'waistcoat';
    return WAISTCOAT_STYLE_TIERS[normalizedStyle][normalizedTier];
  }

  return garment.tiers[normalizedTier];
}

/**
 * Formats a number cleanly into Pakistani Rupees notation (e.g. "Rs. 3,000" or "PKR 3,000")
 */
export function formatPKR(
  amount: number,
  prefix: 'Rs.' | 'PKR' = 'PKR'
): string {
  return `${prefix} ${Math.round(amount).toLocaleString('en-PK')}`;
}
