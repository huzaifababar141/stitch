import { describe, it, expect } from '@jest/globals';
import {
  detectImageFormat,
  extractOwnedDesignReferenceKey,
  uploadCustomerDesignPhoto,
  MAX_DESIGN_PHOTO_BYTES,
  MAX_DESIGN_PHOTO_COUNT,
} from '@/lib/storage/r2';
import { createOrderSchema } from '@/lib/validations/orders';

describe('Customer Design Reference Storage & Validation', () => {
  const userId = '550e8400-e29b-41d4-a716-446655440000';
  const cdnBase = 'https://pub-example.r2.dev';

  it('detects JPEG, PNG, and WebP magic bytes and rejects non-image payloads', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    const webp = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from('WEBP', 'ascii'),
    ]);
    const disguisedSvg = Buffer.from('<svg onload="alert(1)"></svg>', 'utf8');

    expect(detectImageFormat(jpeg)).toEqual({
      mime: 'image/jpeg',
      ext: '.jpg',
    });
    expect(detectImageFormat(png)).toEqual({
      mime: 'image/png',
      ext: '.png',
    });
    expect(detectImageFormat(webp)).toEqual({
      mime: 'image/webp',
      ext: '.webp',
    });
    expect(detectImageFormat(disguisedSvg)).toBeNull();
    expect(detectImageFormat(Buffer.alloc(0))).toBeNull();
  });

  it('enforces strict user ownership and filename pattern on R2 and fallback keys', () => {
    const validR2Url = `${cdnBase}/design-references/${userId}/design_1700000000000_a1b2c3d4e5f6.jpg`;
    const validLocalUrl = `/uploads/design-references/${userId}/design_1700000000000_a1b2c3d4e5f6.webp`;

    expect(extractOwnedDesignReferenceKey(userId, validR2Url, cdnBase)).toEqual(
      {
        key: `design-references/${userId}/design_1700000000000_a1b2c3d4e5f6.jpg`,
        isLocalFallback: false,
      }
    );
    expect(
      extractOwnedDesignReferenceKey(userId, validLocalUrl, cdnBase)
    ).toEqual({
      key: `design-references/${userId}/design_1700000000000_a1b2c3d4e5f6.webp`,
      isLocalFallback: true,
    });

    // Reject another user's photo
    expect(
      extractOwnedDesignReferenceKey('other-user-id', validR2Url, cdnBase)
    ).toBeNull();

    // Reject stock asset deletion attempt
    expect(
      extractOwnedDesignReferenceKey(
        userId,
        `${cdnBase}/stock/stock_1700000000_12345678.jpg`,
        cdnBase
      )
    ).toBeNull();

    // Reject path traversal and arbitrary external URLs
    expect(
      extractOwnedDesignReferenceKey(
        userId,
        `${cdnBase}/design-references/${userId}/../stock/a.jpg`,
        cdnBase
      )
    ).toBeNull();
    expect(
      extractOwnedDesignReferenceKey(
        userId,
        'https://evil.example.com/design-references/' +
          userId +
          '/design_1700000000000_a1b2c3d4e5f6.jpg',
        cdnBase
      )
    ).toBeNull();
  });

  it('rejects files over 2 MB or disguised non-image files before touching storage', async () => {
    const oversizedBytes = new Uint8Array(MAX_DESIGN_PHOTO_BYTES + 1);
    oversizedBytes.set([0xff, 0xd8, 0xff], 0);
    const oversizedFile = new File([oversizedBytes], 'huge.jpg', {
      type: 'image/jpeg',
    });

    await expect(
      uploadCustomerDesignPhoto(userId, oversizedFile)
    ).rejects.toThrow(/2 MB/i);

    const fakeJpg = new File(
      [Buffer.from('<html>not an image</html>')],
      'fake.jpg',
      { type: 'image/jpeg' }
    );
    await expect(uploadCustomerDesignPhoto(userId, fakeJpg)).rejects.toThrow(
      /valid JPG, PNG, or WebP/i
    );
  });

  it('validates max 4 referenceImages in createOrderSchema', () => {
    const sampleUrl = `${cdnBase}/design-references/${userId}/design_1700000000000_a1b2c3d4e5f6.jpg`;

    expect(() =>
      createOrderSchema.parse({
        stylePreferences: {
          stitchMode: 'same_as_image',
          referenceImages: Array(MAX_DESIGN_PHOTO_COUNT).fill(sampleUrl),
        },
      })
    ).not.toThrow();

    expect(() =>
      createOrderSchema.parse({
        stylePreferences: {
          stitchMode: 'same_as_image',
          referenceImages: Array(MAX_DESIGN_PHOTO_COUNT + 1).fill(sampleUrl),
        },
      })
    ).toThrow();
  });
});
