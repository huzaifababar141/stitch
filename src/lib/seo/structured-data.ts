import { PLATFORM_FAQS } from '@/lib/constants/contact';
import {
  ALTERATION_TIERS,
  FEMALE_GARMENTS,
  MENS_GARMENTS,
  PANT_COAT_PIECE_TIERS,
  WAISTCOAT_STYLE_TIERS,
  type StitchingTierKey,
} from '@/lib/constants/pricing';
import {
  BRAND_IDENTITY,
  SERVED_CITIES,
  absoluteUrl,
  getCanonicalSiteUrl,
  type SeoFaq,
  type ServedCity,
  type SupportedBrand,
} from './constants';

function buildOrganizationNode() {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@type': ['Organization', 'LocalBusiness', 'ProfessionalService'],
    '@id': `${siteUrl}/#organization`,
    name: BRAND_IDENTITY.name,
    alternateName: BRAND_IDENTITY.alternateName,
    slogan: BRAND_IDENTITY.tagline,
    description: BRAND_IDENTITY.description,
    url: siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl(BRAND_IDENTITY.logoPath),
    },
    image: absoluteUrl(BRAND_IDENTITY.ogImagePath),
    telephone: BRAND_IDENTITY.phoneE164,
    email: BRAND_IDENTITY.email,
    priceRange: 'PKR 1,200 - PKR 17,999',
    additionalType: 'https://schema.org/Tailor',
    address: {
      '@type': 'PostalAddress',
      streetAddress: BRAND_IDENTITY.streetAddress,
      addressLocality: BRAND_IDENTITY.city,
      addressRegion: BRAND_IDENTITY.region,
      addressCountry: BRAND_IDENTITY.country,
    },
    areaServed: [
      { '@type': 'Country', name: BRAND_IDENTITY.countryName },
      ...SERVED_CITIES.map((city) => ({
        '@type': 'City',
        name: city.name,
      })),
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        telephone: BRAND_IDENTITY.phoneE164,
        email: BRAND_IDENTITY.email,
        areaServed: BRAND_IDENTITY.country,
        availableLanguage: ['en', 'ur'],
      },
    ],
    sameAs: BRAND_IDENTITY.sameAs,
  };
}

function tierOffers(
  name: string,
  tiers: Record<StitchingTierKey, number>,
  urlPath = '/pricing'
) {
  return (['basic', 'standard', 'luxury'] as const).map((tierKey) => ({
    '@type': 'Offer',
    name: `${name} — ${tierKey[0].toUpperCase()}${tierKey.slice(1)} Stitching`,
    price: tiers[tierKey],
    priceCurrency: 'PKR',
    availability: 'https://schema.org/InStock',
    url: absoluteUrl(urlPath),
  }));
}

export function buildFullOfferCatalogNode() {
  return {
    '@type': 'OfferCatalog',
    name: 'Sui Dhagaa Custom Tailoring & Alteration Pricing (PKR)',
    itemListElement: [
      ...FEMALE_GARMENTS.flatMap((g) =>
        tierOffers(`Women's ${g.label}`, g.tiers)
      ),
      ...tierOffers("Men's Shalwar Kameez / Trousers", MENS_GARMENTS[0].tiers),
      ...tierOffers("Men's Waistcoat / Sadri", WAISTCOAT_STYLE_TIERS.waistcoat),
      ...tierOffers("Men's Sherwani", WAISTCOAT_STYLE_TIERS.sherwani),
      ...tierOffers("Men's Only Coat", PANT_COAT_PIECE_TIERS.only_coat),
      ...tierOffers(
        "Men's 2-Piece Pant Coat",
        PANT_COAT_PIECE_TIERS['2_piece']
      ),
      ...tierOffers(
        "Men's 3-Piece Pant Coat",
        PANT_COAT_PIECE_TIERS['3_piece']
      ),
      ...(['basic', 'standard', 'luxury'] as const).map((tierKey) => ({
        '@type': 'Offer',
        name: ALTERATION_TIERS[tierKey].name,
        price: ALTERATION_TIERS[tierKey].price,
        priceCurrency: 'PKR',
        availability: 'https://schema.org/InStock',
        url: absoluteUrl('/alterations'),
      })),
    ],
  };
}

export function buildBreadcrumbNode(
  items: ReadonlyArray<{ name: string; path: string }>
) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildFaqNode(faqs: ReadonlyArray<SeoFaq>) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; path: string }>
) {
  return {
    '@context': 'https://schema.org',
    ...buildBreadcrumbNode(items),
  };
}

export function buildFaqJsonLd(faqs: ReadonlyArray<SeoFaq>) {
  return {
    '@context': 'https://schema.org',
    ...buildFaqNode(faqs),
  };
}

