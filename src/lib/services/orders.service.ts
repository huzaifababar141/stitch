import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { AppError } from '@/lib/utils/errors';
import { GarmentType, OrderStatus, Prisma } from '@prisma/client';
import { logger } from '@/lib/utils/logger';
import crypto from 'crypto';

import {
  calculateStitchingFee,
  extractCustomStitchingPrices,
  type CustomStitchingPrices,
  type PantCoatPieceOption,
  type ServiceType,
  type WaistcoatStyleOption,
} from '@/lib/constants/pricing';
import {
  calculateFrockAddonFee,
  calculatePantCoatAddonFee,
  calculateWaistcoatSherwaniAddonFee,
  calculateWomenOnlyShirtAddonFee,
  calculateWomenSuitAddonFee,
  calculateMenSuitAddonFee,
} from '@/lib/constants/customizations';
import {
  extractOwnedDesignReferenceKey,
  extractOwnedPaymentProofKey,
  deleteDesignReferencesForUser,
  MAX_DESIGN_PHOTO_COUNT,
} from '@/lib/storage/r2';
import {
  notifyOrderCancelled,
  notifyOrderCreated,
} from '@/lib/email/dispatchers';
import { NotificationsService } from '@/lib/services/notifications.service';
import {
  getOrderAssignedUnitIds,
  getOrderSuits,
} from '@/lib/utils/order-display';

export async function adjustInHouseStock(
  tx: Prisma.TransactionClient,
  productId: string,
  delta: -1 | 1
): Promise<void> {
  const rows = await tx.$queryRaw<
    Array<{
      parse_source: string | null;
      is_active: boolean;
      approval_status: string;
      parse_metadata: Record<string, any> | null;
    }>
  >`SELECT parse_source, is_active, approval_status, parse_metadata FROM products WHERE id = ${productId}::uuid FOR UPDATE`;

  const row = rows[0];
  if (!row || row.parse_source !== 'in_house') return;

  const meta =
    row.parse_metadata && typeof row.parse_metadata === 'object'
      ? { ...row.parse_metadata }
      : {};
  const rawQty =
    typeof meta.stockQuantity === 'number'
      ? meta.stockQuantity
      : Number(meta.stockQuantity || 0);
  const currentQty = Number.isFinite(rawQty) ? Math.max(0, rawQty) : 0;

  if (delta < 0) {
    if (
      !row.is_active ||
      row.approval_status !== 'approved' ||
      meta.inStock === false ||
      currentQty <= 0
    ) {
      throw AppError.badRequest(
        'This in-house fabric article is currently out of stock.'
      );
    }
  }

  const nextQty = Math.max(0, currentQty + delta);
  await tx.product.update({
    where: { id: productId },
    data: {
      parseMetadata: {
        ...meta,
        stockQuantity: nextQty,
        inStock: nextQty > 0,
      },
    },
  });
}

/**
 * Restores in-house fabric stock (+1 per in-house suit) when an order is
 * cancelled — handles both single-suit orders and multi-suit orders stored in
 * `order.metadata.items`.
 */
export async function restoreOrderInHouseStock(
  tx: Prisma.TransactionClient,
  order: { productId?: string | null; metadata?: unknown }
): Promise<void> {
  const meta =
    order.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : null;
  const items = Array.isArray(meta?.items)
    ? (meta.items as Array<Record<string, unknown>>)
    : null;

  if (items && items.length > 0) {
    for (const item of items) {
      if (
        item?.isInHouseStock &&
        typeof item.productId === 'string' &&
        item.productId
      ) {
        await adjustInHouseStock(tx, item.productId, 1);
      }
    }
    return;
  }

  if (order.productId) {
    await adjustInHouseStock(tx, order.productId, 1);
  }
}

