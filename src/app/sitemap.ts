import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';
import {
  SERVED_CITIES,
  SUPPORTED_BRANDS,
  absoluteUrl,
} from '@/lib/seo/constants';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: absoluteUrl('/pricing'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/brand-stitching'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/alterations'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/cities'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/stock'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...SUPPORTED_BRANDS.map((brand) => ({
      url: absoluteUrl(`/brand-stitching/${brand.slug}`),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),
    ...SERVED_CITIES.map((city) => ({
      url: absoluteUrl(`/cities/${city.slug}`),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    {
      url: absoluteUrl('/help'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: absoluteUrl('/track'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: absoluteUrl('/terms'),
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: absoluteUrl('/privacy'),
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  // Dynamically include approved in-house stock articles without failing offline builds
  try {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        approvalStatus: 'approved',
        parseSource: 'in_house',
      },
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 500,
    });

    const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
      url: absoluteUrl(`/stock/${product.id}`),
      lastModified: product.updatedAt || now,
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
