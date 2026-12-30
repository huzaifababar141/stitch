import { describe, expect, it, jest } from '@jest/globals';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { GET as getLlmsTxt } from '@/app/llms.txt/route';
import { GET as getLlmsFullTxt } from '@/app/llms-full.txt/route';
import {
  CANONICAL_SITE_URL,
  EXTENDED_SEO_FAQS,
  SERVED_CITIES,
  SUPPORTED_BRANDS,
  getCanonicalSiteUrl,
} from '@/lib/seo/constants';
import {
  buildAlterationsJsonLd,
  buildBrandStitchingJsonLd,
  buildCityJsonLd,
  buildHomeJsonLd,
  buildPricingJsonLd,
  buildStockProductJsonLd,
} from '@/lib/seo/structured-data';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    product: {
      findMany: jest.fn<() => Promise<any[]>>().mockResolvedValue([
        {
          id: 'prod-123',
          updatedAt: new Date('2026-12-20T00:00:00.000Z'),
        },
      ]),
    },
  },
}));

describe('Sui Dhagaa SEO / AEO / GEO / llms.txt Suite', () => {
  it('normalizes apex suidhagaa.com to canonical www origin', () => {
    const prev = process.env.NEXT_PUBLIC_SITE_URL;
    try {
      process.env.NEXT_PUBLIC_SITE_URL = 'https://suidhagaa.com';
      expect(getCanonicalSiteUrl()).toBe('https://www.suidhagaa.com');

      delete process.env.NEXT_PUBLIC_SITE_URL;
      expect(getCanonicalSiteUrl()).toBe(CANONICAL_SITE_URL);
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = prev;
    }
  });

  it('robots.ts allows Google/AI bots, blocks private routes, and emits canonical sitemap', () => {
    const config = robots();
    expect(config.sitemap).toBe('https://www.suidhagaa.com/sitemap.xml');
    expect(config.host).toBe('https://www.suidhagaa.com');

    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const agents = rules.map((r) => r.userAgent);
    expect(agents).toEqual(
      expect.arrayContaining([
        '*',
        'Googlebot',
        'Bingbot',
        'GPTBot',
        'OAI-SearchBot',
        'PerplexityBot',
        'ClaudeBot',
      ])
    );

    const wildcard = rules.find((r) => r.userAgent === '*');
    expect(wildcard?.allow).toBe('/');
    expect(wildcard?.disallow).toEqual(
      expect.arrayContaining(['/admin', '/api/', '/dashboard'])
    );
  });

  it('sitemap.ts includes all core hubs, 12 brands, 6 cities, and approved stock articles', async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toEqual(
      expect.arrayContaining([
        'https://www.suidhagaa.com/',
        'https://www.suidhagaa.com/pricing',
        'https://www.suidhagaa.com/brand-stitching',
        'https://www.suidhagaa.com/alterations',
        'https://www.suidhagaa.com/cities',
        'https://www.suidhagaa.com/stock',
        'https://www.suidhagaa.com/help',
        'https://www.suidhagaa.com/track',
        'https://www.suidhagaa.com/stock/prod-123',
      ])
    );

    for (const brand of SUPPORTED_BRANDS) {
      expect(urls).toContain(
        `https://www.suidhagaa.com/brand-stitching/${brand.slug}`
      );
    }
    for (const city of SERVED_CITIES) {
      expect(urls).toContain(`https://www.suidhagaa.com/cities/${city.slug}`);
    }
    for (const url of urls) {
      expect(url.startsWith('https://www.suidhagaa.com/')).toBe(true);
    }
  });

  it('/llms.txt returns structured plain text with real PKR prices and markdown negotiation', async () => {
    const res = await getLlmsTxt();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    expect(res.headers.get('vary')).toContain('Accept');

    const text = await res.text();
    expect(text).toContain('# Sui Dhagaa');
    expect(text).toContain('## When to use Sui Dhagaa');
    expect(text).toContain('2,199');
    expect(text).toContain('2,200');
    expect(text).toContain('3,500');
    expect(text).toContain('12,999');
    expect(text).toContain('1,200');
    expect(text).toContain('https://www.suidhagaa.com/pricing');
    expect(text).toContain(
      'https://www.suidhagaa.com/brand-stitching/sapphire'
    );
    expect(text).toContain('https://www.suidhagaa.com/cities/lahore');
  });

  it('/llms-full.txt returns complete GEO knowledge base with real PKR rates', async () => {
    const res = await getLlmsFullTxt();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');

    const text = await res.text();
    expect(text).toContain('Complete PKR Pricing Matrix');
    expect(text).toContain('PKR 2,199');
    expect(text).toContain('PKR 12,999');
    expect(text).toContain('PKR 1,200');
    expect(text).toContain('Sapphire');
    expect(text).toContain('Khaadi');
    expect(text).toContain('Lahore');
  });

  it('JSON-LD builders produce valid schema.org graphs using live pricing.ts numbers', () => {
    const schemas = [
      buildHomeJsonLd(),
      buildPricingJsonLd(EXTENDED_SEO_FAQS),
      buildBrandStitchingJsonLd(SUPPORTED_BRANDS[0]),
      buildAlterationsJsonLd(EXTENDED_SEO_FAQS.slice(0, 2)),
      buildCityJsonLd(SERVED_CITIES[0]),
      buildStockProductJsonLd({
        id: 'prod-123',
        name: 'Summer Lawn Suit',
        brand: 'Sui Dhagaa Studio',
        description: '3-Piece unstitched lawn',
        images: ['https://cdn.example.com/1.jpg'],
        priceOriginal: 4500,
        inStock: true,
      }),
    ];

    for (const schema of schemas) {
      expect(schema['@context']).toBe('https://schema.org');
      const serialized = JSON.stringify(schema);
      expect(serialized).not.toContain('undefined');
      expect(serialized).not.toContain('NaN');
    }

    const homeSerialized = JSON.stringify(schemas[0]);
    expect(homeSerialized).toContain('PostalAddress');
    expect(homeSerialized).toContain('+923210225522');
    expect(homeSerialized).toContain('2199');
    expect(homeSerialized).toContain('12999');
    expect(homeSerialized).toContain('1200');
    expect(homeSerialized).toContain('FAQPage');
    expect(homeSerialized).toContain('HowTo');
  });
});
