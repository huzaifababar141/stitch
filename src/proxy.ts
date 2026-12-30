import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  const url = request.nextUrl.pathname;

  // Serve concise Markdown context when AI agents explicitly request text/markdown on the homepage
  const acceptHeader = request.headers.get('accept') || '';
  if (
    url === '/' &&
    acceptHeader.includes('text/markdown') &&
    !acceptHeader.includes('text/html')
  ) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = '/llms.txt';
    const mdResponse = NextResponse.rewrite(rewriteUrl);
    mdResponse.headers.set('Vary', 'Accept');
    return mdResponse;
  }

  // Specific route classification (checked BEFORE touching Supabase Auth so
  // public pages, API routes, and RSC prefetches never trigger burst getUser()
  // calls or refresh-token rotation races).
  const isAdminLogin = url === '/admin/login';
  const isAdminRoute = url.startsWith('/admin') && !isAdminLogin;
  const isCustomerAuthRoute =
    url.startsWith('/login') || url.startsWith('/register');
  const isApiRoute = url.startsWith('/api/');
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';

  const isCrawlerRoute =
    url === '/robots.txt' ||
    url === '/sitemap.xml' ||
    url === '/llms.txt' ||
    url === '/llms-full.txt' ||
    url === '/manifest.webmanifest' ||
    url.startsWith('/.well-known');

  const isPublicRoute =
    url === '/' ||
    isCrawlerRoute ||
    url.startsWith('/reset-password') ||
    url.startsWith('/terms') ||
    url.startsWith('/privacy') ||
    url.startsWith('/pricing') ||
    url.startsWith('/brand-stitching') ||
    url.startsWith('/alterations') ||
    url.startsWith('/cities') ||
    url.startsWith('/stock') ||
    url.startsWith('/help') ||
    url.startsWith('/track') ||
    isAdminLogin;

  // Explicit protected customer paths so unknown URLs return a real HTTP 404 instead of soft-404 redirecting to /login
  const isProtectedCustomerRoute =
    url.startsWith('/dashboard') ||
    url.startsWith('/orders') ||
    url.startsWith('/new-order') ||
    url.startsWith('/measurements') ||
    url.startsWith('/address') ||
    url.startsWith('/payments') ||
    url.startsWith('/reviews') ||
    url.startsWith('/settings') ||
    url.startsWith('/designs');

  const isProtectedRoute =
    !isPublicRoute &&
    !isCustomerAuthRoute &&
    (isAdminRoute || isProtectedCustomerRoute);

  // Never run proxy auth on API routes (each route enforces its own auth via
  // requireAuth / requireAdminActor), RSC prefetches (prevents caching stale
  // 307 -> /login redirects in Next.js Router Cache), or non-auth public pages.
  if (
    isApiRoute ||
    isPrefetch ||
    (!isProtectedRoute && !isCustomerAuthRoute && !isAdminLogin)
  ) {
    const passResponse = NextResponse.next({ request });
    if (url === '/') {
      const existingVary = passResponse.headers.get('Vary');
      passResponse.headers.set(
        'Vary',
        existingVary ? `${existingVary}, Accept` : 'Accept'
      );
    }
    return passResponse;
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Copy any refreshed auth cookies onto redirect responses so session refresh
  // is never dropped mid-redirect (which would cause /dashboard <-> /login loops).
  const redirectWithCookies = (targetUrl: URL) => {
    const res = NextResponse.redirect(targetUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      res.cookies.set(cookie);
    });
    return res;
  };

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((c) => /^sb-[a-z0-9_-]+-auth-token/i.test(c.name));
  const isTransientAuthError =
    Boolean(authError) &&
    (authError?.name === 'AuthRetryableFetchError' ||
      (typeof authError?.status === 'number' &&
        (authError.status >= 500 || authError.status === 429)));

  // 1. Unauthenticated users handling (do NOT bounce logged-in users to /login
  // on a transient Supabase network blip or 429 rate-limit when they hold a cookie)
  if (!user && !(hasSupabaseAuthCookie && isTransientAuthError)) {
    if (isAdminRoute) {
      return redirectWithCookies(
        new URL(`/admin/login?redirect=${encodeURIComponent(url)}`, request.url)
      );
    }
    if (isProtectedRoute) {
      return redirectWithCookies(
        new URL(`/login?redirect=${encodeURIComponent(url)}`, request.url)
      );
    }
  }

  // 2. Authenticated users handling
  if (user) {
    // Routing role comes from server-only app_metadata (authoritative source).
    // The real authorization gate is requireRole() on each /api/admin/* call and
    // the admin layout's DB check; this only drives redirects.
    const role = (user.app_metadata?.role as string) || 'customer';
    const isAdmin = role === 'admin' || role === 'super_admin';

    // If logged-in admin tries to open admin login or customer login, send them to admin dashboard.
    // Never redirect away from /admin/login when an ?error= query param is present so users
    // are never trapped in a redirect loop.
    const hasErrorParam = request.nextUrl.searchParams.has('error');
    if (((isAdminLogin && !hasErrorParam) || isCustomerAuthRoute) && isAdmin) {
      return redirectWithCookies(new URL('/admin/dashboard', request.url));
    }

    // If logged-in customer tries to open customer login/register, send them to customer dashboard
    if (isCustomerAuthRoute && !isAdmin) {
      return redirectWithCookies(new URL('/dashboard', request.url));
    }

    // If logged-in user tries to access admin routes without admin permissions
    if (isAdminRoute && !isAdmin) {
      return redirectWithCookies(
        new URL('/admin/login?error=forbidden', request.url)
      );
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - SEO / AI crawler / manifest routes
     * - static image assets
     */
    '/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|llms\\.txt|llms-full\\.txt|manifest\\.webmanifest|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
