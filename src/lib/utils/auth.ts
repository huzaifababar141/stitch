import { NextRequest } from 'next/server';
import { createClient } from '../supabase/server';
import { supabaseAdmin } from '../supabase/admin';
import { prisma } from '../prisma';
import { AppError } from './errors';
import { AuthUser, FullUser } from '../types';

export async function getAuthUser(): Promise<AuthUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user as AuthUser;
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) throw AppError.unauthorized();
  return user;
}

/**
 * Resolves the authoritative role for an authenticated user from server-only
 * `app_metadata.role` with a fallback to the `public.users` database row.
 * Never reads user-editable `user_metadata.role`.
 */
export async function resolveUserRole(user: AuthUser): Promise<string> {
  const metaRole = (user as any).app_metadata?.role as string | undefined;
  if (metaRole) return metaRole;

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { role: true },
    });
    if (dbUser?.role) return dbUser.role;
  } catch (e) {
    console.error('Error querying role from DB:', e);
  }

  return 'customer';
}

export async function requireRole(
  ...args: string[] | [string[]]
): Promise<AuthUser> {
  // Accept both requireRole('admin', 'tailor') and requireRole(['admin', 'tailor'])
  const roles: string[] = Array.isArray(args[0]) ? args[0] : (args as string[]);
  const user = await requireAuth();

  let userRole = await resolveUserRole(user);

  // If app_metadata didn't grant access, re-verify against the DB row
  // so a legitimate staff member whose app_metadata hasn't been backfilled
  // yet is never locked out.
  if (!roles.includes(userRole) && userRole !== 'super_admin') {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { role: true },
      });
      if (dbUser?.role) {
        userRole = dbUser.role;
      }
    } catch (e) {
      console.error('Error querying role from DB:', e);
    }
  }

  if (!roles.includes(userRole) && userRole !== 'super_admin') {
    throw AppError.forbidden(
      `Access restricted to: ${roles.join(', ')}. Your role is: ${userRole}`
    );
  }
  return user;
}

export async function getFullUser(userId: string): Promise<FullUser | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user;
}

export interface AdminUnitInfo {
  id: string;
  name: string;
  location: string;
  city: string;
  maxDailyCapacity: number;
  hasStockAccess: boolean;
  isActive: boolean;
}

export interface AdminActor {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'super_admin';
  isSuperAdmin: boolean;
  unit: AdminUnitInfo | null;
}

/**
 * Resolves the authenticated admin or super_admin together with their assigned
 * TailoringUnit (for unit admins). Centralizes RBAC + unit scoping in one place.
 */
export async function requireAdminActor(): Promise<AdminActor> {
  const authUser = await requireRole('admin', 'super_admin');

  let dbUser: {
    id: string;
    email: string | null;
    firstName: string;
    lastName: string | null;
    role: string;
    isActive: boolean;
    isBlocked: boolean;
    managedUnit: AdminUnitInfo | null;
  } | null = null;

  try {
    dbUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        isBlocked: true,
        managedUnit: {
          select: {
            id: true,
            name: true,
            location: true,
            city: true,
            maxDailyCapacity: true,
            hasStockAccess: true,
            isActive: true,
          },
        },
      },
    });
  } catch (prismaErr) {
    // Graceful HTTPS fallback via Supabase service-role client so transient
    // PostgreSQL pooler/network errors on serverless never lock out valid admins.
    console.error(
      'requireAdminActor Prisma lookup failed, falling back to Supabase REST:',
      prismaErr
    );
    try {
      const sbClient = process.env.SUPABASE_SERVICE_ROLE_KEY
        ? supabaseAdmin
        : await createClient();
      const { data: uRow } = await sbClient
        .from('users')
        .select('id, email, first_name, last_name, role, is_active, is_blocked')
        .eq('id', authUser.id)
        .maybeSingle();

      if (uRow) {
        let managedUnit: AdminUnitInfo | null = null;
        if (uRow.role === 'admin') {
          const { data: unitRow } = await sbClient
            .from('tailoring_units')
            .select(
              'id, name, location, city, max_daily_capacity, has_stock_access, is_active'
            )
            .eq('manager_id', authUser.id)
            .maybeSingle();

          if (unitRow) {
            managedUnit = {
              id: unitRow.id,
              name: unitRow.name,
              location: unitRow.location,
              city: unitRow.city,
              maxDailyCapacity: unitRow.max_daily_capacity,
              hasStockAccess: unitRow.has_stock_access,
              isActive: unitRow.is_active,
            };
          }
        }

        dbUser = {
          id: uRow.id,
          email: uRow.email,
          firstName: uRow.first_name || '',
          lastName: uRow.last_name || null,
          role: uRow.role,
          isActive: uRow.is_active ?? true,
          isBlocked: uRow.is_blocked ?? false,
          managedUnit,
        };
      }
    } catch (sbErr) {
      console.error('requireAdminActor Supabase fallback failed:', sbErr);
    }
  }

  if (dbUser && (!dbUser.isActive || dbUser.isBlocked)) {
    throw AppError.forbidden(
      'Your administrator account is inactive or blocked.'
    );
  }

  const resolvedRole =
    dbUser?.role === 'super_admin' ||
    (authUser as any).app_metadata?.role === 'super_admin'
      ? 'super_admin'
      : 'admin';

  const firstName =
    dbUser?.firstName || (authUser.user_metadata?.first_name as string) || '';
  const lastName =
    dbUser?.lastName || (authUser.user_metadata?.last_name as string) || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Administrator';

  return {
    id: authUser.id,
    email: dbUser?.email || authUser.email || '',
    fullName,
    role: resolvedRole,
    isSuperAdmin: resolvedRole === 'super_admin',
    unit: resolvedRole === 'super_admin' ? null : (dbUser?.managedUnit ?? null),
  };
}

export async function requireSuperAdmin(): Promise<AdminActor> {
  const actor = await requireAdminActor();
  if (!actor.isSuperAdmin) {
    throw AppError.forbidden('This action is restricted to Super Admin only.');
  }
  return actor;
}

/**
 * Restricts tailor (darzi) management and suit-to-tailor assignment strictly
 * to Unit Admins managing their own TailoringUnit. Headquarter (Super Admin)
 * delegates orders to units rather than managing individual tailors.
 */
export async function requireUnitAdmin(): Promise<
  AdminActor & { unit: AdminUnitInfo }
> {
  const actor = await requireAdminActor();
  if (actor.isSuperAdmin) {
    throw AppError.forbidden(
      'Tailor management is handled inside each Tailoring Unit portal, not at Headquarter.'
    );
  }
  if (!actor.unit) {
    throw AppError.forbidden('No tailoring unit is linked to your account.');
  }
  return actor as AdminActor & { unit: AdminUnitInfo };
}