export function genOrderNum(isInHouseStock: boolean = false): string {
  const prefix = isInHouseStock ? 'STK' : 'ORD';
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function truncateStr(
  val: string | null | undefined,
  max: number
): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

export async function calculateTotal(
  garmentType: GarmentType | string,
  deliveryCity: string,
  couponCode?: string,
  customerId?: string,
  stitchingTier: string = 'standard',
  gender: string = 'female',
  garmentSubtype?: string,
  fabricFee: number = 0,
  customStitchingPrices?: CustomStitchingPrices,
  addonFeeInput: number = 0,
  pantCoatPieces?: PantCoatPieceOption,
  waistcoatStyle?: WaistcoatStyleOption,
  serviceType: ServiceType = 'stitching'
) {
  const deliveryRates: Record<string, number> = {
    default: 150,
    karachi: 150,
    lahore: 150,
    islamabad: 150,
  };

  const stitchingFee = calculateStitchingFee(
    gender === 'male' ? 'male' : 'female',
    garmentSubtype || garmentType,
    stitchingTier,
    customStitchingPrices,
    pantCoatPieces,
    waistcoatStyle,
    serviceType
  );
  const deliveryFee =
    deliveryRates[deliveryCity.toLowerCase()] || deliveryRates.default;
  const addonFee = Math.max(0, Number(addonFeeInput) || 0);

  const discountAmount = 0;
  const couponId = null;
  const referrerId = null;

  const totalAmount =
    stitchingFee + fabricFee + deliveryFee + addonFee - discountAmount;

  return {
    stitchingFee,
    fabricFee,
    deliveryFee,
    addonFee,
    discountAmount,
    totalAmount,
    couponId,
    referrerId,
  };
}

export async function createOrder(customerId: string, data: any) {
  // 1. Resolve or Create Delivery Address from user input
  let address = null;
  if (data.deliveryAddressId) {
    address = await prisma.address.findFirst({
      where: {
        id: data.deliveryAddressId,
        userId: customerId,
        deletedAt: null,
      },
    });
  }

  if (!address && data.customAddress) {
    const cAddr = data.customAddress;
    if (!cAddr.fullName || !cAddr.phone || !cAddr.addressLine1 || !cAddr.city) {
      throw AppError.badRequest(
        'Complete delivery address (Name, Phone, Address, City) is required.'
      );
    }
    address = await prisma.address.create({
      data: {
        userId: customerId,
        fullName: truncateStr(cAddr.fullName, 200) || 'Customer',
        phone: truncateStr(cAddr.phone, 20) || '0000000000',
        addressLine1: truncateStr(cAddr.addressLine1, 255) || '',
        city: truncateStr(cAddr.city, 100) || 'Lahore',
        province: truncateStr(cAddr.province, 100) || 'Punjab',
        landmark: truncateStr(cAddr.landmark, 255),
        country: 'Pakistan',
        isDefault: false,
      },
    });
  }

  if (!address) {
    throw AppError.badRequest(
      'Delivery address is required. Please select a saved address or enter delivery details.'
    );
  }

  // 2. Resolve Saved Measurement Profile or Build Ephemeral Order Snapshot (never auto-save order custom measurements)
  let measurementProfileId: string | null = null;
  let measurementSnapshot: Record<string, unknown> | null = null;
  if (data.measurementProfileId) {
    const savedProfile = await prisma.measurementProfile.findFirst({
      where: {
        id: data.measurementProfileId,
        userId: customerId,
        deletedAt: null,
      },
    });
    if (savedProfile) {
      measurementProfileId = savedProfile.id;
      measurementSnapshot = savedProfile as unknown as Record<string, unknown>;
    }
  }

  if (!measurementSnapshot && data.customMeasurements) {
    const rawM = data.customMeasurements;
    const isCm = rawM.unit === 'cm';
    const parseIn = (...candidates: unknown[]): number | null => {
      for (const c of candidates) {
        if (c === null || c === undefined || c === '') continue;
        const n = typeof c === 'number' ? c : parseFloat(String(c));
        if (!isNaN(n) && n > 0) {
          const inches = isCm ? parseFloat((n / 2.54).toFixed(2)) : n;
          return Math.min(inches, 999);
        }
      }
      return null;
    };
    const rawGala = parseIn(rawM.gala_depth, rawM.galaDepth);
    const boundedGala = rawGala !== null ? Math.min(rawGala, 99) : null;

    const gType =
      (data as any).garmentSubtype ||
      (data.stylePreferences as any)?.garmentSubtype ||
      data.garmentType ||
      'full_suit';
    const orderGender =
      data.gender || data.stylePreferences?.gender || 'female';
    const isOnlyCoat =
      gType === 'pant_coat' &&
      (data.stylePreferences as any)?.pantCoatPieces === 'only_coat';
    const hasLower =
      gType !== 'waistcoat' &&
      gType !== 'kameez_only' &&
      gType !== 'frock_maxi' &&
      gType !== 'kurta_only' &&
      !isOnlyCoat;

    const catTag =
      gType === 'pant_coat' || gType === 'waistcoat'
        ? '[Category:coat]'
        : gType === 'trouser_only'
          ? '[Category:pant_trouser]'
          : orderGender === 'male'
            ? '[Category:men_suit]'
            : '[Category:women_suit]';
    const profileLabel =
      (rawM.profileLabel && String(rawM.profileLabel).trim()) ||
      'Custom Fit Order';

    measurementSnapshot = {
      label: profileLabel,
      notes: `${catTag} [Garment:${gType}]`,
      chest: parseIn(rawM.bust, rawM.chest),
      waist: parseIn(rawM.waist),
      hips: parseIn(rawM.hip, rawM.hips),
      shoulderWidth: parseIn(rawM.shoulder, rawM.shoulderWidth),
      sleeveLength: parseIn(rawM.sleeve_length, rawM.sleeveLength),
      kameezLength: parseIn(rawM.shirt_length, rawM.kameezLength),
      armhole: parseIn(rawM.armhole),
      neckCircumference: parseIn(rawM.neck, rawM.neckCircumference),
      wrist: parseIn(rawM.cuff, rawM.wrist),
      galaDepth: orderGender === 'female' ? boundedGala : null,
      trouserLength: hasLower
        ? parseIn(rawM.trouser_length, rawM.trouserLength)
        : null,
      trouserWaist: hasLower
        ? parseIn(rawM.waist_bottom, rawM.trouserWaist)
        : null,
      ankle: hasLower ? parseIn(rawM.bottom_opening, rawM.ankle) : null,
      seat: hasLower ? parseIn(rawM.hip_bottom, rawM.seat) : null,
      thigh: hasLower ? parseIn(rawM.thigh) : null,
      knee: hasLower ? parseIn(rawM.knee) : null,
      rise: hasLower ? parseIn(rawM.rise) : null,
    };
  }

  if (!measurementSnapshot) {
    throw AppError.badRequest(
      'Measurement profile is required. Please select a profile or enter custom measurements.'
    );
  }

  // 3. Resolve or Create Style Configuration
  let style = null;
  if (data.styleConfigId) {
    style = await prisma.styleConfiguration.findFirst({
      where: { id: data.styleConfigId, userId: customerId, deletedAt: null },
    });
  }

  if (!style) {
    const prefs = data.stylePreferences || {};
    const isSameAsImage = (prefs as any).stitchMode === 'same_as_image';
    const rawReferenceImages = Array.isArray((prefs as any).referenceImages)
      ? (prefs as any).referenceImages
      : [];

    const verifiedReferenceImages: string[] = [];
    if (rawReferenceImages.length > 0) {
      if (rawReferenceImages.length > MAX_DESIGN_PHOTO_COUNT) {
        throw AppError.badRequest(
          `A maximum of ${MAX_DESIGN_PHOTO_COUNT} design reference photos can be attached.`
        );
      }
      for (const url of rawReferenceImages) {
        if (
          typeof url !== 'string' ||
          !extractOwnedDesignReferenceKey(customerId, url)
        ) {
          throw AppError.badRequest(
            'One or more design reference photos are invalid or do not belong to your session.'
          );
        }
        verifiedReferenceImages.push(url);
      }
    }

    style = await prisma.styleConfiguration.create({
      data: {
        userId: customerId,
        label:
          truncateStr(
            isSameAsImage
              ? `Same as Product Image (${data.gender === 'male' ? "Men's" : "Women's"})`
              : `${prefs.fitType || 'Standard'} ${data.gender === 'male' ? "Men's" : "Women's"} Style`,
            100
          ) || 'Custom Style',
        garmentType: (data.garmentType || 'full_suit') as GarmentType,
        galaStyle: truncateStr(
          isSameAsImage
            ? 'Same as Product Image'
            : prefs.neckStyle ||
                prefs.collarStyle ||
                (data.gender === 'male'
                  ? 'Sherwani Ban Collar'
                  : 'Round Neck with Slit'),
          100
        ),
        sleeveStyle: truncateStr(
          isSameAsImage
            ? 'Same as Product Image'
            : prefs.sleeveStyle ||
                (data.gender === 'male'
                  ? 'Straight Open Sleeves'
                  : 'Full Sleeve'),
          100
        ),
        trouserStyle: truncateStr(
          isSameAsImage ? 'Same as Product Image' : prefs.trouserStyle,
          100
        ),
        kameezHemStyle: truncateStr(
          isSameAsImage ? null : prefs.damanStyle,
          100
        ),
        pocketPreference: truncateStr(
          isSameAsImage ? null : prefs.pocketStyle,
          50
        ),
        specialInstructions: prefs.specialInstructions,
        referenceImages: verifiedReferenceImages,
      },
    });
  }

  // Resolve fabric source & in-house stock availability before pricing
  let isInHouseStock = false;
  let fabricFee = 0;
  let customStitchingPrices: CustomStitchingPrices = null;
  let stockProduct: {
    id: string;
    parseMetadata: unknown;
  } | null = null;
  let productSnapshot: Record<string, unknown> = {};
  let resolvedProductId: string | undefined = data.productId;
  let product:
    | (Awaited<ReturnType<typeof prisma.product.findUnique>> & {
        unit?: {
          id: string;
          name: string;
          location: string | null;
          isActive: boolean;
        } | null;
      })
    | null = null;

  if (resolvedProductId) {
    product = await prisma.product.findUnique({
      where: { id: resolvedProductId },
      include: {
        unit: {
          select: { id: true, name: true, location: true, isActive: true },
        },
      },
    });
    if (!product) {
      resolvedProductId = undefined;
    }
  }

  // If no valid productId resolved yet, persist or link the external product record
  // so brand cloth is never lost and stale productId never triggers a P2003 FK error.
  if (!resolvedProductId && data.externalProduct?.sourceUrl) {
    const ext = data.externalProduct;
    const normalizedExtUrl = ext.sourceUrl.split('?')[0].split('#')[0];
    const validFabrics = [
      'cotton',
      'lawn',
      'chiffon',
      'silk',
      'linen',
      'khaddar',
      'karandi',
      'organza',
    ];
    const fabricEnum =
      ext.fabricMaterial &&
      validFabrics.includes(ext.fabricMaterial.toLowerCase())
        ? (ext.fabricMaterial.toLowerCase() as any)
        : undefined;

    let linkedProd = await prisma.product.findFirst({
      where: { normalizedUrl: normalizedExtUrl },
      include: {
        unit: {
          select: { id: true, name: true, location: true, isActive: true },
        },
      },
    });

    if (!linkedProd) {
      linkedProd = await prisma.product.create({
        data: {
          sourceUrl: ext.sourceUrl,
          normalizedUrl: normalizedExtUrl,
          name: ext.name.substring(0, 500),
          brand: (ext.brand || 'Pakistani Brand').substring(0, 200),
          description: ext.description || 'Imported designer unstitched suit',
          images: Array.isArray(ext.images) ? ext.images : [],
          priceOriginal:
            ext.priceOriginal !== null && ext.priceOriginal !== undefined
              ? ext.priceOriginal
              : undefined,
          currencyOriginal: 'PKR',
          parseSource: 'external_import',
          parsedAt: new Date(),
          createdById: customerId,
          garmentType: (ext.garmentType ||
            data.garmentType ||
            'full_suit') as any,
          fabricType: fabricEnum,
        },
        include: {
          unit: {
            select: { id: true, name: true, location: true, isActive: true },
          },
        },
      });
    }
    product = linkedProd;
    resolvedProductId = linkedProd.id;
  }

  if (product) {
    isInHouseStock = product.parseSource === 'in_house';
    if (isInHouseStock) {
      const meta = (product.parseMetadata as Record<string, any>) || {};
      const currentQty =
        typeof meta.stockQuantity === 'number'
          ? meta.stockQuantity
          : Number(meta.stockQuantity || 0);
      if (
        !product.isActive ||
        product.approvalStatus !== 'approved' ||
        meta.inStock === false ||
        currentQty <= 0
      ) {
        throw AppError.badRequest(
          'This in-house fabric article is currently out of stock.'
        );
      }
      customStitchingPrices = extractCustomStitchingPrices(
        product.parseMetadata
      );
      stockProduct = { id: product.id, parseMetadata: product.parseMetadata };
    }

    const dbPrice = Number(product.priceOriginal || 0);
    const fallbackExtPrice =
      !isInHouseStock && dbPrice <= 0
        ? Number(data.externalProduct?.priceOriginal || 0)
        : 0;
    fabricFee = Math.max(
      0,
      Number.isFinite(dbPrice) && dbPrice > 0 ? dbPrice : fallbackExtPrice
    );

    productSnapshot = {
      id: product.id,
      name: product.name,
      brand: product.brand,
      images: product.images,
      source_url: product.sourceUrl,
      fabricType: product.fabricType,
      priceOriginal: fabricFee > 0 ? fabricFee : null,
      unitId: product.unitId,
      unitName: product.unit?.name ?? null,
      isInHouseStock,
    };
  } else if (data.externalProduct?.sourceUrl) {
    const extPrice = Number(data.externalProduct.priceOriginal || 0);
    fabricFee = Math.max(0, Number.isFinite(extPrice) ? extPrice : 0);
  }

  // Calculate pricing (includes in-house fabric price when applicable)
  const gender = data.gender || data.stylePreferences?.gender || 'female';
  const stitchingTier = data.stitchingTier || 'standard';
  const serviceType: ServiceType =
    (data.stylePreferences as any)?.serviceType === 'alteration'
      ? 'alteration'
      : 'stitching';
  const garmentSubtype =
    (data as any).garmentSubtype ||
    (data.stylePreferences as any)?.garmentSubtype;
  const stitchMode = 'custom';
  const pantCoatPieces: PantCoatPieceOption | undefined =
    serviceType === 'stitching' &&
    gender === 'male' &&
    garmentSubtype === 'pant_coat'
      ? (data.stylePreferences as any)?.pantCoatPieces === 'only_coat'
        ? 'only_coat'
        : (data.stylePreferences as any)?.pantCoatPieces === '3_piece'
          ? '3_piece'
          : '2_piece'
      : undefined;
  const waistcoatStyle: WaistcoatStyleOption | undefined =
    serviceType === 'stitching' &&
    gender === 'male' &&
    garmentSubtype === 'waistcoat'
      ? (data.stylePreferences as any)?.waistcoatStyle === 'sherwani'
        ? 'sherwani'
        : 'waistcoat'
      : undefined;

  const designAddonFee =
    serviceType === 'alteration'
      ? 0
      : stitchMode === 'custom'
        ? gender === 'female' && garmentSubtype === 'frock_maxi'
          ? calculateFrockAddonFee({
              neckStyle:
                data.stylePreferences?.neckStyle ||
                data.stylePreferences?.collarStyle,
              sleeveStyle: data.stylePreferences?.sleeveStyle,
              frockStyle: (data.stylePreferences as any)?.frockStyle,
              damanStyle: data.stylePreferences?.damanStyle,
              stitchMode,
            }).total
          : gender === 'female' && garmentSubtype === 'kameez_only'
            ? calculateWomenOnlyShirtAddonFee({
                sleeveType: (data.stylePreferences as any)?.cuffStyle,
                sleeveStyle: data.stylePreferences?.sleeveStyle,
                frontOpening: (data.stylePreferences as any)?.frontOpening,
                stitchMode,
              }).total
            : gender === 'female' && garmentSubtype !== 'frock_maxi'
              ? calculateWomenSuitAddonFee({
                  cuffStyle: (data.stylePreferences as any)?.cuffStyle,
                  sleeveStyle: data.stylePreferences?.sleeveStyle,
                  trouserStyle: data.stylePreferences?.trouserStyle,
                  hasTrouser:
                    garmentSubtype !== 'kameez_only' &&
                    garmentSubtype !== 'kurta_only',
                  stitchMode,
                }).total
              : gender === 'male' && garmentSubtype === 'pant_coat'
                ? calculatePantCoatAddonFee({
                    coatStyle: (data.stylePreferences as any)?.pantCoatStyle,
                    coatLapel:
                      (data.stylePreferences as any)?.pantCoatLapel ||
                      data.stylePreferences?.collarStyle ||
                      data.stylePreferences?.neckStyle,
                    coatPocket:
                      (data.stylePreferences as any)?.pantCoatPocket ||
                      data.stylePreferences?.pocketStyle,
                    stitchMode,
                  }).total
                : gender === 'male' && garmentSubtype === 'waistcoat'
                  ? calculateWaistcoatSherwaniAddonFee({
                      waistcoatStyle,
                      collarStyle:
                        data.stylePreferences?.collarStyle ||
                        data.stylePreferences?.neckStyle,
                      sherwaniStyle: (data.stylePreferences as any)
                        ?.sherwaniStyle,
                      stitchMode,
                    }).total
                  : gender === 'male'
                    ? calculateMenSuitAddonFee({
                        trouserStyle: data.stylePreferences?.trouserStyle,
                        hasTrouser:
                          garmentSubtype !== 'kameez_only' &&
                          garmentSubtype !== 'kurta_only',
                        stitchMode,
                      }).total
                    : 0
        : 0;

  const pricing = await calculateTotal(
    data.garmentType,
    address.city,
    data.couponCode,
    customerId,
    stitchingTier,
    gender,
    garmentSubtype,
    fabricFee,
    customStitchingPrices,
    designAddonFee,
    pantCoatPieces,
    waistcoatStyle,
    serviceType
  );

  const prefs = (data.stylePreferences || {}) as Record<string, any>;
  const fullStyleSnapshot = {
    ...style,
    serviceType,
    gender,
    stitchingTier,
    garmentSubtype,
    stitchMode,
    referenceImages: Array.isArray(style.referenceImages)
      ? style.referenceImages
      : [],
    collarStyle: prefs.collarStyle,
    cuffStyle: prefs.cuffStyle,
    pocketStyle: prefs.pocketStyle,
    chestPocket: prefs.chestPocket,
    sidePocket: prefs.sidePocket,
    shalwarPocket: prefs.shalwarPocket,
    damanStyle: prefs.damanStyle,
    frockStyle: prefs.frockStyle,
    bottomType: prefs.bottomType,
    pantCoatPieces,
    waistcoatStyle,
    sherwaniStyle: prefs.sherwaniStyle,
    frontOpening: prefs.frontOpening,
    pantCoatStyle: prefs.pantCoatStyle,
    pantCoatLapel: prefs.pantCoatLapel,
    pantCoatPocket: prefs.pantCoatPocket,
    pantCoatCuff: prefs.pantCoatCuff,
    pantCoatVent: prefs.pantCoatVent,
    pantCoatTrouserFit: prefs.pantCoatTrouserFit,
    pantCoatTrouserWaist: prefs.pantCoatTrouserWaist,
    pantCoatTrouserPocket: prefs.pantCoatTrouserPocket,
    pantCoatTrouserBottom: prefs.pantCoatTrouserBottom,
    trouserStyle: prefs.trouserStyle,
    neckStyle: prefs.neckStyle,
    sleeveStyle: prefs.sleeveStyle,
    fitType: prefs.fitType,
  };

  const orderNumber = genOrderNum(isInHouseStock);
  const paymentMethod: 'bank_transfer' | 'safepay' =
    data.paymentMethod === 'safepay' ? 'safepay' : 'bank_transfer';

  if (paymentMethod === 'bank_transfer') {
    if (!data.paymentProofUrl) {
      throw AppError.badRequest(
        'Please upload your bank transfer receipt before placing the order.'
      );
    }
    if (!extractOwnedPaymentProofKey(customerId, data.paymentProofUrl)) {
      throw AppError.badRequest(
        'Invalid or unauthorized payment receipt URL. Please re-upload your payment screenshot.'
      );
    }
  }

  const orderMetadata: Record<string, unknown> = {
    ...(fabricFee > 0 ? { fabricPrice: fabricFee } : {}),
    paymentMethod,
    ...(data.paymentProofUrl ? { paymentProofUrl: data.paymentProofUrl } : {}),
  };

  // Create Order + Payment + Atomic Stock Decrement in a single transaction
  const order = await prisma.$transaction(async (tx) => {
    if (isInHouseStock && stockProduct) {
      await adjustInHouseStock(tx, stockProduct.id, -1);
    }

    const created = await tx.order.create({
      data: {
        orderNumber,
        customerId,
        productId: resolvedProductId,
        productSnapshot: productSnapshot as any,
        assignedUnitId: null,
        assignedUnitAt: null,
        assignmentReason: null,
        garmentType: data.garmentType,
        measurementProfileId,
        measurementSnapshot: measurementSnapshot as any,
        styleConfigId: style.id,
        styleSnapshot: fullStyleSnapshot as any,
        deliveryAddressId: address.id,
        deliveryAddressSnapshot: address as any,
        stitchingFee: pricing.stitchingFee,
        deliveryFee: pricing.deliveryFee,
        addonFee: pricing.addonFee,
        discountAmount: pricing.discountAmount,
        totalAmount: pricing.totalAmount,
        isCod: false,
        couponId: pricing.couponId,
        internalNotes: data.internalNotes,
        metadata: orderMetadata as any,
        status: 'pending_payment',
      },
    });

    await tx.payment.create({
      data: {
        orderId: created.id,
        customerId,
        amount: pricing.totalAmount,
        currency: 'PKR',
        method: paymentMethod,
        status: paymentMethod === 'safepay' ? 'pending' : 'processing',
        gatewayResponse:
          paymentMethod === 'bank_transfer' && data.paymentProofUrl
            ? { proofUrl: data.paymentProofUrl }
            : { provider: 'safepay' },
      },
    });

    return created;
  });

  // Emit Realtime Event
  await emitOrderEvent(order.id, 'created', { orderNumber });

  // Create in-app notifications for Super Admins only (HQ assigns to a unit after payment confirmation)
  await NotificationsService.notifySuperAdminsNewOrder({
    orderId: order.id,
    orderNumber,
    customerName: address.fullName || 'Customer',
    totalAmount: Number(pricing.totalAmount),
    assignedUnitId: null,
  });

  // Transactional emails (customer receipt + HQ alert + unit alert) — awaited so Vercel serverless does not drop mid-flight
  await notifyOrderCreated(order.id);

  return order;
}

export async function createBatchOrders(customerId: string, data: any) {
  const items: any[] = Array.isArray(data.items) ? data.items : [];
  if (items.length === 0) {
    throw AppError.badRequest('At least one suit is required.');
  }

  // 1. Validate payment method / proof once for the entire batch
  const paymentMethod: 'bank_transfer' | 'safepay' =
    data.paymentMethod === 'safepay' ? 'safepay' : 'bank_transfer';

  if (paymentMethod === 'bank_transfer') {
    if (!data.paymentProofUrl) {
      throw AppError.badRequest(
        'Please upload your bank transfer receipt before placing the order.'
      );
    }
    if (!extractOwnedPaymentProofKey(customerId, data.paymentProofUrl)) {
      throw AppError.badRequest(
        'Invalid or unauthorized payment receipt URL. Please re-upload your payment screenshot.'
      );
    }
  }

  // 2. Resolve or create delivery address once for the entire batch
  let address = null;
  if (data.deliveryAddressId) {
    address = await prisma.address.findFirst({
      where: {
        id: data.deliveryAddressId,
        userId: customerId,
        deletedAt: null,
      },
    });
  }

  if (!address && data.customAddress) {
    const cAddr = data.customAddress;
    if (!cAddr.fullName || !cAddr.phone || !cAddr.addressLine1 || !cAddr.city) {
      throw AppError.badRequest(
        'Complete delivery address (Name, Phone, Address, City) is required.'
      );
    }
    address = await prisma.address.create({
      data: {
        userId: customerId,
        fullName: truncateStr(cAddr.fullName, 200) || 'Customer',
        phone: truncateStr(cAddr.phone, 20) || '0000000000',
        addressLine1: truncateStr(cAddr.addressLine1, 255) || '',
        city: truncateStr(cAddr.city, 100) || 'Lahore',
        province: truncateStr(cAddr.province, 100) || 'Punjab',
        landmark: truncateStr(cAddr.landmark, 255),
        country: 'Pakistan',
        isDefault: false,
      },
    });
  }

  if (!address) {
    throw AppError.badRequest(
      'Delivery address is required. Please select a saved address or enter delivery details.'
    );
  }

  // 3. Prepare and persist all suits atomically inside one single Order row
  const { createdOrder, grandTotal, suitCount } = await prisma.$transaction(
    async (tx) => {
      interface PreparedOrder {
        orderNumber: string;
        item: any;
        resolvedProductId?: string;
        productSnapshot: Record<string, unknown>;
        measurementProfileId: string | null;
        measurementSnapshot: Record<string, unknown>;
        styleId: string;
        fullStyleSnapshot: Record<string, unknown>;
        fabricFee: number;
        stitchingFee: number;
        deliveryFee: number;
        addonFee: number;
        discountAmount: number;
        totalAmount: number;
        couponId: string | null;
      }

      const prepared: PreparedOrder[] = [];

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];

        // 3a. Measurement snapshot (saved profile OR ephemeral custom snapshot)
        let measurementProfileId: string | null = null;
        let measurementSnapshot: Record<string, unknown> | null = null;
        if (item.measurementProfileId) {
          const savedProfile = await tx.measurementProfile.findFirst({
            where: {
              id: item.measurementProfileId,
              userId: customerId,
              deletedAt: null,
            },
          });
          if (savedProfile) {
            measurementProfileId = savedProfile.id;
            measurementSnapshot = savedProfile as unknown as Record<
              string,
              unknown
            >;
          }
        }

        if (!measurementSnapshot && item.customMeasurements) {
          const rawM = item.customMeasurements;
          const isCm = rawM.unit === 'cm';
          const parseIn = (...candidates: unknown[]): number | null => {
            for (const c of candidates) {
              if (c === null || c === undefined || c === '') continue;
              const n = typeof c === 'number' ? c : parseFloat(String(c));
              if (!isNaN(n) && n > 0) {
                const inches = isCm ? parseFloat((n / 2.54).toFixed(2)) : n;
                return Math.min(inches, 999);
              }
            }
            return null;
          };
          const rawGala = parseIn(rawM.gala_depth, rawM.galaDepth);
          const boundedGala = rawGala !== null ? Math.min(rawGala, 99) : null;

          const gType =
            item.garmentSubtype ||
            item.stylePreferences?.garmentSubtype ||
            item.garmentType ||
            'full_suit';
          const orderGender =
            item.gender || item.stylePreferences?.gender || 'female';
          const isOnlyCoat =
            gType === 'pant_coat' &&
            item.stylePreferences?.pantCoatPieces === 'only_coat';
          const hasLower =
            gType !== 'waistcoat' &&
            gType !== 'kameez_only' &&
            gType !== 'frock_maxi' &&
            gType !== 'kurta_only' &&
            !isOnlyCoat;

          const catTag =
            gType === 'pant_coat' || gType === 'waistcoat'
              ? '[Category:coat]'
              : gType === 'trouser_only'
                ? '[Category:pant_trouser]'
                : orderGender === 'male'
                  ? '[Category:men_suit]'
                  : '[Category:women_suit]';
          const profileLabel =
            (rawM.profileLabel && String(rawM.profileLabel).trim()) ||
            'Custom Fit Order';

          measurementSnapshot = {
            label: profileLabel,
            notes: `${catTag} [Garment:${gType}]`,
            chest: parseIn(rawM.bust, rawM.chest),
            waist: parseIn(rawM.waist),
            hips: parseIn(rawM.hip, rawM.hips),
            shoulderWidth: parseIn(rawM.shoulder, rawM.shoulderWidth),
            sleeveLength: parseIn(rawM.sleeve_length, rawM.sleeveLength),
            kameezLength: parseIn(rawM.shirt_length, rawM.kameezLength),
            armhole: parseIn(rawM.armhole),
            neckCircumference: parseIn(rawM.neck, rawM.neckCircumference),
            wrist: parseIn(rawM.cuff, rawM.wrist),
            galaDepth: orderGender === 'female' ? boundedGala : null,
            trouserLength: hasLower
              ? parseIn(rawM.trouser_length, rawM.trouserLength)
              : null,
            trouserWaist: hasLower
              ? parseIn(rawM.waist_bottom, rawM.trouserWaist)
              : null,
            ankle: hasLower ? parseIn(rawM.bottom_opening, rawM.ankle) : null,
            seat: hasLower ? parseIn(rawM.hip_bottom, rawM.seat) : null,
            thigh: hasLower ? parseIn(rawM.thigh) : null,
            knee: hasLower ? parseIn(rawM.knee) : null,
            rise: hasLower ? parseIn(rawM.rise) : null,
          };
        }

        if (!measurementSnapshot) {
          throw AppError.badRequest(
            `Suit #${idx + 1} is missing measurements. Please select a profile or enter custom measurements.`
          );
        }

        // 3b. Style Configuration
        let style = null;
        if (item.styleConfigId) {
          style = await tx.styleConfiguration.findFirst({
            where: {
              id: item.styleConfigId,
              userId: customerId,
              deletedAt: null,
            },
          });
        }

        if (!style) {
          const prefs = item.stylePreferences || {};
          const rawReferenceImages = Array.isArray(prefs.referenceImages)
            ? prefs.referenceImages
            : [];

          const verifiedReferenceImages: string[] = [];
          if (rawReferenceImages.length > 0) {
            if (rawReferenceImages.length > MAX_DESIGN_PHOTO_COUNT) {
              throw AppError.badRequest(
                `A maximum of ${MAX_DESIGN_PHOTO_COUNT} design reference photos can be attached per suit.`
              );
            }
            for (const url of rawReferenceImages) {
              if (
                typeof url !== 'string' ||
                !extractOwnedDesignReferenceKey(customerId, url)
              ) {
                throw AppError.badRequest(
                  'Invalid or unauthorized design reference image URL.'
                );
              }
              verifiedReferenceImages.push(url);
            }
          }

          style = await tx.styleConfiguration.create({
            data: {
              userId: customerId,
              label:
                truncateStr(
                  `${prefs.fitType || 'Standard'} ${item.gender === 'male' ? "Men's" : "Women's"} Style`,
                  100
                ) || 'Custom Style',
              garmentType: (item.garmentType || 'full_suit') as GarmentType,
              galaStyle: truncateStr(
                prefs.neckStyle ||
                  prefs.collarStyle ||
                  (item.gender === 'male'
                    ? 'Sherwani Ban Collar'
                    : 'Round Neck with Slit'),
                100
              ),
              sleeveStyle: truncateStr(
                prefs.sleeveStyle ||
                  (item.gender === 'male'
                    ? 'Straight Open Sleeves'
                    : 'Full Sleeve'),
                100
              ),
              trouserStyle: truncateStr(prefs.trouserStyle, 100),
              kameezHemStyle: truncateStr(prefs.damanStyle, 100),
              pocketPreference: truncateStr(prefs.pocketStyle, 50),
              specialInstructions: prefs.specialInstructions || null,
              referenceImages: verifiedReferenceImages,
            },
          });
        }

        // 3c. Product / External Suit + Atomic Stock Check & Decrement
        let productSnapshot: Record<string, unknown> = {};
        let isInHouseStock = false;
        let fabricFee = 0;
        let customStitchingPrices: CustomStitchingPrices = undefined;
        let resolvedProductId: string | undefined = item.productId || undefined;

        let product = null;
        if (resolvedProductId) {
          product = await tx.product.findUnique({
            where: { id: resolvedProductId },
            include: {
              unit: {
                select: {
                  id: true,
                  name: true,
                  location: true,
                  isActive: true,
                },
              },
            },
          });
          if (!product) {
            resolvedProductId = undefined;
          }
        }

        if (!resolvedProductId && item.externalProduct?.sourceUrl) {
          const ext = item.externalProduct;
          const normalizedExtUrl = ext.sourceUrl.split('?')[0].split('#')[0];
          const validFabrics = [
            'cotton',
            'lawn',
            'chiffon',
            'silk',
            'linen',
            'khaddar',
            'karandi',
            'organza',
          ];
          const fabricEnum =
            ext.fabricMaterial &&
            validFabrics.includes(ext.fabricMaterial.toLowerCase())
              ? (ext.fabricMaterial.toLowerCase() as any)
              : undefined;

          let linkedProd = await tx.product.findFirst({
            where: { normalizedUrl: normalizedExtUrl },
            include: {
              unit: {
                select: {
                  id: true,
                  name: true,
                  location: true,
                  isActive: true,
                },
              },
            },
          });

          if (!linkedProd) {
            linkedProd = await tx.product.create({
              data: {
                sourceUrl: ext.sourceUrl,
                normalizedUrl: normalizedExtUrl,
                name: ext.name.substring(0, 500),
                brand: (ext.brand || 'Pakistani Brand').substring(0, 200),
                description:
                  ext.description || 'Imported designer unstitched suit',
                images: Array.isArray(ext.images) ? ext.images : [],
                priceOriginal:
                  ext.priceOriginal !== null && ext.priceOriginal !== undefined
                    ? ext.priceOriginal
                    : undefined,
                currencyOriginal: 'PKR',
                parseSource: 'external_import',
                parsedAt: new Date(),
                createdById: customerId,
                garmentType: (ext.garmentType ||
                  item.garmentType ||
                  'full_suit') as any,
                fabricType: fabricEnum,
              },
              include: {
                unit: {
                  select: {
                    id: true,
                    name: true,
                    location: true,
                    isActive: true,
                  },
                },
              },
            });
          }
          product = linkedProd;
          resolvedProductId = linkedProd.id;
        }

        if (product) {
          isInHouseStock = product.parseSource === 'in_house';
          if (isInHouseStock) {
            await adjustInHouseStock(tx, product.id, -1);
            customStitchingPrices = extractCustomStitchingPrices(
              product.parseMetadata
            );
          }

          const dbPrice = Number(product.priceOriginal || 0);
          const fallbackExtPrice =
            !isInHouseStock && dbPrice <= 0
              ? Number(item.externalProduct?.priceOriginal || 0)
              : 0;
          fabricFee = Math.max(
            0,
            Number.isFinite(dbPrice) && dbPrice > 0 ? dbPrice : fallbackExtPrice
          );

          productSnapshot = {
            id: product.id,
            name: product.name,
            brand: product.brand,
            images: product.images,
            source_url: product.sourceUrl,
            fabricType: product.fabricType,
            priceOriginal: fabricFee > 0 ? fabricFee : null,
            unitId: product.unitId,
            unitName: product.unit?.name ?? null,
            isInHouseStock,
          };
        } else if (item.externalProduct?.sourceUrl) {
          const extPrice = Number(item.externalProduct.priceOriginal || 0);
          fabricFee = Math.max(0, Number.isFinite(extPrice) ? extPrice : 0);
        }

        // 3d. Pricing Calculation (flat PKR 150 delivery charged once on Suit #1)
        const gender = item.gender || item.stylePreferences?.gender || 'female';
        const stitchingTier = item.stitchingTier || 'standard';
        const serviceType: ServiceType =
          item.stylePreferences?.serviceType === 'alteration'
            ? 'alteration'
            : 'stitching';
        const garmentSubtype =
          item.garmentSubtype || item.stylePreferences?.garmentSubtype;
        const stitchMode = 'custom';
        const pantCoatPieces: PantCoatPieceOption | undefined =
          serviceType === 'stitching' &&
          gender === 'male' &&
          garmentSubtype === 'pant_coat'
            ? item.stylePreferences?.pantCoatPieces === 'only_coat'
              ? 'only_coat'
              : item.stylePreferences?.pantCoatPieces === '3_piece'
                ? '3_piece'
                : '2_piece'
            : undefined;
        const waistcoatStyle: WaistcoatStyleOption | undefined =
          serviceType === 'stitching' &&
          gender === 'male' &&
          garmentSubtype === 'waistcoat'
            ? item.stylePreferences?.waistcoatStyle === 'sherwani'
              ? 'sherwani'
              : 'waistcoat'
            : undefined;

        const designAddonFee =
          serviceType === 'alteration'
            ? 0
            : stitchMode === 'custom'
              ? gender === 'female' && garmentSubtype === 'frock_maxi'
                ? calculateFrockAddonFee({
                    neckStyle:
                      item.stylePreferences?.neckStyle ||
                      item.stylePreferences?.collarStyle,
                    sleeveStyle: item.stylePreferences?.sleeveStyle,
                    frockStyle: item.stylePreferences?.frockStyle,
                    damanStyle: item.stylePreferences?.damanStyle,
                    stitchMode,
                  }).total
                : gender === 'female' && garmentSubtype === 'kameez_only'
                  ? calculateWomenOnlyShirtAddonFee({
                      sleeveType: item.stylePreferences?.cuffStyle,
                      sleeveStyle: item.stylePreferences?.sleeveStyle,
                      frontOpening: item.stylePreferences?.frontOpening,
                      stitchMode,
                    }).total
                  : gender === 'female' && garmentSubtype !== 'frock_maxi'
                    ? calculateWomenSuitAddonFee({
                        cuffStyle: item.stylePreferences?.cuffStyle,
                        sleeveStyle: item.stylePreferences?.sleeveStyle,
                        trouserStyle: item.stylePreferences?.trouserStyle,
                        hasTrouser:
                          garmentSubtype !== 'kameez_only' &&
                          garmentSubtype !== 'kurta_only',
                        stitchMode,
                      }).total
                    : gender === 'male' && garmentSubtype === 'pant_coat'
                      ? calculatePantCoatAddonFee({
                          coatStyle: item.stylePreferences?.pantCoatStyle,
                          coatLapel:
                            item.stylePreferences?.pantCoatLapel ||
                            item.stylePreferences?.collarStyle ||
                            item.stylePreferences?.neckStyle,
                          coatPocket:
                            item.stylePreferences?.pantCoatPocket ||
                            item.stylePreferences?.pocketStyle,
                          stitchMode,
                        }).total
                      : gender === 'male' && garmentSubtype === 'waistcoat'
                        ? calculateWaistcoatSherwaniAddonFee({
                            waistcoatStyle,
                            collarStyle:
                              item.stylePreferences?.collarStyle ||
                              item.stylePreferences?.neckStyle,
                            sherwaniStyle: item.stylePreferences?.sherwaniStyle,
                            stitchMode,
                          }).total
                        : gender === 'male'
                          ? calculateMenSuitAddonFee({
                              trouserStyle: item.stylePreferences?.trouserStyle,
                              hasTrouser:
                                garmentSubtype !== 'kameez_only' &&
                                garmentSubtype !== 'kurta_only',
                              stitchMode,
                            }).total
                          : 0
              : 0;

        const basePricing = await calculateTotal(
          item.garmentType,
          address.city,
          item.couponCode,
          customerId,
          stitchingTier,
          gender,
          garmentSubtype,
          fabricFee,
          customStitchingPrices,
          designAddonFee,
          pantCoatPieces,
          waistcoatStyle,
          serviceType
        );

        const itemDeliveryFee = idx === 0 ? basePricing.deliveryFee : 0;
        const itemTotalAmount =
          basePricing.stitchingFee +
          basePricing.fabricFee +
          itemDeliveryFee +
          basePricing.addonFee -
          basePricing.discountAmount;

        const prefs = (item.stylePreferences || {}) as Record<string, any>;
        const fullStyleSnapshot = {
          ...style,
          serviceType,
          gender,
          stitchingTier,
          garmentSubtype,
          stitchMode,
          referenceImages: Array.isArray(style.referenceImages)
            ? style.referenceImages
            : [],
          collarStyle: prefs.collarStyle,
          cuffStyle: prefs.cuffStyle,
          pocketStyle: prefs.pocketStyle,
          chestPocket: prefs.chestPocket,
          sidePocket: prefs.sidePocket,
          shalwarPocket: prefs.shalwarPocket,
          damanStyle: prefs.damanStyle,
          frockStyle: prefs.frockStyle,
          bottomType: prefs.bottomType,
          pantCoatPieces,
          waistcoatStyle,
          sherwaniStyle: prefs.sherwaniStyle,
          frontOpening: prefs.frontOpening,
          pantCoatStyle: prefs.pantCoatStyle,
          pantCoatLapel: prefs.pantCoatLapel,
          pantCoatPocket: prefs.pantCoatPocket,
          pantCoatCuff: prefs.pantCoatCuff,
          pantCoatVent: prefs.pantCoatVent,
          pantCoatTrouserFit: prefs.pantCoatTrouserFit,
          pantCoatTrouserWaist: prefs.pantCoatTrouserWaist,
          pantCoatTrouserPocket: prefs.pantCoatTrouserPocket,
          pantCoatTrouserBottom: prefs.pantCoatTrouserBottom,
          trouserStyle: prefs.trouserStyle,
          neckStyle: prefs.neckStyle,
          sleeveStyle: prefs.sleeveStyle,
          fitType: prefs.fitType,
        };

        prepared.push({
          orderNumber: genOrderNum(isInHouseStock),
          item,
          resolvedProductId,
          productSnapshot,
          measurementProfileId,
          measurementSnapshot,
          styleId: style.id,
          fullStyleSnapshot,
          fabricFee,
          stitchingFee: basePricing.stitchingFee,
          deliveryFee: itemDeliveryFee,
          addonFee: basePricing.addonFee,
          discountAmount: basePricing.discountAmount,
          totalAmount: itemTotalAmount,
          couponId: basePricing.couponId,
        });
      }

      const computedFabricTotal = prepared.reduce(
        (sum, p) => sum + p.fabricFee,
        0
      );
      const computedStitchingTotal = prepared.reduce(
        (sum, p) => sum + p.stitchingFee,
        0
      );
      const computedAddonTotal = prepared.reduce(
        (sum, p) => sum + p.addonFee,
        0
      );
      const computedDiscountTotal = prepared.reduce(
        (sum, p) => sum + p.discountAmount,
        0
      );
      const combinedDeliveryFee = prepared[0]?.deliveryFee ?? 150;
      const computedGrandTotal =
        computedFabricTotal +
        computedStitchingTotal +
        computedAddonTotal +
        combinedDeliveryFee -
        computedDiscountTotal;

      const hasAnyInHouseStock = prepared.some((p) =>
        Boolean(p.productSnapshot?.isInHouseStock)
      );
      const unifiedOrderNumber = genOrderNum(hasAnyInHouseStock);
      const primary = prepared[0];

      const serializedItems = prepared.map((p, idx) => ({
        index: idx + 1,
        title:
          (typeof p.productSnapshot?.name === 'string' &&
            p.productSnapshot.name) ||
          'Custom Tailored Suit',
        brand:
          (typeof p.productSnapshot?.brand === 'string' &&
            p.productSnapshot.brand) ||
          null,
        garmentType: p.item.garmentType,
        garmentSubtype:
          p.item.garmentSubtype ||
          p.item.stylePreferences?.garmentSubtype ||
          p.item.garmentType,
        gender: p.item.gender || p.item.stylePreferences?.gender || 'female',
        serviceType:
          p.fullStyleSnapshot?.serviceType === 'alteration'
            ? 'alteration'
            : 'stitching',
        stitchingTier: p.item.stitchingTier || 'standard',
        productId: p.resolvedProductId ?? null,
        isInHouseStock: Boolean(p.productSnapshot?.isInHouseStock),
        productSnapshot: p.productSnapshot,
        styleSnapshot: p.fullStyleSnapshot,
        measurementSnapshot: p.measurementSnapshot,
        fabricFee: p.fabricFee,
        stitchingFee: p.stitchingFee,
        addonFee: p.addonFee,
        subtotal: p.fabricFee + p.stitchingFee + p.addonFee,
        internalNotes: p.item.internalNotes || null,
      }));

      const combinedInternalNotes = prepared
        .map((p, idx) =>
          p.item.internalNotes?.trim()
            ? `Suit #${idx + 1}: ${p.item.internalNotes.trim()}`
            : null
        )
        .filter(Boolean)
        .join('\n');

      const orderMetadata: Record<string, unknown> = {
        ...(computedFabricTotal > 0
          ? { fabricPrice: computedFabricTotal }
          : {}),
        paymentMethod,
        ...(data.paymentProofUrl
          ? { paymentProofUrl: data.paymentProofUrl }
          : {}),
        suitCount: prepared.length,
        items: serializedItems,
      };

      const created = await tx.order.create({
        data: {
          orderNumber: unifiedOrderNumber,
          customerId,
          productId: primary.resolvedProductId,
          productSnapshot: primary.productSnapshot as any,
          assignedUnitId: null,
          assignedUnitAt: null,
          assignmentReason: null,
          garmentType: primary.item.garmentType,
          measurementProfileId: primary.measurementProfileId,
          measurementSnapshot: primary.measurementSnapshot as any,
          styleConfigId: primary.styleId,
          styleSnapshot: primary.fullStyleSnapshot as any,
          deliveryAddressId: address.id,
          deliveryAddressSnapshot: address as any,
          stitchingFee: computedStitchingTotal,
          deliveryFee: combinedDeliveryFee,
          addonFee: computedAddonTotal,
          discountAmount: computedDiscountTotal,
          totalAmount: computedGrandTotal,
          isCod: false,
          couponId: primary.couponId,
          internalNotes: combinedInternalNotes || null,
          metadata: orderMetadata as any,
          status: 'pending_payment',
        },
      });

      await tx.payment.create({
        data: {
          orderId: created.id,
          customerId,
          amount: computedGrandTotal,
          currency: 'PKR',
          method: paymentMethod,
          status: paymentMethod === 'safepay' ? 'pending' : 'processing',
          gatewayResponse:
            paymentMethod === 'bank_transfer' && data.paymentProofUrl
              ? {
                  proofUrl: data.paymentProofUrl,
                  suitCount: prepared.length,
                }
              : {
                  provider: 'safepay',
                  suitCount: prepared.length,
                },
        },
      });

      return {
        createdOrder: created,
        grandTotal: computedGrandTotal,
        suitCount: prepared.length,
      };
    }
  );

  // 4. Emit realtime event + single Super Admin notification + transactional emails
  await emitOrderEvent(createdOrder.id, 'created', {
    orderNumber: createdOrder.orderNumber,
    suitCount,
  });

  await NotificationsService.notifySuperAdminsNewOrder({
    orderId: createdOrder.id,
    orderNumber:
      suitCount > 1
        ? `${createdOrder.orderNumber} (${suitCount} Suits)`
        : createdOrder.orderNumber,
    customerName: address.fullName || 'Customer',
    totalAmount: Number(grandTotal),
    assignedUnitId: null,
  });

  await notifyOrderCreated(createdOrder.id);

  return {
    ...createdOrder,
    suitCount,
    orders: [createdOrder],
  };
}

