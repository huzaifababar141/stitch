import * as cheerio from 'cheerio';
import { URL } from 'url';
import { ExtractionOptions, ScrapedProduct, TierResult } from '../types';
import {
  brandFromHostname,
  knownBrandFromHostname,
  normalizeUrlString,
  titleFromSlug,
} from '../user-agents';
import { normalizePkrPrice } from '../price-normalizer';
import { sanitizeAndUpgradeImages } from '../image-sanitizer';
import { detectGenderAndGarment } from '../gender-detector';

/**
 * Extracts the highest-resolution real image URL from a lazy-loaded <img>, <source>, or <a> tag,
 * skipping base64 data: placeholders and SVG icons so `src="data:image/..."` never hides `data-high-src` / `data-src` / `srcset`.
 */
function pickBestSrcFromSrcset(srcset?: string): string | null {
  if (!srcset) return null;
  let bestUrl: string | null = null;
  let bestScore = -1;
  for (const part of srcset.split(',')) {
    const tokens = part.trim().split(/\s+/);
    const candidate = tokens[0];
    if (
      !candidate ||
      candidate.startsWith('data:') ||
      /\.svg(\?|$)/i.test(candidate)
    ) {
      continue;
    }
    const descriptor = tokens[1] || '';
    const num = parseFloat(descriptor) || 0;
    const score = descriptor.endsWith('w')
      ? num
      : descriptor.endsWith('x')
        ? num * 1000
        : num;
    if (score >= bestScore) {
      bestScore = score;
      bestUrl = candidate;
    }
  }
  return bestUrl;
}

function extractImageUrlFromEl($: cheerio.CheerioAPI, el: any): string | null {
  const $el = $(el);
  const directAttrs = [
    'data-high-src',
    'data-large_image',
    'data-zoom-image',
    'data-full-src',
    'data-original',
    'data-src',
    'data-lazy-src',
    'data-lazy',
    'src',
  ];
  for (const attr of directAttrs) {
    const val = $el.attr(attr)?.trim();
    if (val && !val.startsWith('data:') && !/\.svg(\?|$)/i.test(val)) {
      return val;
    }
  }
  const fromDataSrcset = pickBestSrcFromSrcset($el.attr('data-srcset'));
  if (fromDataSrcset) return fromDataSrcset;
  const fromSrcset = pickBestSrcFromSrcset($el.attr('srcset'));
  if (fromSrcset) return fromSrcset;

  const href = $el.attr('href')?.trim();
  if (href && /\.(?:jpe?g|png|webp|avif)(?:\?|$)/i.test(href)) {
    return href;
  }
  return null;
}

/**
 * Tier 3: DOM Heuristics & Microdata Extraction Engine
 * Universal extractor across Shopify, SFCC (Sapphire, Khaadi), Magento, WooCommerce, Next.js, and generic clothing stores.
 */
