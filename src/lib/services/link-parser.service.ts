import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';
import {
  ScrapedProduct,
  ExtractionOptions,
  extractProductDetails,
  ALLOWED_DOMAINS,
  validateUrl,
  normalizeUrlString,
} from './scraper';

// Re-export core extractor and types for consumers
export {
  extractProductDetails,
  ALLOWED_DOMAINS,
  validateUrl,
  normalizeUrlString,
};
export type { ScrapedProduct, ExtractionOptions };

const VALID_FABRIC_TYPES = [
  'cotton',
  'lawn',
  'chiffon',
  'silk',
  'linen',
  'khaddar',
  'karandi',
  'organza',
];

function isCompleteCachedProduct(existingProduct: any): boolean {
  const meta = (existingProduct.parseMetadata as Record<string, any>) || {};
  const tier = typeof meta.fallbackTier === 'number' ? meta.fallbackTier : 1;
  const hasPrice =
    existingProduct.priceOriginal !== null &&
    existingProduct.priceOriginal !== undefined &&
    Number(existingProduct.priceOriginal) > 0;
  const hasImages =
    Array.isArray(existingProduct.images) && existingProduct.images.length > 0;
  return tier <= 3 && hasPrice && hasImages;
}

/**
 * Parses an e-commerce product link and persists the extracted details to the database.
 * Uses the decoupled 5-tier extraction engine under the hood.
 */
export async function parseProductLink(
  urlStr: string,
  userId?: string,
  options?: ExtractionOptions
) {
  const parsedUrl = validateUrl(urlStr);
  const normalized = normalizeUrlString(urlStr);

  // 1. Check Database Cache (skip cache if stale/incomplete Tier 4-5 fallback or fresh Shopify JSON provided)
  const existingProduct = await prisma.product.findFirst({
    where: { normalizedUrl: normalized },
  });

  if (
    existingProduct &&
    !options?.mockJson &&
    isCompleteCachedProduct(existingProduct)
  ) {
    logger.info(`Product link retrieved from cache: ${normalized}`);
    const meta = (existingProduct.parseMetadata as Record<string, any>) || {};
    return {
      ...existingProduct,
      title: existingProduct.name || 'Custom Garment',
      gender: (meta.gender as 'male' | 'female') || 'female',
      garmentType:
        (existingProduct.garmentType as string) ||
        meta.garmentType ||
        'full_suit',
      fabricMaterial:
        (meta.fabricMaterial as string) || existingProduct.fabricType || null,
      confidenceScore: meta.confidenceScore ?? 0.95,
      fallbackTier: meta.fallbackTier ?? 1,
      requiresManualPrice:
        meta.requiresManualPrice ?? existingProduct.priceOriginal === null,
    };
  }

  // 2. Extract product details via decoupled multi-tier engine
  const scraped = options
    ? await extractProductDetails(urlStr, options)
    : await extractProductDetails(urlStr);

  // Never poison the DB cache with an empty Tier 5 slug fallback — return in-memory only
  if (
    scraped.fallbackTier >= 5 &&
    scraped.priceOriginal === null &&
    scraped.images.length === 0
  ) {
    logger.warn(
      `[LinkParser] Skipping DB cache write for incomplete Tier 5 fallback: ${normalized}`
    );
    return {
      ...scraped,
      name: scraped.title,
    };
  }

  // 3. Match fabric type to Prisma enum if valid
  const fabricTypeEnum =
    scraped.fabricMaterial &&
    VALID_FABRIC_TYPES.includes(scraped.fabricMaterial)
      ? (scraped.fabricMaterial as any)
      : undefined;

  // 4. Persist or upgrade existing cached product in Prisma Database
  const productData = {
    sourceUrl: scraped.sourceUrl,
    normalizedUrl: scraped.normalizedUrl,
    name: scraped.title.substring(0, 500),
    brand: scraped.brand.substring(0, 200),
    description: scraped.description || 'Custom unstitched suit garment',
    images: scraped.images,
    priceOriginal:
      scraped.priceOriginal !== null ? scraped.priceOriginal : undefined,
    currencyOriginal: scraped.currencyOriginal,
    parseSource:
      scraped.parseSource ||
      `${parsedUrl.hostname} (Tier ${scraped.fallbackTier})`,
    parsedAt: new Date(),
    createdById: userId || undefined,
    garmentType: (scraped.garmentType || 'full_suit') as any,
    fabricType: fabricTypeEnum,
    colorTags: scraped.colorTags || [],
    parseMetadata: {
      fallbackTier: scraped.fallbackTier,
      confidenceScore: scraped.confidenceScore,
      gender: scraped.gender,
      garmentType: scraped.garmentType,
      fabricMaterial: scraped.fabricMaterial,
      requiresManualPrice: scraped.requiresManualPrice,
      ...(scraped.parseMetadata || {}),
    },
  };

  const savedProduct = existingProduct
    ? await prisma.product.update({
        where: { id: existingProduct.id },
        data: productData,
      })
    : await prisma.product.create({
        data: productData,
      });

  logger.info(
    `Successfully parsed and saved product ${savedProduct.id} (Tier ${scraped.fallbackTier})`
  );

  return {
    ...savedProduct,
    title: savedProduct.name || scraped.title,
    gender: scraped.gender,
    garmentType: scraped.garmentType,
    fabricMaterial: scraped.fabricMaterial || savedProduct.fabricType || null,
    fallbackTier: scraped.fallbackTier,
    confidenceScore: scraped.confidenceScore,
    requiresManualPrice: scraped.requiresManualPrice,
  };
}
