import type { Metadata } from 'next';
import React from 'react';
import { prisma } from '@/lib/prisma';
import { JsonLd } from '@/components/seo/JsonLd';
import { BRAND_IDENTITY, absoluteUrl } from '@/lib/seo/constants';
import { buildStockProductJsonLd } from '@/lib/seo/structured-data';

async function fetchPublicProduct(id: string) {
  try {
    return await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        brand: true,
        description: true,
        images: true,
        priceOriginal: true,
        isActive: true,
        approvalStatus: true,
        parseMetadata: true,
      },
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await fetchPublicProduct(id);

  if (!product || !product.isActive || product.approvalStatus !== 'approved') {
    return {
      title: 'Unstitched Suit',
      robots: { index: false, follow: false },
    };
  }

  const title = `${product.name || 'Unstitched Suit'} — Custom Stitching`;
  const description =
    product.description?.slice(0, 155) ||
    `Order ${product.name || 'this unstitched outfit'} with custom bespoke tailoring and doorstep delivery across Pakistan from Sui Dhagaa.`;
  const images = Array.isArray(product.images)
    ? product.images.filter((i): i is string => typeof i === 'string')
    : [];
  const ogImage = images[0] || absoluteUrl(BRAND_IDENTITY.ogImagePath);

  return {
    title,
    description,
    alternates: { canonical: `/stock/${product.id}` },
    openGraph: {
      title: `${title} | Sui Dhagaa`,
      description,
      url: absoluteUrl(`/stock/${product.id}`),
      images: [
        { url: ogImage, alt: product.name || 'Sui Dhagaa Stock Article' },
      ],
    },
  };
}

export default async function StockDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await fetchPublicProduct(id);

  const shouldEmitJsonLd =
    product && product.isActive && product.approvalStatus === 'approved';
  const meta = (product?.parseMetadata as Record<string, unknown> | null) || {};
  const inStock = meta.inStock !== false;

  return (
    <>
      {shouldEmitJsonLd && (
        <JsonLd
          data={buildStockProductJsonLd({
            id: product.id,
            name: product.name,
            brand: product.brand,
            description: product.description,
            images: product.images,
            priceOriginal: product.priceOriginal
              ? Number(product.priceOriginal)
              : 0,
            inStock,
          })}
        />
      )}
      {children}
    </>
  );
}
