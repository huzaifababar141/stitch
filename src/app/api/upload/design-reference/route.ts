import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import {
  MAX_DESIGN_PHOTO_COUNT,
  uploadCustomerDesignPhoto,
  deleteDesignReferencesForUser,
} from '@/lib/storage/r2';

export async function POST(request: NextRequest) {
  let userId: string | null = null;
  const uploadedUrls: string[] = [];

  try {
    const user = await requireAuth();
    userId = user.id;

    const formData = await request.formData();
    const files: File[] = [];

    for (const f of formData.getAll('files')) {
      if (f instanceof File) files.push(f);
    }

    const singleFile = formData.get('file');
    if (singleFile instanceof File && !files.includes(singleFile)) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      throw AppError.badRequest('No design photo was provided for upload.');
    }

    if (files.length > MAX_DESIGN_PHOTO_COUNT) {
      throw AppError.badRequest(
        `You can upload a maximum of ${MAX_DESIGN_PHOTO_COUNT} design photos.`
      );
    }

    for (const file of files) {
      const url = await uploadCustomerDesignPhoto(user.id, file);
      uploadedUrls.push(url);
    }

    return apiSuccess({ urls: uploadedUrls }, 201);
  } catch (error) {
    // If multi-file upload failed partway through, roll back any files written in this request
    if (userId && uploadedUrls.length > 0) {
      await deleteDesignReferencesForUser(userId, uploadedUrls).catch(() => {});
    }
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw AppError.badRequest('Invalid JSON body');
    }

    const rawUrls = (body as { urls?: unknown })?.urls;
    if (!Array.isArray(rawUrls) || rawUrls.length === 0) {
      return apiSuccess({ deletedCount: 0 });
    }

    const safeUrls = rawUrls
      .filter((u): u is string => typeof u === 'string' && u.length > 0)
      .slice(0, MAX_DESIGN_PHOTO_COUNT * 2);

    const deletedCount = await deleteDesignReferencesForUser(user.id, safeUrls);

    return apiSuccess({ deletedCount });
  } catch (error) {
    return handleApiError(error);
  }
}
