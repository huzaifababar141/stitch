import * as cheerio from 'cheerio';
import { URL } from 'url';
import { ExtractionOptions, ScrapedProduct, TierResult } from '../types';
import {
  JSON_HEADERS,
  brandFromHostname,
  knownBrandFromHostname,
  normalizeUrlString,
} from '../user-agents';
import { normalizePkrPrice } from '../price-normalizer';
import { sanitizeAndUpgradeImages } from '../image-sanitizer';
import { detectGenderAndGarment } from '../gender-detector';
import { logger } from '@/lib/utils/logger';

/**
 * Tier 1: Fast-Path Native Shopify JSON Endpoint Inspection (<800ms)
 * Used by ~85% of Pakistani fashion stores (J., Sapphire, Sana Safinaz, Maria.B, Gul Ahmed, LimeLight, Nishat Linen, etc.).
 */
export async function executeTier1Shopify(
  url: URL,
  options?: ExtractionOptions
): Promise<TierResult> {
  // If mock JSON is provided via options (e.g. In unit tests), process immediately
  if (options?.mockJson) {
    return processShopifyJson(options.mockJson, url);
  }

  // Check if URL has a product handle (supports /products/<handle> and /collections/<col>/products/<handle>)
  const pathname = url.pathname;
  const productMatch = pathname.match(/\/products\/([^/?#]+)/);
  if (!productMatch || !productMatch[1]) {
    return {
      success: false,
      tier: 1,
      error: 'URL path does not match Shopify /products/<handle> pattern',
    };
  }

  const handle = productMatch[1].replace(/\.(json|js)$/i, '');
  // Skip Shopify JSON probe for non-Shopify .html product URLs (e.g. SFCC Sapphire / Magento)
  if (/\.html?$/i.test(handle)) {
    return {
      success: false,
      tier: 1,
      error: 'URL ends in .html (non-Shopify storefront)',
    };
  }

  const jsonUrl = `${url.origin}/products/${handle}.json`;
  const timeoutMs = options?.timeoutMs || 6000;

  const tryPredictiveSearchFallback = async (
    reason: string
  ): Promise<TierResult> => {
    const spacedHandle = handle.replace(/[-_]+/g, ' ').trim();
    const queries =
      spacedHandle && spacedHandle !== handle
        ? [handle, spacedHandle]
        : [handle];

    for (const q of queries) {
      const suggestUrl = `${url.origin}/search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=5`;
      const sc = new AbortController();
      const sid = setTimeout(() => sc.abort(), timeoutMs);
      try {
        logger.info(
          `[Scraper Tier 1] Falling back to Shopify Predictive Search: ${suggestUrl}`
        );
        const sRes = await fetch(suggestUrl, {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'SuiDhagaa/1.0 (+https://suidhagaa.com)',
          },
          signal: sc.signal,
        });
        clearTimeout(sid);
        if (!sRes.ok) continue;
        const sCt = sRes.headers.get('content-type') || '';
        if (!sCt.includes('application/json')) continue;
        const sJson = await sRes.json();
        const candidates = sJson?.resources?.results?.products;
        if (!Array.isArray(candidates) || candidates.length === 0) continue;
        const matched =
          candidates.find(
            (item: any) =>
              String(item?.handle || '').toLowerCase() === handle.toLowerCase()
          ) || null;
        if (!matched) continue;
        const syntheticProduct = {
          id: matched.id,
          title: matched.title,
          body_html: matched.body || '',
          vendor: matched.vendor || '',
          product_type: matched.type || '',
          handle: matched.handle || handle,
          tags: matched.tags || [],
          variants: [
            {
              id: url.searchParams.get('variant') || matched.id,
              price:
                matched.price ??
                matched.price_min ??
                matched.compare_at_price_min,
              compare_at_price: matched.compare_at_price_min,
            },
          ],
          images: [matched.featured_image?.url, matched.image]
            .filter(Boolean)
            .map((src: string) => ({ src })),
        };
        return processShopifyJson({ product: syntheticProduct }, url);
      } catch {
        clearTimeout(sid);
      }
    }
    return { success: false, tier: 1, error: reason };
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    logger.info(`[Scraper Tier 1] Querying Shopify JSON endpoint: ${jsonUrl}`);
    const res = await fetch(jsonUrl, {
      headers: JSON_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      if (res.status === 429 || res.status === 403) {
        return tryPredictiveSearchFallback(
          `Shopify endpoint returned HTTP ${res.status}`
        );
      }
      return {
        success: false,
        tier: 1,
        error: `Shopify endpoint returned HTTP ${res.status}`,
      };
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        success: false,
        tier: 1,
        error: `Expected application/json but received ${contentType}`,
      };
    }

    const json = await res.json();
    if (!json || !json.product) {
      return {
        success: false,
        tier: 1,
        error: 'Response JSON did not contain "product" object',
      };
    }

    return processShopifyJson(json, url);
  } catch (err: any) {
    clearTimeout(timeoutId);
    return tryPredictiveSearchFallback(
      `Tier 1 Shopify error: ${err.message || String(err)}`
    );
  }
}

export function processShopifyJson(json: any, url: URL): TierResult {
  const p = json.product;
  if (!p) {
    return { success: false, tier: 1, error: 'Missing product in JSON' };
  }

  const title = (p.title || '').trim();
  const rawVendor = typeof p.vendor === 'string' ? p.vendor.trim() : '';
  const brand = (
    knownBrandFromHostname(url.hostname) ||
    rawVendor ||
    brandFromHostname(url.hostname)
  ).trim();

  // Price & Variant Selection (match ?variant=<id> in URL if provided)
  const variants = Array.isArray(p.variants) ? p.variants : [];
  const requestedVariantId = url.searchParams.get('variant');
  const selectedVariant =
    (requestedVariantId
      ? variants.find((v: any) => String(v?.id) === requestedVariantId)
      : null) || variants[0];
  const rawPrice = selectedVariant?.price ?? selectedVariant?.compare_at_price;
  const priceOriginal = normalizePkrPrice(rawPrice);

  // Description
  let description = '';
  if (p.body_html) {
    try {
      description = cheerio
        .load(p.body_html)
        .text()
        .trim()
        .replace(/\s+/g, ' ');
    } catch {
      description = String(p.body_html)
        .replace(/<[^>]+>/g, '')
        .trim();
    }
  }
  if (!description) {
    description = `${brand} ${title} unstitched designer garment`;
  }

  // Images (promote selected variant's image first when available)
  const imageObjs = Array.isArray(p.images) ? p.images : [];
  const rawImages = imageObjs
    .map((img: any) => (typeof img === 'string' ? img : img?.src))
    .filter(Boolean);
  const variantImageSrc =
    selectedVariant?.featured_image?.src ||
    (selectedVariant?.image_id
      ? imageObjs.find(
          (img: any) => String(img?.id) === String(selectedVariant.image_id)
        )?.src
      : null);
  if (variantImageSrc) {
    rawImages.unshift(variantImageSrc);
  }
  const images = sanitizeAndUpgradeImages(rawImages, url.origin);

  // Tags & Categories for Gender Detection
  const tags = p.tags || [];
  const category = p.product_type || '';

  const genderResult = detectGenderAndGarment({
    title,
    brand: rawVendor || brand,
    tags,
    category,
    url: url.toString(),
    description,
  });

  const scrapedProduct: ScrapedProduct = {
    title,
    brand,
    priceOriginal,
    currencyOriginal: 'PKR',
    description: description.substring(0, 2000),
    images,
    gender: genderResult.gender,
    garmentType: genderResult.garmentType,
    confidenceScore: 0.95,
    fallbackTier: 1,
    sourceUrl: url.toString(),
    normalizedUrl: normalizeUrlString(url.toString()),
    fabricMaterial: genderResult.fabricMaterial,
    colorTags: [],
    requiresManualPrice: priceOriginal === null,
    parseSource: `${url.hostname} (Shopify Native JSON)`,
    parseMetadata: {
      shopifyId: p.id,
      handle: p.handle,
      productType: p.product_type,
      tags: Array.isArray(tags)
        ? tags.slice(0, 20)
        : String(tags).split(',').slice(0, 20),
      matchedGenderTerms: genderResult.matchedTerms,
      variantsCount: variants.length || 1,
      selectedVariantId: selectedVariant?.id
        ? String(selectedVariant.id)
        : null,
      selectedVariantTitle: selectedVariant?.title || null,
      sku: selectedVariant?.sku || null,
    },
  };

  return {
    success: true,
    tier: 1,
    data: scrapedProduct,
  };
}