export function buildHomeJsonLd() {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: BRAND_IDENTITY.name,
        description: BRAND_IDENTITY.description,
        inLanguage: 'en-PK',
        publisher: { '@id': `${siteUrl}/#organization` },
      },
      {
        '@type': 'Service',
        '@id': `${siteUrl}/#service`,
        name: 'Online Custom Tailoring & Unstitched Brand Stitching',
        serviceType: 'Online custom tailoring Pakistan',
        provider: { '@id': `${siteUrl}/#organization` },
        areaServed: { '@type': 'Country', name: 'Pakistan' },
        keywords:
          'online tailoring Pakistan, unstitched suit stitching, online darzi Lahore, Sapphire stitching, Khaadi stitching, custom shalwar kameez, pant coat stitching, clothes alteration Pakistan',
        hasOfferCatalog: buildFullOfferCatalogNode(),
      },
      {
        '@type': 'HowTo',
        name: 'How to Order Custom Stitching Online on Sui Dhagaa',
        description:
          'Get any unstitched Pakistani clothing brand outfit stitched online in 4 simple steps.',
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Share a Product Link or Choose Stock',
            text: 'Paste any unstitched product link from Sapphire, Khaadi, Limelight, Maria.B, or any Pakistani clothing brand, or choose from Sui Dhagaa fabric stock.',
            url: absoluteUrl('/new-order'),
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Provide Measurements & Customize Design',
            text: 'Select your neckline, collar, sleeves, daman, and trouser style, then enter exact measurements in inches or centimeters or choose a preset size.',
            url: absoluteUrl('/new-order'),
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'We Stitch with Care',
            text: 'Master tailors cut, stitch, and quality-check your garment across 4 tracked stages.',
            url: absoluteUrl('/track'),
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Receive Your Outfit at Your Doorstep',
            text: 'Your finished custom-tailored outfit is dispatched and delivered across Pakistan.',
            url: absoluteUrl('/cities'),
          },
        ],
      },
      buildFaqNode(PLATFORM_FAQS),
    ],
  };
}

export function buildPricingJsonLd(faqs: ReadonlyArray<SeoFaq>) {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': 'Service',
        name: 'Sui Dhagaa Stitching & Alteration Pricing',
        serviceType: 'Custom Tailoring & Stitching Rates Pakistan',
        provider: { '@id': `${siteUrl}/#organization` },
        areaServed: { '@type': 'Country', name: 'Pakistan' },
        hasOfferCatalog: buildFullOfferCatalogNode(),
      },
      buildBreadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Stitching Rates', path: '/pricing' },
      ]),
      buildFaqNode(faqs),
    ],
  };
}

export function buildBrandStitchingJsonLd(brand: SupportedBrand) {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': 'Service',
        name: `${brand.name} Unstitched Suit Stitching Service`,
        serviceType: 'Custom Unstitched Clothing Tailoring',
        description: brand.intro,
        provider: { '@id': `${siteUrl}/#organization` },
        areaServed: { '@type': 'Country', name: 'Pakistan' },
        url: absoluteUrl(`/brand-stitching/${brand.slug}`),
        hasOfferCatalog: buildFullOfferCatalogNode(),
      },
      buildBreadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Brand Stitching', path: '/brand-stitching' },
        { name: brand.name, path: `/brand-stitching/${brand.slug}` },
      ]),
      buildFaqNode(brand.faqs),
    ],
  };
}

export function buildAlterationsJsonLd(faqs: ReadonlyArray<SeoFaq>) {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': 'Service',
        name: 'Online Clothes Alteration & Refitting Service Pakistan',
        serviceType: 'Clothing Alteration and Tailoring',
        provider: { '@id': `${siteUrl}/#organization` },
        areaServed: { '@type': 'Country', name: 'Pakistan' },
        url: absoluteUrl('/alterations'),
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Alteration Tiers (PKR)',
          itemListElement: (['basic', 'standard', 'luxury'] as const).map(
            (key) => ({
              '@type': 'Offer',
              name: ALTERATION_TIERS[key].name,
              price: ALTERATION_TIERS[key].price,
              priceCurrency: 'PKR',
              availability: 'https://schema.org/InStock',
              url: absoluteUrl('/alterations'),
            })
          ),
        },
      },
      buildBreadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Alterations', path: '/alterations' },
      ]),
      buildFaqNode(faqs),
    ],
  };
}

export function buildCityJsonLd(city: ServedCity) {
  const siteUrl = getCanonicalSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationNode(),
      {
        '@type': 'Service',
        name: `Online Tailor & Custom Stitching Service in ${city.name}`,
        serviceType: `Online tailoring ${city.name}`,
        description: city.intro,
        provider: { '@id': `${siteUrl}/#organization` },
        areaServed: {
          '@type': 'City',
          name: city.name,
          containedInPlace: {
            '@type': 'AdministrativeArea',
            name: city.province,
          },
        },
        url: absoluteUrl(`/cities/${city.slug}`),
        hasOfferCatalog: buildFullOfferCatalogNode(),
      },
      buildBreadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Cities We Serve', path: '/cities' },
        { name: city.name, path: `/cities/${city.slug}` },
      ]),
      buildFaqNode(city.faqs),
    ],
  };
}

export function buildStockProductJsonLd(product: {
  id: string;
  name: string | null;
  brand: string | null;
  description: string | null;
  images: unknown;
  priceOriginal: number | null;
  inStock: boolean;
}) {
  const siteUrl = getCanonicalSiteUrl();
  const imagesList = Array.isArray(product.images)
    ? product.images.filter((img): img is string => typeof img === 'string')
    : [];
  const name = product.name || 'Unstitched Suit — Sui Dhagaa Studio';
  const url = absoluteUrl(`/stock/${product.id}`);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name,
        description:
          product.description ||
          `${name} unstitched fabric available with custom bespoke tailoring at Sui Dhagaa Pakistan.`,
        image:
          imagesList.length > 0
            ? imagesList
            : [absoluteUrl(BRAND_IDENTITY.ogImagePath)],
        brand: {
          '@type': 'Brand',
          name: product.brand || BRAND_IDENTITY.name,
        },
        offers: {
          '@type': 'Offer',
          url,
          priceCurrency: 'PKR',
          price: Number(product.priceOriginal || 0),
          availability: product.inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          seller: { '@id': `${siteUrl}/#organization` },
        },
      },
      buildBreadcrumbNode([
        { name: 'Home', path: '/' },
        { name: 'Unstitched Stock', path: '/stock' },
        { name, path: `/stock/${product.id}` },
      ]),
    ],
  };
}