export async function getCustomerOrders(
  customerId: string,
  filters: any = {},
  pagination = { page: 1, limit: 10 }
) {
  const page = Number(pagination.page) || 1;
  const limit = Number(pagination.limit) || 10;
  const skip = (page - 1) * limit;

  const where: any = { customerId, deletedAt: null };
  if (filters.status) where.status = filters.status;

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        product: true,
        delivery: true,
      },
    }),
  ]);

  return { total, page, limit, orders };
}

export async function getOrderById(
  orderId: string,
  requesterId: string,
  requesterRole: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      product: true,
      measurementProfile: true,
      styleConfig: true,
      deliveryAddress: true,
      assignedTailor: {
        select: { id: true, firstName: true, lastName: true, phone: true },
      },
      delivery: true,
      statusHistory: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!order || order.deletedAt) {
    throw AppError.notFound('Order not found');
  }

  // Ownership / Access check
  if (requesterRole === 'customer' && order.customerId !== requesterId) {
    throw AppError.forbidden('Access denied');
  }
  if (requesterRole === 'admin') {
    const unit = await prisma.tailoringUnit.findUnique({
      where: { managerId: requesterId },
      select: { id: true },
    });
    const assignedUnits = getOrderAssignedUnitIds(order);
    if (
      !unit ||
      (order.assignedUnitId !== unit.id && !assignedUnits.includes(unit.id))
    ) {
      throw AppError.forbidden('Access denied');
    }
  }
  if (requesterRole === 'tailor') {
    const multiSuits = getOrderSuits(order);
    const assignedViaSuit =
      multiSuits?.some((s) => s.assignedTailorId === requesterId) ?? false;
    if (order.assignedTailorId !== requesterId && !assignedViaSuit) {
      throw AppError.forbidden('Access denied');
    }
  }
  if (requesterRole === 'qc_inspector' && order.qcInspectorId !== requesterId) {
    throw AppError.forbidden('Access denied');
  }

  return order;
}