export function executeTier3Dom(
  html: string,
  url: URL,
  options?: ExtractionOptions
): TierResult {
  if (!html || typeof html !== 'string' || html.trim().length === 0) {
    return { success: false, tier: 3, error: 'Empty HTML received' };
  }

  const $ = cheerio.load(html);

  let title = '';
  let brand = '';
  let rawPrice: any = null;
  let description = '';
  let rawImages: string[] = [];
  let category = '';

  // 1. Schema.org JSON-LD Structured Data (supports Product, ProductGroup, hasVariant, mainEntity, AggregateOffer, priceSpecification)
  const extractPriceFromOffers = (offersRaw: any): any => {
    if (!offersRaw) return null;
    const offers = Array.isArray(offersRaw) ? offersRaw : [offersRaw];
    for (const offer of offers) {
      if (!offer || typeof offer !== 'object') continue;
      if (offer.price || offer.lowPrice || offer.highPrice) {
        return offer.price || offer.lowPrice || offer.highPrice;
      }
      if (offer.priceSpecification) {
        const specs = Array.isArray(offer.priceSpecification)
          ? offer.priceSpecification
          : [offer.priceSpecification];
        for (const spec of specs) {
          if (spec?.price) return spec.price;
        }
      }
    }
    return null;
  };

  const pushJsonLdImages = (imgField: any) => {
    if (!imgField) return;
    if (Array.isArray(imgField)) {
      for (const img of imgField) {
        if (typeof img === 'string') rawImages.push(img);
        else if (img?.url) rawImages.push(img.url);
        else if (img?.contentUrl) rawImages.push(img.contentUrl);
      }
    } else if (typeof imgField === 'string') {
      rawImages.push(imgField);
    } else if (imgField?.url) {
      rawImages.push(imgField.url);
    } else if (imgField?.contentUrl) {
      rawImages.push(imgField.contentUrl);
    }
  };

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const content = $(el).html();
      if (!content) return;
      const parsed = JSON.parse(content);
      const rootItems = Array.isArray(parsed)
        ? parsed
        : parsed['@graph']
          ? parsed['@graph']
          : [parsed];

      const items: any[] = [];
      for (const it of rootItems) {
        if (!it || typeof it !== 'object') continue;
        items.push(it);
        if (it.mainEntity && typeof it.mainEntity === 'object') {
          items.push(it.mainEntity);
        }
      }

      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const type = item['@type'];
        const isProduct =
          type === 'Product' ||
          type === 'IndividualProduct' ||
          type === 'ProductGroup' ||
          type === 'ItemPage' ||
          (Array.isArray(type) &&
            (type.includes('Product') || type.includes('ProductGroup')));

        if (isProduct) {
          if (!title && item.name) {
            title = String(item.name).trim();
          }
          if (!brand && item.brand) {
            brand =
              typeof item.brand === 'string'
                ? item.brand
                : item.brand.name || '';
          }
          if (!description && item.description) {
            description = String(item.description).trim();
          }
          if (!category && item.category) {
            category = String(item.category).trim();
          }

          pushJsonLdImages(item.image);

          if (!rawPrice && item.offers) {
            rawPrice = extractPriceFromOffers(item.offers);
          }

          // Unwrap ProductGroup.hasVariant (used by modern Shopify/WooCommerce/international brands)
          if (Array.isArray(item.hasVariant) && item.hasVariant.length > 0) {
            const requestedVariant = url.searchParams.get('variant');
            const preferredVariant =
              (requestedVariant
                ? item.hasVariant.find(
                    (v: any) =>
                      String(v?.sku || '') === requestedVariant ||
                      String(v?.url || '').includes(requestedVariant)
                  )
                : null) || item.hasVariant[0];
            if (!rawPrice && preferredVariant?.offers) {
              rawPrice = extractPriceFromOffers(preferredVariant.offers);
            }
            for (const v of item.hasVariant) {
              if (!rawPrice && v?.offers) {
                rawPrice = extractPriceFromOffers(v.offers);
              }
              pushJsonLdImages(v?.image);
            }
          }
        }
      }
    } catch {
      // Ignore JSON parse errors in inline scripts
    }
  });

  // 2. OpenGraph / Twitter Cards / Meta Tags (fill in missing fields)
  if (!brand) {
    brand =
      $('meta[property="og:site_name"]').attr('content') ||
      $('meta[property="product:brand"]').attr('content') ||
      '';
  }

  if (!title) {
    title =
      $('meta[property="og:title"]').attr('content') ||
      $('meta[name="twitter:title"]').attr('content') ||
      $('meta[name="title"]').attr('content') ||
      $('title').text().trim() ||
      '';
    // Clean trailing brand suffix like " | Khaadi", " - Sana Safinaz", or " | <og:site_name>"
    title = title
      .replace(
        /\s*[-–|]\s*(?:Khaadi|Sapphire|Sana Safinaz|J\.?|Maria\.?B|Gul Ahmed|Zellbury|LimeLight|Nishat Linen|Baroque|Ethnic|Beechtree|Bonanza Satrangi|Alkaram|Asim Jofa|Outfitters).*$/i,
        ''
      )
      .trim();
    if (brand && brand.length >= 2) {
      const escapedBrand = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      title = title
        .replace(new RegExp(`\\s*[-–|]\\s*${escapedBrand}.*$`, 'i'), '')
        .trim();
    }
  }

  if (!rawPrice) {
    rawPrice =
      $('meta[property="product:price:amount"]').attr('content') ||
      $('meta[property="og:price:amount"]').attr('content') ||
      $('meta[itemprop="price"]').attr('content') ||
      $('[itemprop="price"]').first().attr('content') ||
      $('meta[name="twitter:data1"]').attr('content') ||
      null;
  }

  if (!description) {
    description =
      $('meta[property="og:description"]').attr('content') ||
      $('meta[name="description"]').attr('content') ||
      '';
  }

  const ogImg =
    $('meta[property="og:image"]').attr('content') ||
    $('meta[property="og:image:secure_url"]').attr('content') ||
    $('meta[name="twitter:image"]').attr('content');
  if (ogImg) {
    rawImages.unshift(ogImg);
  }

  // 3. Platform & Store-Specific CSS Selectors (e.g. SFCC Khaadi, Shopify, Magento)
  if (!title) {
    const titleSelectors = [
      'h1.product-title',
      'h1.product__title',
      'h1.page-title',
      'h1.pdp-title',
      'h1[itemprop="name"]',
      '.product-name h1',
      '.product-detail-name',
      '.pdp-details .name',
      'h1',
    ];
    for (const sel of titleSelectors) {
      const el = $(sel).first();
      if (el.length > 0 && el.text().trim()) {
        title = el.text().trim();
        break;
      }
    }
  }

  if (!rawPrice) {
    // Priority: Sale / Discounted price first, then standard price across SFCC, WooCommerce, Magento, Shopify & generic stores
    const priceSelectors = [
      '.sales .value', // SFCC (Khaadi, Sapphire)
      '.price-sales',
      '.sales-price',
      '.prices-add-to-cart-actions .price .value',
      '.summary .price ins .woocommerce-Price-amount', // WooCommerce sale
      '.summary .price .woocommerce-Price-amount', // WooCommerce regular
      '.woocommerce-Price-amount bdi',
      '[data-price-type="finalPrice"] .price', // Magento 2
      '.product-info-price .price',
      '.price-item--sale',
      '.special-price .price',
      '.product__price--sale',
      '[data-product-price]',
      '[data-price]',
      '.price-item--regular',
      '.product-price',
      '.current-price',
      '.pdp-price',
      '.regular-price .price',
      '.price-box .price',
      '.price .money',
      '[itemprop="price"]',
      '.value[itemprop="price"]',
      '.price',
    ];

    for (const sel of priceSelectors) {
      const el = $(sel).first();
      if (el.length > 0) {
        const attrVal =
          el.attr('content') ||
          el.attr('data-price-amount') ||
          el.attr('data-price') ||
          '';
        const txt = (attrVal || el.text()).trim();
        if (txt && normalizePkrPrice(txt) !== null) {
          rawPrice = txt;
          break;
        }
      }
    }
  }

  // Gallery selectors (SFCC Sapphire/Khaadi, WooCommerce, Magento, Shopify, Generic PDPs)
  const imageSelectors = [
    '.primary-image',
    '.pdp-slider img',
    '.pdp-carousel img',
    '.product-carousel img',
    '.product-detail img',
    '.product-image img',
    'img.product-thumbnail__image',
    '.pdp-images img',
    '.product-images img',
    '.product__media img',
    '.product-single__photo img',
    '.product-gallery img',
    '.woocommerce-product-gallery img',
    '.woocommerce-product-gallery__image a',
    '.fotorama img',
    '.gallery-placeholder img',
    'img[data-high-src]',
    'img[data-large_image]',
    'img[data-zoom-image]',
    'img[src*="/dw/image/"]',
    'img[data-src*="/dw/image/"]',
    'img[src*="cdn.shopify.com"]',
    'img[data-src*="cdn.shopify.com"]',
    'picture source',
  ];

  for (const sel of imageSelectors) {
    $(sel).each((_, imgEl) => {
      const src = extractImageUrlFromEl($, imgEl);
      if (src) rawImages.push(src);
    });
  }

  // Magento 2 x-magento-init gallery JSON fallback
  if (rawImages.length === 0) {
    $('script[type="text/x-magento-init"]').each((_, el) => {
      const body = $(el).html() || '';
      if (!body.includes('mage/gallery/gallery')) return;
      for (const m of body.matchAll(
        /"(?:full|img)"\s*:\s*"(https?:\\\/\\\/[^"]+|https?:\/\/[^"]+)"/gi
      )) {
        rawImages.push(m[1].replace(/\\\//g, '/'));
      }
    });
  }

  // Generic <main> / product container image fallback for arbitrary clothing stores
  if (rawImages.length === 0) {
    $(
      'main img, [class*="product"] img, [class*="gallery"] img, article img'
    ).each((_, imgEl) => {
      const src = extractImageUrlFromEl($, imgEl);
      if (src) rawImages.push(src);
    });
  }

  // Breadcrumbs / Category
  if (!category) {
    const breadcrumbSelectors = [
      'nav.breadcrumb',
      'ol.breadcrumb',
      '.breadcrumbs',
      '.breadcrumb-item',
      '[aria-label="Breadcrumb"]',
    ];
    for (const sel of breadcrumbSelectors) {
      const el = $(sel).first();
      if (el.length > 0) {
        category = el.text().trim().replace(/\s+/g, ' ');
        break;
      }
    }
  }

  // Final Sanitization (prefer canonical brand name for known Pakistani stores)
  brand =
    knownBrandFromHostname(url.hostname) ||
    brand ||
    brandFromHostname(url.hostname);

  if (!title) {
    title = titleFromSlug(url.pathname);
  }

  const priceOriginal = normalizePkrPrice(rawPrice);
  const images = sanitizeAndUpgradeImages(rawImages, url.origin);

  // Clean description HTML tags
  if (description) {
    try {
      description = cheerio
        .load(description)
        .text()
        .trim()
        .replace(/\s+/g, ' ');
    } catch {
      description = description.replace(/<[^>]+>/g, '').trim();
    }
  } else {
    description = `${brand} ${title} unstitched designer garment`;
  }

  // Check whether we have sufficient data to consider Tier 3 successful
  const hasValidTitle =
    title && title.length > 2 && title !== 'Custom Apparel Item';
  const hasValidPrice = priceOriginal !== null;
  const hasValidImages = images.length > 0;

  if (!hasValidTitle && !hasValidPrice && !hasValidImages) {
    return {
      success: false,
      tier: 3,
      error: 'DOM heuristics failed to extract title, price, and images',
    };
  }

  // Gender & Garment classification
  const genderResult = detectGenderAndGarment({
    title,
    category,
    url: url.toString(),
    description,
  });

  // Calculate confidence score
  let confidenceScore = 0.85;
  if (hasValidTitle && hasValidPrice && hasValidImages) {
    confidenceScore = 0.9;
  } else if (!hasValidPrice) {
    confidenceScore = 0.78;
  }

  const scrapedProduct: ScrapedProduct = {
    title,
    brand,
    priceOriginal,
    currencyOriginal: 'PKR',
    description: description.substring(0, 2000),
    images,
    gender: genderResult.gender,
    garmentType: genderResult.garmentType,
    confidenceScore,
    fallbackTier: 3,
    sourceUrl: url.toString(),
    normalizedUrl: normalizeUrlString(url.toString()),
    fabricMaterial: genderResult.fabricMaterial,
    colorTags: [],
    requiresManualPrice: priceOriginal === null,
    parseSource: `${url.hostname} (DOM Heuristics)`,
    parseMetadata: {
      category,
      rawPriceText: typeof rawPrice === 'string' ? rawPrice : undefined,
      matchedGenderTerms: genderResult.matchedTerms,
      imagesFound: images.length,
    },
  };

  return {
    success: true,
    tier: 3,
    data: scrapedProduct,
  };
}
