import { NextRequest } from 'next/server';
import { requireAdminActor } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import path from 'path';
import crypto from 'crypto';
import { isR2Configured, storeObjectBuffer } from '@/lib/storage/r2';

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAdminActor();
    if (!actor.isSuperAdmin && (!actor.unit || !actor.unit.hasStockAccess)) {
      throw AppError.forbidden(
        'Stock image uploads require Super Admin or a unit with Stock Access enabled.'
      );
    }

    const formData = await request.formData();
    const files: File[] = [];

    const allFiles = formData.getAll('files');
    if (allFiles.length > 0) {
      for (const f of allFiles) {
        if (f instanceof File) files.push(f);
      }
    }

    const singleFile = formData.get('file');
    if (singleFile instanceof File && !files.includes(singleFile)) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      throw AppError.badRequest('No image files were provided for upload.');
    }

    const uploadedUrls: string[] = [];
    const MAX_SIZE = 15 * 1024 * 1024; // 15MB limit per stock image

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        throw AppError.badRequest(
          `File "${file.name}" is not a valid image format.`
        );
      }

      if (file.size > MAX_SIZE) {
        throw AppError.badRequest(
          `File "${file.name}" exceeds the 15MB file size limit.`
        );
      }

      const ext = path.extname(file.name) || '.jpg';
      const safeName = `stock_${Date.now()}_${crypto.randomUUID().slice(0, 8)}${ext}`;
      const r2Key = `stock/${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const url = await storeObjectBuffer({
        r2Key,
        buffer,
        contentType: file.type || 'image/jpeg',
      });
      uploadedUrls.push(url);
    }

    return apiSuccess({ urls: uploadedUrls }, 201, {
      message: `Successfully uploaded ${uploadedUrls.length} image(s) to ${
        isR2Configured ? 'Cloudflare R2 CDN' : 'local storage'
      }.`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
