import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { AppError } from '@/lib/utils/errors';

const r2AccountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
const r2AccessKey = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
const r2SecretKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
const r2BucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME || 'suidhagaa-stock';
export const r2PublicUrl =
  process.env.CLOUDFLARE_R2_PUBLIC_URL?.replace(/\/$/, '') ||
  'https://pub-d1f02cdddbd841058f6213d44986fe04.r2.dev';

export const isR2Configured = Boolean(
  r2AccountId && r2AccessKey && r2SecretKey
);

const s3Client = isR2Configured
  ? new S3Client({
      region: 'auto',
      endpoint: `https://${r2AccountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: r2AccessKey!,
        secretAccessKey: r2SecretKey!,
      },
    })
  : null;

export const MAX_DESIGN_PHOTO_COUNT = 4;
export const MAX_DESIGN_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB per image

export function detectImageFormat(buffer: Buffer): {
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
  ext: '.jpg' | '.png' | '.webp';
} | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }

  return null;
}

export async function storeObjectBuffer(params: {
  r2Key: string;
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  const { r2Key, buffer, contentType } = params;

  if (isR2Configured && s3Client) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: r2BucketName,
        Key: r2Key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
    return `${r2PublicUrl}/${r2Key}`;
  }

  if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
    throw AppError.internal(
      'Cloudflare R2 storage is not configured. Set CLOUDFLARE_R2_ACCOUNT_ID, CLOUDFLARE_R2_ACCESS_KEY_ID, and CLOUDFLARE_R2_SECRET_ACCESS_KEY.'
    );
  }

  const segments = r2Key.split('/').filter(Boolean);
  const fileName = segments.pop()!;
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', ...segments);
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, fileName), buffer);

  return `/uploads/${r2Key}`;
}

export async function uploadCustomerDesignPhoto(
  userId: string,
  file: File
): Promise<string> {
  const sanitizedUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!sanitizedUserId) {
    throw AppError.unauthorized('Invalid user context for upload.');
  }

  if (file.size <= 0) {
    throw AppError.badRequest(`File "${file.name}" is empty.`);
  }

  if (file.size > MAX_DESIGN_PHOTO_BYTES) {
    throw AppError.badRequest(
      `Photo "${file.name}" exceeds the 2 MB size limit.`
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageFormat(buffer);
  if (!detected) {
    throw AppError.badRequest(
      `File "${file.name}" must be a valid JPG, PNG, or WebP image.`
    );
  }

  const safeName = `design_${Date.now()}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}${detected.ext}`;
  const r2Key = `design-references/${sanitizedUserId}/${safeName}`;

  return storeObjectBuffer({
    r2Key,
    buffer,
    contentType: detected.mime,
  });
}

export function extractOwnedDesignReferenceKey(
  userId: string,
  url: string,
  customPublicUrl: string = r2PublicUrl
): { key: string; isLocalFallback: boolean } | null {
  const sanitizedUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!sanitizedUserId || typeof url !== 'string') return null;

  const normalizedPublic = customPublicUrl.replace(/\/$/, '');
  const r2Prefix = `${normalizedPublic}/`;
  const localPrefix = '/uploads/';

  let key = '';
  let isLocalFallback = false;

  if (url.startsWith(r2Prefix)) {
    key = url.slice(r2Prefix.length);
  } else if (url.startsWith(localPrefix)) {
    key = url.slice(localPrefix.length);
    isLocalFallback = true;
  } else {
    return null;
  }

  if (key.includes('..')) return null;

  const expectedPrefix = `design-references/${sanitizedUserId}/`;
  if (!key.startsWith(expectedPrefix)) return null;

  const fileName = key.slice(expectedPrefix.length);
  if (!/^design_\d+_[a-f0-9]{8,32}\.(jpg|png|webp)$/.test(fileName)) {
    return null;
  }

  return { key, isLocalFallback };
}

export function extractOwnedPaymentProofKey(
  userId: string,
  url: string,
  customPublicUrl: string = r2PublicUrl
): { key: string; isLocalFallback: boolean } | null {
  const sanitizedUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!sanitizedUserId || typeof url !== 'string') return null;

  const normalizedPublic = customPublicUrl.replace(/\/$/, '');
  const r2Prefix = `${normalizedPublic}/`;
  const localPrefix = '/uploads/';

  let key = '';
  let isLocalFallback = false;

  if (url.startsWith(r2Prefix)) {
    key = url.slice(r2Prefix.length);
  } else if (url.startsWith(localPrefix)) {
    key = url.slice(localPrefix.length);
    isLocalFallback = true;
  } else {
    return null;
  }

  if (key.includes('..')) return null;

  const expectedPrefix = `payment-proofs/${sanitizedUserId}/`;
  if (!key.startsWith(expectedPrefix)) return null;

  const fileName = key.slice(expectedPrefix.length);
  if (!/^\d+_[a-f0-9-]{8,36}\.(jpg|png|webp)$/i.test(fileName)) {
    return null;
  }

  return { key, isLocalFallback };
}

export async function deleteDesignReferencesForUser(
  userId: string,
  urls: string[]
): Promise<number> {
  let deletedCount = 0;
  const uniqueUrls = Array.from(new Set(urls));

  await Promise.all(
    uniqueUrls.map(async (url) => {
      const parsed = extractOwnedDesignReferenceKey(userId, url);
      if (!parsed) return;

      try {
        if (!parsed.isLocalFallback && isR2Configured && s3Client) {
          await s3Client.send(
            new DeleteObjectCommand({
              Bucket: r2BucketName,
              Key: parsed.key,
            })
          );
          deletedCount += 1;
        } else if (parsed.isLocalFallback) {
          const localPath = path.join(
            process.cwd(),
            'public',
            'uploads',
            ...parsed.key.split('/')
          );
          await fs.unlink(localPath).catch(() => {});
          deletedCount += 1;
        }
      } catch (err) {
        console.error(
          `[R2 Cleanup] Failed to delete staged design reference ${parsed.key}:`,
          err
        );
      }
    })
  );

  return deletedCount;
}
