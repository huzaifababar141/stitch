import { URL } from 'url';
import net from 'net';
import { AppError } from '@/lib/utils/errors';
import { logger } from '@/lib/utils/logger';

export const ALLOWED_DOMAINS: string[] = [
  'khaadi.com',
  'gulahmedshop.com',
  'sapphireonline.pk',
  'sanasafinaz.com',
  'junaidjamshed.com',
  'alkaramstudio.com',
  'mariab.pk',
  'mbasics.pk',
  'limelight.pk',
  'asimjofa.com',
  'baroque.pk',
  'nishatlinen.com',
  'charizma.pk',
  'houseofcharizma.com',
  'crossstitch.pk',
  'zellbury.com',
  'zelbury.com',
  'ethnic.pk',
  'ethnc.com',
  'bonanzasatrangi.com',
  'beechtree.pk',
  'sohaib.pk',
  'edenrobe.com',
  'generation.com.pk',
  'zarashahjahan.com',
  'outfitters.com.pk',
  'breakout.com.pk',
  'cougar.com.pk',
  'lamaretail.com',
  'bareeze.com',
  'kayseria.com',
  'zaha.pk',
  'elan.pk',
  'mushq.pk',
  'warda.com.pk',
  'diners.com.pk',
  'rangrasiya.com.pk',
  'qalamkar.com.pk',
  'hussainrehar.com',
  'khaas.pk',
];

export const BRAND_HOSTNAMES: Record<string, string> = {
  'junaidjamshed.com': 'J. (Junaid Jamshed)',
  'sapphireonline.pk': 'Sapphire',
  'pk.sapphireonline.pk': 'Sapphire',
  'khaadi.com': 'Khaadi',
  'pk.khaadi.com': 'Khaadi',
  'sanasafinaz.com': 'Sana Safinaz',
  'mariab.pk': 'Maria.B',
  'mbasics.pk': 'Maria.B',
  'gulahmedshop.com': 'Gul Ahmed (Ideas)',
  'ideas.com.pk': 'Gul Ahmed (Ideas)',
  'limelight.pk': 'LimeLight',
  'nishatlinen.com': 'Nishat Linen',
  'alkaramstudio.com': 'Alkaram Studio',
  'baroque.pk': 'Baroque',
  'asimjofa.com': 'Asim Jofa',
  'charizma.pk': 'Charizma',
  'houseofcharizma.com': 'Charizma',
  'crossstitch.pk': 'Cross Stitch',
  'zellbury.com': 'Zellbury',
  'zelbury.com': 'Zellbury',
  'ethnic.pk': 'Ethnic',
  'ethnc.com': 'Ethnic',
  'pk.ethnc.com': 'Ethnic',
  'bonanzasatrangi.com': 'Bonanza Satrangi',
  'beechtree.pk': 'Beechtree',
  'edenrobe.com': 'Edenrobe',
  'generation.com.pk': 'Generation',
  'zarashahjahan.com': 'Zara Shahjahan',
  'sohaib.pk': 'Sohaib',
  'outfitters.com.pk': 'Outfitters',
  'breakout.com.pk': 'Breakout',
  'cougar.com.pk': 'Cougar',
  'lamaretail.com': 'LAMA',
  'bareeze.com': 'Bareeze',
  'kayseria.com': 'Kayseria',
  'zaha.pk': 'Zaha',
  'elan.pk': 'Élan',
  'mushq.pk': 'Mushq',
  'warda.com.pk': 'Warda',
  'diners.com.pk': 'Diners',
  'rangrasiya.com.pk': 'Rang Rasiya',
  'qalamkar.com.pk': 'Qalamkar',
  'hussainrehar.com': 'Hussain Rehar',
  'khaas.pk': 'Khaas',
};

export const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
  'Accept-Language': 'en-US,en;q=0.9,ur;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br, zstd',
  'Cache-Control': 'max-age=0',
  'Sec-Ch-Ua':
    '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
  'Sec-Ch-Ua-Mobile': '?0',
  'Sec-Ch-Ua-Platform': '"Windows"',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1',
};

