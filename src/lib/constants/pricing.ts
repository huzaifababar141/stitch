/**
 * Canonical Pakistani Stitching Pricing Matrix
 * Defines official PKR pricing per gender, garment type, and craftsmanship tier.
 */

export type StitchingTierKey = 'basic' | 'standard' | 'luxury';

export type CustomStitchingPrices =
  Partial<Record<StitchingTierKey, number>> | null | undefined;

export interface StitchingTierInfo {
  key: StitchingTierKey;
  name: string;
  price: number;
  days: string;
  desc: string;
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
// Pent Coat                 Rs. 12,999   Rs. 14,999   Rs. 17,999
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
    label: 'Waist Coat',
    sublabel: 'Classic formal sadri / waistcoat with premium lining.',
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
    sublabel: 'Two-piece formal tailored suit with lapel jacket.',
    image: '/images/tailor/garment_m_pentcoat_v2.png',
    prismaGarmentType: 'other',
    tiers: {
      basic: 12999,
      standard: 14999,
      luxury: 17999,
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
    desc: 'Plain stitching only — nothing additional (such as lace or extras) is provided.',
  },
  standard: {
    name: 'Standard Stitching',
    days: '6-8 Days',
    desc: 'For anything additional like lace, write it in the stitching notepad — extra charges will be included.',
  },
  luxury: {
    name: 'Luxury Designer',
    days: '5 Days',
    desc: 'Priority 5-day delivery. For anything additional like lace, write it in the stitching notepad — extra charges will be included.',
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
  customPrices?: CustomStitchingPrices
): StitchingTierInfo[] {
  const garments = gender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS;
  const garment =
    garments.find((g) => g.key === garmentKey) ||
    garments.find((g) => g.prismaGarmentType === garmentKey) ||
    garments[0];

  const tierKeys: StitchingTierKey[] = ['basic', 'standard', 'luxury'];

  return tierKeys.map((key) => {
    const customVal = customPrices?.[key];
    const resolvedPrice =
      typeof customVal === 'number' &&
      Number.isFinite(customVal) &&
      customVal >= 0
        ? customVal
        : garment.tiers[key];
    return {
      key,
      name: TIER_METADATA[key].name,
      days: TIER_METADATA[key].days,
      desc: TIER_METADATA[key].desc,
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
  customPrices?: CustomStitchingPrices
): number {
  const normalizedTier: StitchingTierKey =
    tier === 'basic' ? 'basic' : tier === 'luxury' ? 'luxury' : 'standard';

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
