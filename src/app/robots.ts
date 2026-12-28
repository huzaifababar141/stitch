import type { MetadataRoute } from 'next';
import { getCanonicalSiteUrl } from '@/lib/seo/constants';

const DISALLOWED_PATHS = [
  '/admin/',
  '/admin',
  '/api/',
  '/dashboard',
  '/orders',
  '/measurements',
  '/address',
  '/payments',
  '/settings',
  '/designs',
  '/reset-password',
];

const AI_AND_SEARCH_BOTS = [
  'Googlebot',
  'Bingbot',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getCanonicalSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
      ...AI_AND_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: DISALLOWED_PATHS,
      })),
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
