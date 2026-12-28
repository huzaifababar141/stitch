import {
  SOCIAL_LINKS,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '@/lib/constants/contact';
import {
  ALTERATION_TIERS,
  FEMALE_GARMENTS,
  MENS_GARMENTS,
  PANT_COAT_PIECE_TIERS,
  WAISTCOAT_STYLE_TIERS,
  formatPKR,
} from '@/lib/constants/pricing';

/**
 * Apex https://suidhagaa.com issues a 308 permanent redirect to
 * https://www.suidhagaa.com, so every canonical URL, sitemap entry,
 * robots.txt directive, and llms.txt link MUST use the www origin.
 */
export const CANONICAL_SITE_URL = 'https://www.suidhagaa.com';

export function getCanonicalSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || CANONICAL_SITE_URL)
    .trim()
    .replace(/\/+$/, '');

  if (raw === 'https://suidhagaa.com' || raw === 'http://suidhagaa.com') {
    return CANONICAL_SITE_URL;
  }
  return raw;
}

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getCanonicalSiteUrl()}${normalized}`;
}

export const BRAND_IDENTITY = {
  name: 'Sui Dhagaa',
  alternateName: 'SUI DHAGAA — Digital Bespoke Tailoring Atelier',
  tagline: 'You Link It, We Stitch It',
  description:
    'Online custom tailoring & darzi service in Pakistan. Paste any unstitched clothing link from Sapphire, Khaadi, Limelight, Maria.B, Nishat Linen, Gul Ahmed, J., or any brand — or pick from our fabric stock — submit measurements online, and receive doorstep delivery across Pakistan.',
  phoneDisplay: SUPPORT_PHONE_DISPLAY,
  phoneE164: '+923210225522',
  whatsappUrl: SUPPORT_WHATSAPP_URL,
  email: 'support@suidhagaa.com',
  streetAddress: 'Allama Iqbal Town',
  city: 'Lahore',
  region: 'Punjab',
  country: 'PK',
  countryName: 'Pakistan',
  ogImagePath: '/images/home/hero-banner.jpg',
  logoPath: '/images/logo/sui-dhagaa-icon.png',
  sameAs: [SOCIAL_LINKS.instagram, SOCIAL_LINKS.facebook, SOCIAL_LINKS.tiktok],
} as const;

export interface SeoFaq {
  q: string;
  a: string;
}

export interface SupportedBrand {
  slug: string;
  name: string;
  domain: string;
  popularCollections: string;
  garmentFocus: string;
  intro: string;
  stitchingNotes: string;
  faqs: ReadonlyArray<SeoFaq>;
}

export const SUPPORTED_BRANDS: ReadonlyArray<SupportedBrand> = [
  {
    slug: 'sapphire',
    name: 'Sapphire',
    domain: 'pk.sapphireonline.pk',
    popularCollections:
      'Daily Unstitched, Signature Lawn, Khaddar, Jacquard & Luxe Festive',
    garmentFocus:
      "Women's 2-piece & 3-piece shalwar kameez, embroidered kurtis, frocks & maxis",
    intro:
      'Bought or shortlisted an unstitched Sapphire suit online? Paste any pk.sapphireonline.pk product URL into Sui Dhagaa to import the design details, pick your neckline, sleeves, daman, and trouser style, enter measurements online, and get bespoke stitching delivered to your door.',
    stitchingNotes:
      'Our master tailors follow original Sapphire lookbook proportions while adjusting shirt length, sleeve cuffs, neckline depth, lining, and trouser width to your exact body measurements — with clean finishing on embroidered borders, organza patches, and printed panels.',
    faqs: [
      {
        q: 'How do I get a Sapphire unstitched suit stitched online with Sui Dhagaa?',
        a: 'Copy the product link from pk.sapphireonline.pk, paste it into the Sui Dhagaa order studio at /new-order, choose your stitching tier (Basic, Standard, or Luxury), customize your cut and measurements, and complete checkout. Our atelier handles tailoring and doorstep delivery across Pakistan.',
      },
      {
        q: 'How much does it cost to stitch a Sapphire 3-piece or 2-piece unstitched suit?',
        a: `Women's Shalwar Kameez / Trousers stitching starts at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)} (Basic, 7–10 days), ${formatPKR(FEMALE_GARMENTS[0].tiers.standard)} (Standard, 6–8 days), and ${formatPKR(FEMALE_GARMENTS[0].tiers.luxury)} (Luxury Designer, 5 days). Single-piece Only Shirt / Kurti starts at ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)}.`,
      },
      {
        q: 'Is Sui Dhagaa affiliated with Sapphire?',
        a: 'No. Sui Dhagaa is an independent custom tailoring atelier in Pakistan. We stitch unstitched clothing links and fabrics chosen by customers and have no official partnership with Sapphire.',
      },
    ],
  },
  {
    slug: 'khaadi',
    name: 'Khaadi',
    domain: 'pk.khaadi.com',
    popularCollections:
      'Fabrics 2-Piece & 3-Piece, Printed Lawn, Embroidered Cambric & Winter Collection',
    garmentFocus:
      "Women's kurtas, straight shalwar kameez, wide-leg trousers & festive co-ords",
    intro:
      'Turn any unstitched Khaadi fabric article into a ready-to-wear outfit tailored to your exact fit. Paste a pk.khaadi.com link directly into Sui Dhagaa to auto-import images and product details, customize every seam and silhouette, and track all 4 stitching milestones live.',
    stitchingNotes:
      'Khaadi prints and embroidered kurtas shine with crisp tailoring. We align patterned panels, balance modern flared or straight kurta cuts, and attach provided borders cleanly so your stitched outfit mirrors the editorial drape.',
    faqs: [
      {
        q: 'Can I paste a Khaadi product link directly into Sui Dhagaa?',
        a: 'Yes. Sui Dhagaa supports pk.khaadi.com product links directly in our order studio, automatically importing the outfit title, high-resolution images, and fabric metadata so you can configure your tailoring preferences in seconds.',
      },
      {
        q: 'What are Khaadi unstitched kurta and suit stitching charges?',
        a: `Only Shirt / Kurti stitching is ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)}–${formatPKR(FEMALE_GARMENTS[1].tiers.luxury)}, and full Shalwar Kameez / 3-Piece suits range from ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)} to ${formatPKR(FEMALE_GARMENTS[0].tiers.luxury)} depending on your chosen turnaround tier.`,
      },
      {
        q: 'Is Sui Dhagaa affiliated with Khaadi?',
        a: 'No. Sui Dhagaa is an independent tailoring platform providing custom stitching services for unstitched fabrics selected by customers.',
      },
    ],
  },
  {
    slug: 'limelight',
    name: 'Limelight',
    domain: 'limelight.pk',
    popularCollections:
      'Unstitched Lawn, Cambric, Paste Print, Khaddar, Karandi & Velvet Suits',
    garmentFocus:
      "Everyday women's suits, printed shirts, trendy trousers & winter shawls",
    intro:
      'Love Limelight unstitched deals but dread the local bazaar darzi wait? Paste your limelight.pk product link into Sui Dhagaa, save your measurements once in our Measurement Studio, and order crisp, repeatable tailoring whenever a new seasonal drop launches.',
    stitchingNotes:
      'From lightweight summer cambric shirts to winter khaddar 3-piece sets, our cutters maintain consistent shoulder slope, neat side-slit finishing, and comfortable everyday ease across repeated orders.',
    faqs: [
      {
        q: 'Does Sui Dhagaa support Limelight unstitched 2-piece and 3-piece links?',
        a: 'Yes. Paste any limelight.pk unstitched product link into /new-order, select Shalwar Kameez, Only Shirt, or Frock / Maxi, and submit your saved or custom measurements.',
      },
      {
        q: 'How long does stitching take for a Limelight lawn suit?',
        a: 'Choose Basic Stitching (7–10 days), Standard Stitching (6–8 days), or Luxury Designer priority stitching (5 days).',
      },
      {
        q: 'Is Sui Dhagaa affiliated with Limelight?',
        a: 'No. Sui Dhagaa is an independent custom tailoring atelier serving customers across Pakistan.',
      },
    ],
  },
  {
    slug: 'maria-b',
    name: 'Maria.B',
    domain: 'mariab.pk',
    popularCollections:
      'M.Prints, Luxury Lawn, Sateen, Chiffon Couture, Velvet & Festive Unstitched',
    garmentFocus:
      'Embroidered luxury suits, panelled frocks, maxis & formal evening wear',
    intro:
      'Luxury unstitched boxes from Maria.B deserve precision finishing, not rushed market stitching. Paste a mariab.pk product URL into Sui Dhagaa to specify neckline, sleeves, daman shape, lining, and exact fitting inches — stitched by experienced craftspeople.',
    stitchingNotes:
      'Multi-piece festive sets often include embroidered patches, organza borders, and delicate chiffon or velvet panels. Our Standard and Luxury tiers carefully align motifs, include neat seam pressing, and support custom frock/maxi cuts.',
    faqs: [
      {
        q: 'How much does stitching cost for a Maria.B luxury suit or frock?',
        a: `Shalwar Kameez / 3-Piece stitching ranges from ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)} to ${formatPKR(FEMALE_GARMENTS[0].tiers.luxury)}. Flared Frock / Maxi tailoring is ${formatPKR(FEMALE_GARMENTS[2].tiers.basic)} (Basic), ${formatPKR(FEMALE_GARMENTS[2].tiers.standard)} (Standard), or ${formatPKR(FEMALE_GARMENTS[2].tiers.luxury)} (Luxury Designer).`,
      },
      {
        q: 'Can I request designer detailing, laces, or lining on my Maria.B suit?',
        a: 'Yes. Standard and Luxury Designer tiers support custom neckline, sleeve, daman, and trouser choices along with optional finishing notes; laces and extra embellishments are billed transparently if added.',
      },
      {
        q: 'Is Sui Dhagaa affiliated with Maria.B?',
        a: 'No. Sui Dhagaa is an independent bespoke tailoring atelier and is not affiliated with or endorsed by Maria.B.',
      },
    ],
  },
  {
    slug: 'nishat-linen',
    name: 'Nishat Linen',
    domain: 'nishatlinen.com',
    popularCollections:
      'Freedom to Buy, Digital Lawn, Embroidered Cambric, Linen & Karandi',
    garmentFocus:
      "Women's daily printed shirts, 2-piece & 3-piece unstitched suits, seasonal linen",
    intro:
      'Picked a Freedom to Buy print or 3-piece unstitched suit on nishatlinen.com? Paste the link into Sui Dhagaa for effortless online tailoring with custom collar, cuff, sleeve, and trouser options delivered straight to your doorstep anywhere in Pakistan.',
    stitchingNotes:
      'Seasonal linen and cambric benefit from pre-fitted armhole ease and accurate shirt length. Once your measurements are saved in Sui Dhagaa, reordering your favorite cut takes under two minutes.',
    faqs: [
      {
        q: 'Can I order custom stitching for Nishat Linen Freedom to Buy fabrics?',
        a: 'Yes. Paste your nishatlinen.com link into Sui Dhagaa, select Only Shirt for single fabrics or Shalwar Kameez / Trousers for complete suits, and submit your dimensions in inches or centimeters.',
      },
      {
        q: 'What stitching rates apply to Nishat Linen suits?',
        a: `Only Shirt stitching starts at ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)}, and full Shalwar Kameez / Trousers suits start at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)}.`,
      },
      {
        q: 'Is Sui Dhagaa affiliated with Nishat Linen?',
        a: 'No. Sui Dhagaa is an independent digital tailoring atelier in Pakistan.',
      },
    ],
  },
  {
    slug: 'gul-ahmed',
    name: 'Gul Ahmed Ideas',
    domain: 'gulahmedshop.com',
    popularCollections:
      "Tribute Lawn, Chunri, Winter Khaddar & Men's Unstitched Cotton / Latha",
    garmentFocus:
      "Both women's unstitched lawn/winter suits and men's crisp shalwar kameez",
    intro:
      "Whether you are ordering a Gul Ahmed women's lawn suit or men's unstitched cotton/latha fabric from gulahmedshop.com, Sui Dhagaa handles both menswear and womenswear tailoring online with transparent PKR pricing and live progress tracking.",
    stitchingNotes:
      "For men's latha and cotton shalwar kameez, our tailors craft crisp collar interlining, balanced cuff symmetry, and structured side pockets. For women's lawn and chunri suits, we align prints cleanly with neat hem and piping options.",
    faqs: [
      {
        q: "Does Sui Dhagaa stitch both men's and women's Gul Ahmed unstitched fabrics?",
        a: `Yes. Women's Shalwar Kameez starts at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)}, and Men's Shalwar Kameez / Kurta starts at ${formatPKR(MENS_GARMENTS[0].tiers.basic)}. Waistcoat, Sherwani, and Pant Coat tailoring are also available.`,
      },
      {
        q: 'How do I send my exact measurements for a Gul Ahmed suit?',
        a: 'Enter inches or centimeters directly in our Measurement Studio, reuse a saved profile, or choose from built-in standard size presets before checkout.',
      },
      {
        q: 'Is Sui Dhagaa affiliated with Gul Ahmed or Ideas?',
        a: 'No. Sui Dhagaa is an independent tailoring atelier providing custom stitching services.',
      },
    ],
  },
  {
    slug: 'junaid-jamshed',
    name: 'J. Junaid Jamshed',
    domain: 'junaidjamshed.com',
    popularCollections:
      "Men's Unstitched Wash & Wear, Cotton, Boski & Women's Festive Unstitched",
    garmentFocus:
      "Men's shalwar kameez, kurta pajama, waistcoat, sherwani & women's suits",
    intro:
      "Transform J. (Junaid Jamshed) men's unstitched wash & wear, Egyptian cotton, or women's unstitched suits into sharply tailored garments. Paste your junaidjamshed.com product URL into Sui Dhagaa for structured collars, crisp cuffs, and reliable doorstep delivery.",
    stitchingNotes:
      'J. menswear fabrics are ideal for tailored ban collars, concealed plackets, and formal waistcoats or sherwanis. Choose your preferred collar, placket, cuff, pocket, and shalwar/trouser cut visually during checkout.',
    faqs: [
      {
        q: "What are the stitching charges for J. men's shalwar kameez and waistcoats?",
        a: `Men's Shalwar Kameez starts at ${formatPKR(MENS_GARMENTS[0].tiers.basic)} (Basic), ${formatPKR(MENS_GARMENTS[0].tiers.standard)} (Standard), and ${formatPKR(MENS_GARMENTS[0].tiers.luxury)} (Luxury). Waistcoat stitching is ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.basic)}–${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.luxury)}, and Sherwani stitching is ${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.basic)}–${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.luxury)}.`,
      },
      {
        q: 'Can I customize ban collar, placket, and cuff styles online?',
        a: 'Yes. Our visual customization studio lets you select collar/ban style, cuffs, front placket, pockets, daman shape, and shalwar or straight trouser cut before placing your order.',
      },
      {
        q: 'Is Sui Dhagaa affiliated with J. Junaid Jamshed?',
        a: 'No. Sui Dhagaa is an independent tailoring atelier unrelated to J. Junaid Jamshed.',
      },
    ],
  },
  {
    slug: 'sana-safinaz',
    name: 'Sana Safinaz',
    domain: 'sanasafinaz.com',
    popularCollections:
      'Muzlin, Mahay, Luxury Lawn, Silk & Embroidered Unstitched Formals',
    garmentFocus:
      "Women's signature embroidered suits, formal maxis & tailored statement shirts",
    intro:
      'Get your Sana Safinaz Muzlin, Mahay, or luxury festive unstitched outfit tailored without leaving home. Paste your sanasafinaz.com product URL into Sui Dhagaa to customize neckline, sleeves, daman, and trouser silhouette with clear PKR pricing.',
    stitchingNotes:
      'We pay close attention to motif centering, sleeve bell/cuff proportions, and clean internal seam finishing so delicate embroidered lawn and silk sets sit effortlessly.',
    faqs: [
      {
        q: 'Can I get a Sana Safinaz embroidered suit stitched into a frock or maxi?',
        a: `Yes. Select Frock / Maxi in the order studio — stitching ranges from ${formatPKR(FEMALE_GARMENTS[2].tiers.basic)} to ${formatPKR(FEMALE_GARMENTS[2].tiers.luxury)} depending on your tier.`,
      },
      {
        q: 'How do I track my order after checkout?',
        a: 'Every order has a live tracking link across all 4 stages: Payment Verification, Payment Verified, In Stitching, and Dispatched, plus email notifications at each milestone.',
      },
      {
        q: 'Is Sui Dhagaa affiliated with Sana Safinaz?',
        a: 'No. Sui Dhagaa is an independent custom tailoring service in Pakistan.',
      },
    ],
  },
  {
    slug: 'baroque',
    name: 'Baroque',
    domain: 'baroque.pk',
    popularCollections:
      'Chantelle, Swiss Lawn, Embroidered Chiffon, Velvet & Wedding Unstitched',
    garmentFocus:
      'Formal embroidered chiffon suits, long shirts, panelled frocks & maxis',
    intro:
      'Ordering Baroque Chantelle or Swiss Lawn unstitched suits? Paste your baroque.pk link into Sui Dhagaa for atelier-grade formal tailoring, custom lining notes, precise measurements, and timely nationwide delivery.',
    stitchingNotes:
      'Baroque formal sets shine when paired with proportionate shirt lengths, balanced neckline depths, and neat trouser hems. Our Luxury Designer tier delivers in 5 days for urgent events and weddings.',
    faqs: [
      {
        q: 'How fast can Sui Dhagaa stitch a Baroque festive or wedding suit?',
        a: 'Our Luxury Designer tier prioritizes stitching in 5 days. Standard takes 6–8 days and Basic takes 7–10 days.',
      },
      {
        q: 'What are the tailoring charges for a Baroque 3-piece or maxi?',
        a: `Shalwar Kameez / 3-Piece suits range from ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)} to ${formatPKR(FEMALE_GARMENTS[0].tiers.luxury)}, and Frock / Maxi tailoring ranges from ${formatPKR(FEMALE_GARMENTS[2].tiers.basic)} to ${formatPKR(FEMALE_GARMENTS[2].tiers.luxury)}.`,
      },
      {
        q: 'Is Sui Dhagaa affiliated with Baroque?',
        a: 'No. Sui Dhagaa is an independent custom tailoring atelier unaffiliated with Baroque.',
      },
    ],
  },
  {
    slug: 'zellbury',
    name: 'Zellbury',
    domain: 'zellbury.com',
    popularCollections:
      "Unstitched 2-Piece & 3-Piece Lawn, Khaddar, Cambric & Men's Unstitched",
    garmentFocus:
      "Affordable everyday women's suits, printed shirts & men's shalwar kameez",
    intro:
      'Found a great unstitched suit on zellbury.com? Paste the exact Zellbury link (including variant URLs) into Sui Dhagaa to auto-load images and garment details, pick your favorite stitching cut, and receive a perfectly fitted suit at home.',
    stitchingNotes:
      'Our parser accurately resolves Zellbury Shopify variant links so the exact colorway you selected appears on your tailor job sheet for zero confusion.',
    faqs: [
      {
        q: 'Does Sui Dhagaa handle Zellbury variant links with Instagram tracking parameters?',
        a: 'Yes. Paste the full zellbury.com product URL directly from Instagram or your browser — Sui Dhagaa strips tracking parameters and fetches the exact selected variant automatically.',
      },
      {
        q: 'How much is Zellbury unstitched suit stitching?',
        a: `Women's Shalwar Kameez starts at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)}, Only Shirt starts at ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)}, and Men's Shalwar Kameez starts at ${formatPKR(MENS_GARMENTS[0].tiers.basic)}.`,
      },
      {
        q: 'Is Sui Dhagaa affiliated with Zellbury?',
        a: 'No. Sui Dhagaa is an independent online tailoring service in Pakistan.',
      },
    ],
  },
  {
    slug: 'ethnic',
    name: 'Ethnic',
    domain: 'ethnic.pk',
    popularCollections:
      'Unstitched Printed & Embroidered Lawn, Cambric, Khaddar & Festive',
    garmentFocus:
      "Modern women's straight shirts, flared silhouettes & embroidered 3-piece suits",
    intro:
      'Customize your Ethnic by Outfitters unstitched suits with modern necklines, sleeves, and tailored trouser cuts. Paste any ethnic.pk product link into Sui Dhagaa, enter your measurements once, and enjoy hassle-free stitching delivered across Pakistan.',
    stitchingNotes:
      'We tailor contemporary boxy kurtas, sleek straight shirts, cigarette pants, and wide-leg culottes to match Ethnic styling aesthetics with crisp pressing.',
    faqs: [
      {
        q: 'Can I paste an ethnic.pk link into Sui Dhagaa?',
        a: 'Yes. Paste any ethnic.pk unstitched product link into /new-order to import details and choose your custom cut, tier, and measurements.',
      },
      {
        q: 'Can I order multiple unstitched suits in one checkout?',
        a: 'Yes. Sui Dhagaa supports multi-suit bag checkout so you can stitch several outfits together with one combined order and tracking view.',
      },
      {
        q: 'Is Sui Dhagaa affiliated with Ethnic by Outfitters?',
        a: 'No. Sui Dhagaa is an independent custom tailoring atelier.',
      },
    ],
  },
  {
    slug: 'beechtree',
    name: 'Beechtree',
    domain: 'beechtree.pk',
    popularCollections:
      'Unstitched Seasonal Lawn, Cambric, Jacquard, Linen & Winter Khaddar',
    garmentFocus:
      "Women's everyday kurtis, printed 2-piece & embroidered 3-piece suits",
    intro:
      'Turn any Beechtree unstitched lawn or winter article into your best-fitting wardrobe staple. Paste a beechtree.pk link into Sui Dhagaa to customize neckline, sleeves, daman, and trouser style with fixed PKR rates and online tracking.',
    stitchingNotes:
      'Designed for comfort and durability, our stitching preserves clean seam allowances and balanced fit across seasonal lawn, cambric, and heavier winter fabrics.',
    faqs: [
      {
        q: 'How do I get a Beechtree unstitched suit stitched with Sui Dhagaa?',
        a: 'Paste your beechtree.pk product link into /new-order, customize your shirt and trouser design, enter measurements (inches or cm), upload your bank transfer receipt, and track tailoring live.',
      },
      {
        q: 'What are the stitching prices for Beechtree suits?',
        a: `Single-piece Only Shirt / Kurti starts at ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)} and full Shalwar Kameez / Trousers suits start at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)}.`,
      },
      {
        q: 'Is Sui Dhagaa affiliated with Beechtree?',
        a: 'No. Sui Dhagaa is an independent digital tailoring atelier in Pakistan.',
      },
    ],
  },
];

