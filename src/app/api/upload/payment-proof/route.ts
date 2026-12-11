import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { AppError, handleApiError } from '@/lib/utils/errors';
import { detectImageFormat, storeObjectBuffer } from '@/lib/storage/r2';

const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw AppError.badRequest('No payment receipt file was provided.');
    }
    if (file.size <= 0) {
      throw AppError.badRequest('Uploaded receipt file is empty.');
    }
    if (file.size > MAX_PROOF_BYTES) {
      throw AppError.badRequest('Receipt image exceeds the 5MB limit.');
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(buffer);
    if (!detected) {
      throw AppError.badRequest(
        'Unsupported file format. Please upload a JPEG, PNG, or WEBP screenshot.'
      );
    }

    const safeUserId = user.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const r2Key = `payment-proofs/${safeUserId}/${Date.now()}_${crypto.randomUUID().slice(0, 8)}${detected.ext}`;
    const url = await storeObjectBuffer({
      r2Key,
      buffer,
      contentType: detected.mime,
    });

    return apiSuccess({ url }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