export async function cancelOrder(
  orderId: string,
  customerId: string,
  reason: string
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== customerId) {
    throw AppError.notFound('Order not found');
  }

  // Only pending orders can be cancelled by customer
  if (!['pending_payment', 'payment_confirmed'].includes(order.status)) {
    throw AppError.badRequest('Order cannot be cancelled at this stage');
  }

  // Enforce 5-hour customer cancellation window from order placement
  const CUSTOMER_CANCEL_WINDOW_MS = 5 * 60 * 60 * 1000;
  if (
    Date.now() - new Date(order.createdAt).getTime() >
    CUSTOMER_CANCEL_WINDOW_MS
  ) {
    throw AppError.badRequest(
      'Orders can only be cancelled within 5 hours of placement. Please contact support for assistance.'
    );
  }

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: reason,
        cancelledById: customerId,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.status,
        toStatus: 'cancelled',
        notes: reason,
        changedById: customerId,
      },
    });

    await restoreOrderInHouseStock(tx, order);

    return updated;
  });

  await emitOrderEvent(orderId, 'cancelled', { reason });

  await notifyOrderCancelled(orderId, reason, 'customer');

  return updatedOrder;
}

export async function submitFeedback(
  orderId: string,
  customerId: string,
  feedbackData: any
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== customerId) {
    throw AppError.notFound('Order not found');
  }

  if (!['dispatched', 'delivered'].includes(order.status)) {
    throw AppError.badRequest(
      'Feedback can only be submitted once your order has been dispatched'
    );
  }

  const existingFeedback = await prisma.orderFeedback.findUnique({
    where: { orderId },
  });
  if (existingFeedback) {
    throw AppError.badRequest('Feedback already submitted for this order');
  }

  const resolvedOverall = Number(
    feedbackData.overallRating ?? feedbackData.rating ?? 5
  );
  const resolvedComment =
    typeof feedbackData.comment === 'string'
      ? feedbackData.comment.trim() || null
      : typeof feedbackData.comments === 'string'
        ? feedbackData.comments.trim() || null
        : null;

  const feedback = await prisma.orderFeedback.create({
    data: {
      orderId,
      customerId,
      tailorId: order.assignedTailorId ?? null,
      overallRating: resolvedOverall,
      fitRating:
        typeof feedbackData.fitRating === 'number'
          ? feedbackData.fitRating
          : resolvedOverall,
      qualityRating:
        typeof feedbackData.qualityRating === 'number'
          ? feedbackData.qualityRating
          : typeof feedbackData.fabricQualityRating === 'number'
            ? feedbackData.fabricQualityRating
            : resolvedOverall,
      deliveryRating:
        typeof feedbackData.deliveryRating === 'number'
          ? feedbackData.deliveryRating
          : null,
      measurementRating:
        typeof feedbackData.measurementRating === 'number'
          ? feedbackData.measurementRating
          : null,
      comment: resolvedComment,
    },
  });

  return feedback;
}

export async function emitOrderEvent(
  orderId: string,
  eventType: string,
  data: any
) {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return;

    const meta = (order.metadata as Record<string, any>) || {};
    meta.lastEvent = {
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
    };

    await supabaseAdmin
      .from('orders')
      .update({ metadata: meta })
      .eq('id', orderId);
  } catch (error: any) {
    logger.error(`Failed to emit order event: ${error.message}`);
  }
}