export function getBrandBySlug(slug: string): SupportedBrand | undefined {
  return SUPPORTED_BRANDS.find((b) => b.slug === slug);
}

export interface ServedCity {
  slug: string;
  name: string;
  province: string;
  deliveryWindow: string;
  isHeadquarters: boolean;
  neighborhoodsSummary: string;
  popularGarments: string;
  intro: string;
  faqs: ReadonlyArray<SeoFaq>;
}

export const SERVED_CITIES: ReadonlyArray<ServedCity> = [
  {
    slug: 'lahore',
    name: 'Lahore',
    province: 'Punjab',
    deliveryWindow:
      '5 days (Luxury), 6–8 days (Standard), or 7–10 days (Basic) from our Lahore atelier',
    isHeadquarters: true,
    neighborhoodsSummary:
      'Allama Iqbal Town (Atelier HQ), Gulberg, DHA Phases 1–8, Model Town, Johar Town, Bahria Town, Cantt, Faisal Town, Garden Town, WAPDA Town, and Shadman',
    popularGarments:
      "Women's designer lawn & festive suits, bridal/party frocks & maxis, men's shalwar kameez, waistcoats, sherwanis & bespoke pant coats",
    intro:
      'Sui Dhagaa is headquartered in Allama Iqbal Town, Lahore, giving Lahore customers direct access to our central master tailoring atelier and dedicated stitching units. Skip Anarkali and Liberty market traffic — paste any brand link, customize your design online, and receive doorstep delivery across Lahore.',
    faqs: [
      {
        q: 'Where is Sui Dhagaa located in Lahore?',
        a: 'Our central atelier headquarters is in Allama Iqbal Town, Lahore. Customers can place orders entirely online from anywhere in Lahore with doorstep delivery across DHA, Gulberg, Model Town, Johar Town, Bahria Town, Cantt, and surrounding areas.',
      },
      {
        q: 'What are online tailor / darzi stitching charges in Lahore?',
        a: `Women's Shalwar Kameez starts at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)}, Only Shirt at ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)}, Frock / Maxi at ${formatPKR(FEMALE_GARMENTS[2].tiers.basic)}, Men's Shalwar Kameez at ${formatPKR(MENS_GARMENTS[0].tiers.basic)}, Waistcoat at ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.basic)}, and 2-Piece Pant Coat at ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic)}.`,
      },
      {
        q: 'Do you offer clothes alteration service in Lahore?',
        a: `Yes. Basic Alteration starts at ${formatPKR(ALTERATION_TIERS.basic.price)} (6–7 days), Standard Alteration at ${formatPKR(ALTERATION_TIERS.standard.price)} (5–6 days), and Luxury priority Alteration at ${formatPKR(ALTERATION_TIERS.luxury.price)} (3–4 days).`,
      },
    ],
  },
  {
    slug: 'karachi',
    name: 'Karachi',
    province: 'Sindh',
    deliveryWindow:
      'Stitching tier (5–10 days) plus nationwide insured courier delivery to Karachi',
    isHeadquarters: false,
    neighborhoodsSummary:
      'DHA Phases 1–8, Clifton, PECHS, Bahadurabad, Gulshan-e-Iqbal, Gulistan-e-Jauhar, North Nazimabad, Tariq Road, and Malir Cantt',
    popularGarments:
      "Women's breathable lawn & festive 3-piece suits, embroidered kurtis, men's kurta shalwar, waistcoats & formal 2-piece / 3-piece pant coats",
    intro:
      'Looking for a reliable online darzi in Karachi with fixed PKR rates and zero hidden surprises? Sui Dhagaa lets Karachi shoppers paste unstitched links from Khaadi, Sapphire, Maria.B, Gul Ahmed, or any Pakistani brand, submit exact measurements online, and receive finished outfits via tracked doorstep courier.',
    faqs: [
      {
        q: 'Does Sui Dhagaa deliver stitched outfits to Karachi?',
        a: 'Yes. Every order is crafted and quality-checked at our Lahore atelier and dispatched to Karachi via reliable tracked courier service to DHA, Clifton, Gulshan-e-Iqbal, PECHS, North Nazimabad, and all residential areas.',
      },
      {
        q: 'How are stitching rates priced for Karachi orders?',
        a: `We charge one transparent nationwide PKR rate card: Women's Shalwar Kameez from ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)}, Men's Shalwar Kameez from ${formatPKR(MENS_GARMENTS[0].tiers.basic)}, and Frock / Maxi from ${formatPKR(FEMALE_GARMENTS[2].tiers.basic)}.`,
      },
      {
        q: 'How can I verify my order progress from Karachi?',
        a: 'Track all 4 stages live at suidhagaa.com/track — Payment Verification, Payment Verified, In Stitching, and Dispatched — with automated email updates at every step.',
      },
    ],
  },
  {
    slug: 'islamabad-rawalpindi',
    name: 'Islamabad & Rawalpindi',
    province: 'ICT / Punjab',
    deliveryWindow:
      'Stitching tier (5–10 days) plus fast tracked courier delivery to the Twin Cities',
    isHeadquarters: false,
    neighborhoodsSummary:
      'F-6, F-7, F-8, F-10, F-11, G-9, G-10, G-11, E-11, DHA Phases 1–5, Bahria Town Phases 1–8, Gulberg Greens, Chaklala Scheme 3 & Saddar Rawalpindi',
    popularGarments:
      "Winter khaddar/karandi suits, formal men's pant coats & waistcoats, sherwanis, and women's festive embroidered suits",
    intro:
      'Skip inconsistent Twin Cities tailors and overpriced boutique delays. Sui Dhagaa brings structured online bespoke tailoring to Islamabad and Rawalpindi — paste any unstitched brand link or shop our curated unstitched stock, customize every fit detail online, and receive tracked doorstep delivery.',
    faqs: [
      {
        q: 'Do you serve both Islamabad sectors and Rawalpindi?',
        a: 'Yes. We deliver nationwide to all Islamabad sectors (F, G, E, I series), DHA, Bahria Town, Gulberg Greens, and across Rawalpindi including Saddar, Chaklala, and Satellite Town.',
      },
      {
        q: 'Can I order a custom 2-piece or 3-piece pant coat from Islamabad?',
        a: `Yes. Only Coat starts at ${formatPKR(PANT_COAT_PIECE_TIERS.only_coat.basic)}, 2-Piece Pant Coat starts at ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic)}, and 3-Piece Pant Coat starts at ${formatPKR(PANT_COAT_PIECE_TIERS['3_piece'].basic)}.`,
      },
      {
        q: 'What if I need WhatsApp help with my measurements?',
        a: `Message our tailoring support team directly on WhatsApp at ${SUPPORT_PHONE_DISPLAY} for measurement guidance before submitting your order.`,
      },
    ],
  },
  {
    slug: 'faisalabad',
    name: 'Faisalabad',
    province: 'Punjab',
    deliveryWindow:
      'Stitching tier (5–10 days) plus fast Punjab courier delivery to Faisalabad',
    isHeadquarters: false,
    neighborhoodsSummary:
      'Peoples Colony, Madina Town, Canal Road, Kohinoor City, Citi Housing, Gulberg, and Model Town Faisalabad',
    popularGarments:
      "Unstitched lawn, cotton & cambric suits, men's latha shalwar kameez, formal waistcoats & wedding frocks",
    intro:
      'Pakistan’s textile capital deserves modern digital tailoring. Order custom-stitched unstitched brand suits or pick ready-to-stitch fabrics online from Sui Dhagaa and receive precision-finished outfits across Faisalabad without repeated tailor visits.',
    faqs: [
      {
        q: 'How fast is delivery to Faisalabad?',
        a: 'Once stitching finishes in 5–10 days (depending on your selected tier), orders are dispatched promptly across Punjab with live tracking.',
      },
      {
        q: 'Are rates the same in Faisalabad as in Lahore?',
        a: `Yes. Women's Shalwar Kameez starts at ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)} and Men's Shalwar Kameez starts at ${formatPKR(MENS_GARMENTS[0].tiers.basic)} nationwide.`,
      },
      {
        q: 'Can I stitch my own unstitched fabric link from any Pakistani brand?',
        a: 'Yes. Paste links from Sapphire, Khaadi, Nishat Linen, Gul Ahmed, Limelight, Zellbury, or any brand website directly in /new-order.',
      },
    ],
  },
  {
    slug: 'multan',
    name: 'Multan',
    province: 'Punjab',
    deliveryWindow:
      'Stitching tier (5–10 days) plus tracked courier delivery to Multan',
    isHeadquarters: false,
    neighborhoodsSummary:
      'DHA Multan, Cantt, Buch Executive Villas, Gulgasht Colony, Model Town, Wapda Town & Bosan Road',
    popularGarments:
      "Lightweight summer lawn suits, festive embroidered 3-piece sets, men's cotton shalwar kameez, waistcoats & sherwanis",
    intro:
      'Get studio-quality custom tailoring in Multan without boutique markups or missed Eid deadlines. Submit any Pakistani brand link or browse Sui Dhagaa stock, enter measurements online, and track every stage from Payment Verification to Dispatch.',
    faqs: [
      {
        q: 'Does Sui Dhagaa deliver stitched suits to DHA Multan and Cantt?',
        a: 'Yes. Tracked courier delivery covers DHA Multan, Cantt, Buch Villas, Gulgasht Colony, Wapda Town, and surrounding neighborhoods.',
      },
      {
        q: 'Can I choose urgent 5-day stitching for Eid or wedding events?',
        a: 'Yes. Our Luxury Designer tier prioritizes stitching completion in 5 days with premium finishing.',
      },
      {
        q: 'How do I pay for orders placed from Multan?',
        a: 'Payments are accepted via direct Bank Transfer to our official Meezan Bank account, with receipt upload during checkout for quick verification.',
      },
    ],
  },
  {
    slug: 'gujranwala',
    name: 'Gujranwala',
    province: 'Punjab',
    deliveryWindow:
      'Stitching tier (5–10 days) plus fast tracked courier delivery to Gujranwala',
    isHeadquarters: false,
    neighborhoodsSummary:
      'Citi Housing, DHA Gujranwala, Model Town, Satellite Town, DC Colony, Wapda Town & Master City',
    popularGarments:
      "Men's bespoke shalwar kameez, waistcoats, sherwanis, pant coats & women's festive suits and frocks",
    intro:
      'Upgrade from local bazaar tailoring in Gujranwala with Sui Dhagaa’s digital atelier. Paste any brand suit link, select collars, cuffs, necklines, and fitting preferences visually, and receive finished outfits delivered to your doorstep.',
    faqs: [
      {
        q: 'Can I order wedding waistcoats, sherwanis, or pant coats from Gujranwala?',
        a: `Yes. Waistcoat stitching starts at ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.basic)}, Sherwani starts at ${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.basic)}, and 2-Piece Pant Coat starts at ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic)}.`,
      },
      {
        q: 'Do you support alterations for existing outfits in Gujranwala?',
        a: `Yes. Online alteration tiers start at ${formatPKR(ALTERATION_TIERS.basic.price)} (Basic), ${formatPKR(ALTERATION_TIERS.standard.price)} (Standard), and ${formatPKR(ALTERATION_TIERS.luxury.price)} (Luxury).`,
      },
      {
        q: 'Where can I get help choosing my size or style?',
        a: `Reach out on WhatsApp at ${SUPPORT_PHONE_DISPLAY} or email support@suidhagaa.com.`,
      },
    ],
  },
];

