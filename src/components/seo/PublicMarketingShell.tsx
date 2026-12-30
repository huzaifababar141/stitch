import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, MapPin } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import {
  SOCIAL_LINKS,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '@/lib/constants/contact';

interface BreadcrumbItem {
  name: string;
  href?: string;
}

interface PublicMarketingShellProps {
  children: React.ReactNode;
  breadcrumbs?: ReadonlyArray<BreadcrumbItem>;
}

export function PublicMarketingShell({
  children,
  breadcrumbs,
}: PublicMarketingShellProps) {
  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FDF6EF] text-[#24050C] font-sans flex flex-col selection:bg-[#720625]/15 selection:text-[#720625]">
      {/* Header */}
      <header className="sticky top-0 z-30 w-full bg-[#FDF6EF]/95 backdrop-blur-md border-b border-[#EFE3D7]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 min-w-0">
          <BrandLogo
            size="md"
            theme="light"
            subtitle="you link it, we stitch it"
            href="/"
            className="shrink-0"
          />

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#4D342C]"
          >
            <Link href="/" className="hover:text-[#720625] transition-colors">
              Home
            </Link>
            <Link
              href="/pricing"
              className="hover:text-[#720625] transition-colors"
            >
              Rates
            </Link>
            <Link
              href="/brand-stitching"
              className="hover:text-[#720625] transition-colors"
            >
              Brands
            </Link>
            <Link
              href="/alterations"
              className="hover:text-[#720625] transition-colors"
            >
              Alterations
            </Link>
            <Link
              href="/cities"
              className="hover:text-[#720625] transition-colors"
            >
              Cities
            </Link>
            <Link
              href="/stock"
              className="hover:text-[#720625] transition-colors"
            >
              Stock
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/track"
              className="hidden sm:inline-flex items-center rounded-full bg-white/90 hover:bg-white border border-[#E5D3C2] text-[#3B0610] hover:text-[#720625] px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Track Order
            </Link>
            <Link
              href="/new-order"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-4 py-2 text-xs font-medium tracking-wide transition-colors shadow-xs whitespace-nowrap"
            >
              <span>Start Order</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="max-w-[1160px] w-full mx-auto px-4 sm:px-8 pt-5 pb-1"
        >
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#6E5C57]">
            {breadcrumbs.map((crumb, idx) => (
              <li key={crumb.name} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronRight
                    className="w-3.5 h-3.5 text-[#C9B6A4]"
                    aria-hidden="true"
                  />
                )}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-[#720625] transition-colors"
                  >
                    {crumb.name}
                  </Link>
                ) : (
                  <span className="font-semibold text-[#3E0510]">
                    {crumb.name}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full">{children}</main>

      {/* Footer */}
      <footer className="w-full bg-[#FAF2EA] border-t border-[#EBDCD0] mt-12">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 py-9">
            <div className="md:col-span-4 space-y-3">
              <BrandLogo
                variant="text"
                size="md"
                theme="light"
                subtitle="you link it, we stitch it"
                href="/"
              />
              <p className="text-xs text-[#5C4A46] leading-relaxed max-w-xs">
                Online bespoke tailoring and unstitched brand stitching across
                Pakistan. Transparent PKR rates, custom fit, live 4-stage
                tracking.
              </p>
              <div className="flex items-center gap-3 text-xs text-[#4D342C] pt-1">
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#720625]"
                >
                  Instagram
                </a>
                <span aria-hidden="true">&middot;</span>
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#720625]"
                >
                  Facebook
                </a>
                <span aria-hidden="true">&middot;</span>
                <a
                  href={SOCIAL_LINKS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#720625]"
                >
                  TikTok
                </a>
              </div>
            </div>

            <div className="md:col-span-4 grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7B575E]">
                  Tailoring
                </h3>
                <ul className="space-y-2 text-xs text-[#4D342C]">
                  <li>
                    <Link href="/pricing" className="hover:text-[#720625]">
                      Stitching Rates
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/brand-stitching"
                      className="hover:text-[#720625]"
                    >
                      Brand Stitching
                    </Link>
                  </li>
                  <li>
                    <Link href="/alterations" className="hover:text-[#720625]">
                      Alterations
                    </Link>
                  </li>
                  <li>
                    <Link href="/cities" className="hover:text-[#720625]">
                      Cities We Serve
                    </Link>
                  </li>
                  <li>
                    <Link href="/stock" className="hover:text-[#720625]">
                      Unstitched Stock
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7B575E]">
                  Account
                </h3>
                <ul className="space-y-2 text-xs text-[#4D342C]">
                  <li>
                    <Link href="/new-order" className="hover:text-[#720625]">
                      Start Order
                    </Link>
                  </li>
                  <li>
                    <Link href="/track" className="hover:text-[#720625]">
                      Track Order
                    </Link>
                  </li>
                  <li>
                    <Link href="/help" className="hover:text-[#720625]">
                      Help &amp; FAQs
                    </Link>
                  </li>
                  <li>
                    <Link href="/login" className="hover:text-[#720625]">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className="hover:text-[#720625]">
                      Create Account
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="md:col-span-4 space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7B575E]">
                Support
              </h3>
              <ul className="space-y-2 text-xs text-[#4D342C]">
                <li>
                  <a
                    href={SUPPORT_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#720625] font-medium"
                  >
                    WhatsApp: {SUPPORT_PHONE_DISPLAY}
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:support@suidhagaa.com"
                    className="hover:text-[#720625]"
                  >
                    support@suidhagaa.com
                  </a>
                </li>
                <li className="flex items-start gap-1.5 pt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#720625] shrink-0 mt-0.5" />
                  <span>Allama Iqbal Town, Lahore, Pakistan</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#E5D5C6] py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#766361]">
            <p>
              &copy; {new Date().getFullYear()} Sui Dhagaa. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <Link href="/terms" className="hover:text-[#720625]">
                Terms of Service
              </Link>
              <span aria-hidden="true">&middot;</span>
              <Link href="/privacy" className="hover:text-[#720625]">
                Privacy Policy
              </Link>
              <span aria-hidden="true">&middot;</span>
              <Link href="/llms.txt" className="hover:text-[#720625]">
                llms.txt
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
