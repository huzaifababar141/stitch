import { PLATFORM_FAQS } from '@/lib/constants/contact';
import {
  ALTERATION_TIERS,
  FEMALE_GARMENTS,
  MENS_GARMENTS,
  PANT_COAT_PIECE_TIERS,
  SHERWANI_TIER_CONFIG,
  TIER_METADATA,
  WAISTCOAT_STYLE_TIERS,
  formatPKR,
} from '@/lib/constants/pricing';
import {
  BRAND_IDENTITY,
  EXTENDED_SEO_FAQS,
  SERVED_CITIES,
  SUPPORTED_BRANDS,
  absoluteUrl,
} from '@/lib/seo/constants';

export const revalidate = 3600;

export async function GET() {
  const womensRows = FEMALE_GARMENTS.map(
    (g) =>
      `| ${g.label} | ${formatPKR(g.tiers.basic)} | ${formatPKR(g.tiers.standard)} | ${formatPKR(g.tiers.luxury)} |`
  ).join('\n');

  const mensRows = [
    `| Shalwar Kameez / Trousers | ${formatPKR(MENS_GARMENTS[0].tiers.basic)} | ${formatPKR(MENS_GARMENTS[0].tiers.standard)} | ${formatPKR(MENS_GARMENTS[0].tiers.luxury)} |`,
    `| Waistcoat / Sadri | ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.basic)} | ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.standard)} | ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.luxury)} |`,
    `| Sherwani | ${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.basic)} | ${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.standard)} | ${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.luxury)} |`,
    `| Only Coat | ${formatPKR(PANT_COAT_PIECE_TIERS.only_coat.basic)} | ${formatPKR(PANT_COAT_PIECE_TIERS.only_coat.standard)} | ${formatPKR(PANT_COAT_PIECE_TIERS.only_coat.luxury)} |`,
    `| Pant Coat (2-Piece) | ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic)} | ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].standard)} | ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].luxury)} |`,
    `| Pant Coat (3-Piece) | ${formatPKR(PANT_COAT_PIECE_TIERS['3_piece'].basic)} | ${formatPKR(PANT_COAT_PIECE_TIERS['3_piece'].standard)} | ${formatPKR(PANT_COAT_PIECE_TIERS['3_piece'].luxury)} |`,
  ].join('\n');

  const alterationRows = (['basic', 'standard', 'luxury'] as const)
    .map(
      (key) =>
        `| ${ALTERATION_TIERS[key].name} | ${ALTERATION_TIERS[key].days} | ${formatPKR(ALTERATION_TIERS[key].price)} | ${ALTERATION_TIERS[key].highlights.join('; ')} |`
    )
    .join('\n');

  const allFaqs = [...PLATFORM_FAQS, ...EXTENDED_SEO_FAQS];

  const body = `# ${BRAND_IDENTITY.name} — Complete Knowledge Base (GEO / LLM Context)

Tagline: ${BRAND_IDENTITY.tagline}
Website: ${absoluteUrl('/')}
Concise Index: ${absoluteUrl('/llms.txt')}
Headquarters: ${BRAND_IDENTITY.streetAddress}, ${BRAND_IDENTITY.city}, ${BRAND_IDENTITY.region}, ${BRAND_IDENTITY.countryName}
WhatsApp / Phone: ${BRAND_IDENTITY.phoneDisplay} (${BRAND_IDENTITY.whatsappUrl})
Email: ${BRAND_IDENTITY.email}

## Overview

${BRAND_IDENTITY.description}

Sui Dhagaa bridges the gap between Pakistani unstitched clothing brands and reliable, transparent custom tailoring. Customers do not have to settle for off-the-rack sizing or deal with unpredictable bazaar darzi delays and pricing.

## Complete PKR Pricing Matrix

### Turnaround Tiers
- **${TIER_METADATA.basic.name}** (${TIER_METADATA.basic.days}): ${TIER_METADATA.basic.desc}
- **${TIER_METADATA.standard.name}** (${TIER_METADATA.standard.days}): ${TIER_METADATA.standard.desc}
- **${TIER_METADATA.luxury.name}** (${TIER_METADATA.luxury.days}): ${TIER_METADATA.luxury.desc}
- Sherwani turnaround: Basic (${SHERWANI_TIER_CONFIG.basic.days}), Standard (${SHERWANI_TIER_CONFIG.standard.days}), Premium (${SHERWANI_TIER_CONFIG.luxury.days}).

### Women's Custom Stitching Rates (PKR)
| Garment | Basic (${TIER_METADATA.basic.days}) | Standard (${TIER_METADATA.standard.days}) | Luxury (${TIER_METADATA.luxury.days}) |
|---|---|---|---|
${womensRows}

### Men's Custom Stitching Rates (PKR)
| Garment | Basic | Standard | Luxury |
|---|---|---|---|
${mensRows}

### Online Clothes Alteration Rates (PKR)
| Tier | Turnaround | Price | Included |
|---|---|---|---|
${alterationRows}

## 4-Step Link-to-Stitch Workflow

1. **Share a Product Link or Choose Stock**: Paste any unstitched product URL from a Pakistani clothing brand (or select an unstitched fabric article from ${absoluteUrl('/stock')}).
2. **Customize Design & Measurements**: Pick neckline/collar, sleeves, cuffs, daman, placket, pockets, and trouser/shalwar cut visually; submit measurements in inches or cm, reuse a saved profile, or select a standard size preset.
3. **We Stitch with Care**: Payment is verified via Meezan Bank transfer receipt, an atelier unit and master tailor are assigned, and the outfit is cut, stitched, pressed, and quality-checked.
4. **Receive Your Outfit at Your Doorstep**: Dispatched via tracked courier across Pakistan.

## 4-Stage Order Tracking Lifecycle

1. **Payment Verification** (receipt uploaded during checkout)
2. **Payment Verified** (confirmed by Sui Dhagaa HQ)
3. **In Stitching** (master tailor assigned and stitching underway)
4. **Dispatched** (shipped via courier to customer's doorstep)

Track any order at ${absoluteUrl('/track')}.

## Supported Pakistani Clothing Brands (Independent Tailoring Service)

Note: Sui Dhagaa is an independent custom tailoring atelier and is unaffiliated with the brands listed below.

${SUPPORTED_BRANDS.map(
  (b) => `### ${b.name} (${b.domain})
- URL: ${absoluteUrl(`/brand-stitching/${b.slug}`)}
- Collections: ${b.popularCollections}
- Garment Focus: ${b.garmentFocus}
- Notes: ${b.stitchingNotes}`
).join('\n\n')}

## Cities & Delivery Coverage in Pakistan

${SERVED_CITIES.map(
  (c) => `### ${c.name} (${c.province})
- URL: ${absoluteUrl(`/cities/${c.slug}`)}
- Turnaround & Delivery: ${c.deliveryWindow}
- Coverage: ${c.neighborhoodsSummary}
- Popular Garments: ${c.popularGarments}`
).join('\n\n')}

## Frequently Asked Questions

${allFaqs.map((faq) => `### ${faq.q}\n${faq.a}`).join('\n\n')}
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