export function getCityBySlug(slug: string): ServedCity | undefined {
  return SERVED_CITIES.find((c) => c.slug === slug);
}

export const EXTENDED_SEO_FAQS: ReadonlyArray<SeoFaq> = [
  {
    q: 'What are the shalwar kameez stitching charges in Pakistan at Sui Dhagaa?',
    a: `Women's Shalwar Kameez / Trousers stitching costs ${formatPKR(FEMALE_GARMENTS[0].tiers.basic)} (Basic, 7–10 days), ${formatPKR(FEMALE_GARMENTS[0].tiers.standard)} (Standard, 6–8 days), and ${formatPKR(FEMALE_GARMENTS[0].tiers.luxury)} (Luxury Designer, 5 days). Men's Shalwar Kameez / Trousers costs ${formatPKR(MENS_GARMENTS[0].tiers.basic)} (Basic), ${formatPKR(MENS_GARMENTS[0].tiers.standard)} (Standard), and ${formatPKR(MENS_GARMENTS[0].tiers.luxury)} (Luxury Designer).`,
  },
  {
    q: 'How much does frock, maxi, or single shirt stitching cost?',
    a: `Women's Only Shirt / Kurti stitching costs ${formatPKR(FEMALE_GARMENTS[1].tiers.basic)} (Basic), ${formatPKR(FEMALE_GARMENTS[1].tiers.standard)} (Standard), or ${formatPKR(FEMALE_GARMENTS[1].tiers.luxury)} (Luxury). Frock / Maxi stitching costs ${formatPKR(FEMALE_GARMENTS[2].tiers.basic)} (Basic), ${formatPKR(FEMALE_GARMENTS[2].tiers.standard)} (Standard), or ${formatPKR(FEMALE_GARMENTS[2].tiers.luxury)} (Luxury).`,
  },
  {
    q: 'What are waistcoat, sherwani, and pant coat stitching rates?',
    a: `Men's Waistcoat stitching is ${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.basic)}–${formatPKR(WAISTCOAT_STYLE_TIERS.waistcoat.luxury)}, Sherwani is ${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.basic)}–${formatPKR(WAISTCOAT_STYLE_TIERS.sherwani.luxury)}, Only Coat is ${formatPKR(PANT_COAT_PIECE_TIERS.only_coat.basic)}–${formatPKR(PANT_COAT_PIECE_TIERS.only_coat.luxury)}, 2-Piece Pant Coat is ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic)}–${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].luxury)}, and 3-Piece Pant Coat is ${formatPKR(PANT_COAT_PIECE_TIERS['3_piece'].basic)}–${formatPKR(PANT_COAT_PIECE_TIERS['3_piece'].luxury)}.`,
  },
  {
    q: 'Which Pakistani clothing brands work with Sui Dhagaa link-to-stitch?',
    a: 'You can paste unstitched product URLs from Sapphire, Khaadi, Limelight, Maria.B, Nishat Linen, Gul Ahmed Ideas, J. Junaid Jamshed, Sana Safinaz, Baroque, Zellbury, Ethnic, Beechtree, and most Shopify, WooCommerce, Magento, and SFCC Pakistani brand websites.',
  },
  {
    q: 'How much does online clothes alteration cost in Pakistan?',
    a: `Sui Dhagaa offers three alteration tiers: Basic Alteration (${formatPKR(ALTERATION_TIERS.basic.price)}, ${ALTERATION_TIERS.basic.days}), Standard Alteration (${formatPKR(ALTERATION_TIERS.standard.price)}, ${ALTERATION_TIERS.standard.days}), and Luxury Alteration (${formatPKR(ALTERATION_TIERS.luxury.price)}, ${ALTERATION_TIERS.luxury.days}).`,
  },
  {
    q: 'Can overseas Pakistanis (UK, USA, Canada, UAE) order stitching through Sui Dhagaa?',
    a: `Yes — overseas Pakistanis frequently order outfits to be stitched and delivered to family addresses inside Pakistan, or coordinate custom requests and delivery options directly via WhatsApp at ${SUPPORT_PHONE_DISPLAY}.`,
  },
];
