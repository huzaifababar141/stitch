import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { prisma } from '@/lib/prisma';
import { detectImageFormat, storeObjectBuffer } from '@/lib/storage/r2';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    const formData = await request.formData();
    const file = formData.get('image') as File | null;

    if (!file) {
      throw AppError.badRequest('No image file provided');
    }

    // Validate size (5MB max)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      throw AppError.badRequest('Image must be less than 5MB');
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(buffer);
    if (!detected) {
      throw AppError.badRequest(
        'Unsupported image format. Please upload JPEG, PNG, or WEBP.'
      );
    }

    const sanitizedUserId = user.id.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!sanitizedUserId) {
      throw AppError.unauthorized('Invalid user context for upload.');
    }

    const r2Key = `profile-images/${sanitizedUserId}/${crypto.randomUUID()}${detected.ext}`;
    const publicUrl = await storeObjectBuffer({
      r2Key,
      buffer,
      contentType: detected.mime,
    });

    // Update user profile in DB
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { profileImageUrl: publicUrl },
    });

    return apiSuccess({ profileImageUrl: updatedUser.profileImageUrl }, 200, {
      message: 'Profile image updated successfully',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
