import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { validateBody } from '@/lib/utils/validation';
import { prisma } from '@/lib/prisma';

const updateDesignSchema = z.object({
  label: z.string().max(100).optional(),
  galaStyle: z.string().max(100).nullable().optional(),
  sleeveStyle: z.string().max(100).nullable().optional(),
  sleeveHemStyle: z.string().max(100).nullable().optional(),
  kameezHemStyle: z.string().max(100).nullable().optional(),
  sideCutStyle: z.string().max(100).nullable().optional(),
  backStyle: z.string().max(100).nullable().optional(),
  trouserStyle: z.string().max(100).nullable().optional(),
  trouserHemStyle: z.string().max(100).nullable().optional(),
  pocketPreference: z.string().max(50).nullable().optional(),
  liningRequired: z.boolean().optional(),
  liningColor: z.string().max(50).nullable().optional(),
  embroideryOnGala: z.boolean().optional(),
  embroideryOnSleeve: z.boolean().optional(),
  embroideryNotes: z.string().max(1000).nullable().optional(),
  specialInstructions: z.string().max(2000).nullable().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const design = await prisma.styleConfiguration.findFirst({
      where: {
        id,
        userId: user.id,
        deletedAt: null,
      },
    });

    if (!design) {
      throw AppError.notFound('Design preset not found');
    }

    return apiSuccess(design);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const validatedData = await validateBody(request, updateDesignSchema);

    const existing = await prisma.styleConfiguration.findFirst({
      where: {
        id,
        userId: user.id,
        deletedAt: null,
      },
    });

    if (!existing) {
      throw AppError.notFound('Design preset not found');
    }

    const updated = await prisma.styleConfiguration.update({
      where: { id },
      data: {
        ...validatedData,
        updatedAt: new Date(),
      },
    });

    return apiSuccess(updated, 200, {
      message: 'Design preset updated successfully',
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const existing = await prisma.styleConfiguration.findFirst({
      where: {
        id,
        userId: user.id,
        deletedAt: null,
      },
    });

    if (!existing) {
      throw AppError.notFound('Design preset not found');
    }

    await prisma.styleConfiguration.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    return apiSuccess({ id }, 200, {
      message: 'Design preset deleted successfully',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