export const JSON_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9,ur;q=0.8',
  'Sec-Ch-Ua':
    '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
  'Sec-Ch-Ua-Mobile': '?0',
  'Sec-Ch-Ua-Platform': '"Windows"',
};

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (
    normalized.startsWith('fe80:') ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd')
  ) {
    return true;
  }
  const v4 = normalized.startsWith('::ffff:')
    ? normalized.slice(7)
    : normalized;
  if (net.isIPv4(v4)) {
    const parts = v4.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export function assertPublicTargetUrl(parsedUrl: URL): void {
  const rawHost = parsedUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    !rawHost ||
    rawHost === 'localhost' ||
    rawHost.endsWith('.localhost') ||
    rawHost.endsWith('.local') ||
    rawHost.endsWith('.internal') ||
    isPrivateOrReservedIp(rawHost)
  ) {
    throw AppError.badRequest('Private or local network URLs are not allowed');
  }
}

export function validateUrl(urlStr: string): URL {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlStr);
  } catch (e) {
    throw AppError.badRequest('Invalid URL format');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw AppError.badRequest('URL must use HTTP or HTTPS protocol');
  }

  assertPublicTargetUrl(parsedUrl);

  const hostname = parsedUrl.hostname.replace(/^www\./, '').toLowerCase();
  const isAllowed = ALLOWED_DOMAINS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
  if (!isAllowed) {
    logger.warn(
      `Domain ${hostname} not in strict allowlist, attempting fallback parse`
    );
  }

  return parsedUrl;
}

export function normalizeUrlString(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    parsed.search = '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return urlStr.split('?')[0].split('#')[0];
  }
}

export function knownBrandFromHostname(hostname: string): string | null {
  const cleanHost = hostname.replace(/^www\./, '').toLowerCase();
  if (BRAND_HOSTNAMES[cleanHost]) {
    return BRAND_HOSTNAMES[cleanHost];
  }
  for (const [domain, brand] of Object.entries(BRAND_HOSTNAMES)) {
    if (cleanHost === domain || cleanHost.endsWith(`.${domain}`)) {
      return brand;
    }
  }
  return null;
}

export function brandFromHostname(hostname: string): string {
  const known = knownBrandFromHostname(hostname);
  if (known) return known;

  // Fallback: capitalize main domain label
  const cleanHost = hostname.replace(/^www\./, '').toLowerCase();
  const firstPart = cleanHost.split('.')[0] || 'Designer Brand';
  return firstPart.charAt(0).toUpperCase() + firstPart.slice(1);
}

export function titleFromSlug(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] || 'unstitched-suit';
  let cleanSlug: string;
  try {
    cleanSlug = decodeURIComponent(last);
  } catch {
    cleanSlug = last;
  }
  cleanSlug = cleanSlug
    .replace(/\.html?$/i, '')
    .replace(/\.php$/i, '')
    .replace(/\.json$/i, '');

  // Preserve hyphenation for garment descriptors like 3-piece, 2-piece, 1-piece, 4-piece, 3-pc
  cleanSlug = cleanSlug.replace(
    /\b(\d+)(?:[-_](?:pieces?|pc)|pc)\b/gi,
    'TOKENPIECE$1'
  );

  const words = cleanSlug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => {
      if (w.startsWith('TOKENPIECE')) {
        const num = w.replace('TOKENPIECE', '');
        return `${num}-Piece`;
      }
      const lower = w.toLowerCase();
      // Keep acronyms like 3pc, 2pc, pc, pk, ss clean
      if (/^\d+pc$/i.test(lower)) {
        return lower.replace('pc', '-Piece');
      }
      if (/^(3|2|1)pc$/i.test(lower)) {
        return lower.toUpperCase();
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    });

  return words.join(' ') || 'Custom Apparel Item';
}
