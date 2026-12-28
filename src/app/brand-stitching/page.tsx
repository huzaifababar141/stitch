import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ExternalLink, Link2 } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { PricingRatesTable } from '@/components/seo/PricingRatesTable';
import { PublicMarketingShell } from '@/components/seo/PublicMarketingShell';
import { SUPPORTED_BRANDS } from '@/lib/seo/constants';
import { buildBreadcrumbNode, buildFaqNode } from '@/lib/seo/structured-data';
import { EXTENDED_SEO_FAQS } from '@/lib/seo/constants';

export const metadata: Metadata = {
  title: 'Unstitched Brand Link Stitching Service Pakistan',
  description:
    'Paste any unstitched clothing link from Sapphire, Khaadi, Limelight, Maria.B, Nishat Linen, Gul Ahmed, J., Sana Safinaz, Baroque, Zellbury, Ethnic or Beechtree for bespoke stitching delivered across Pakistan.',
  alternates: { canonical: '/brand-stitching' },
  openGraph: {
    title: 'Paste Any Brand Link — Custom Unstitched Stitching | Sui Dhagaa',
    description:
      'Independent online tailoring for top Pakistani unstitched clothing brands. You Link It, We Stitch It.',
    url: 'https://www.suidhagaa.com/brand-stitching',
  },
};

export default function BrandStitchingHubPage() {
  const brandHubFaqs = EXTENDED_SEO_FAQS.filter(
    (_, i) => i === 0 || i === 3 || i === 5
  );

  return (
    <PublicMarketingShell
      breadcrumbs={[{ name: 'Home', href: '/' }, { name: 'Brand Stitching' }]}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            buildBreadcrumbNode([
              { name: 'Home', path: '/' },
              { name: 'Brand Stitching', path: '/brand-stitching' },
            ]),
            buildFaqNode(brandHubFaqs),
          ],
        }}
      />

      <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12">
        <header className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#720625]">
            YOU LINK IT, WE STITCH IT
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3E0510] leading-[1.08]">
            Unstitched Brand Stitching Service in Pakistan
          </h1>
          <p className="text-sm sm:text-base text-[#4A3731] leading-relaxed">
            Direct clothing brands sell unstitched suits without custom
            tailoring. Sui Dhagaa bridges that gap: paste any product URL from
            Sapphire, Khaadi, Limelight, Maria.B, Nishat Linen, Gul Ahmed, J.,
            Sana Safinaz, Baroque, Zellbury, Ethnic, Beechtree, or any other
            Pakistani brand store, customize your cut and measurements online,
            and receive a ready-to-wear outfit at your doorstep.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/new-order"
              className="inline-flex items-center gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <Link2 className="w-4 h-4" />
              <span>Paste a Product Link</span>
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] text-[#3E0510] px-5 py-2.5 text-sm font-medium transition-colors"
            >
              View PKR Rates
            </Link>
          </div>
        </header>

        {/* Supported Brands Grid */}
        <section className="space-y-5">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Popular Pakistani Brands We Stitch
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SUPPORTED_BRANDS.map((brand) => (
              <Link
                key={brand.slug}
                href={`/brand-stitching/${brand.slug}`}
                className="group rounded-2xl bg-[#FAF2EA] hover:bg-[#FFFDFB] border border-[#EBDCD0] hover:border-[#720625]/40 p-5 flex flex-col justify-between gap-3 transition-all"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-xl font-medium text-[#24050C] group-hover:text-[#720625]">
                      {brand.name}
                    </h3>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7B575E] shrink-0" />
                  </div>
                  <p className="text-[11px] font-mono text-[#7B575E]">
                    {brand.domain}
                  </p>
                  <p className="text-xs text-[#554440] leading-relaxed">
                    {brand.garmentFocus}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#720625]">
                  <span>View {brand.name} stitching guide</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
          <p className="text-[11px] text-[#766361]">
            Independent tailoring notice: Sui Dhagaa is an independent custom
            tailoring atelier in Pakistan and is not affiliated with, endorsed
            by, or sponsored by any clothing brand listed above.
          </p>
        </section>

        {/* Rate Table */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Standard Nationwide Stitching Rates
          </h2>
          <PricingRatesTable compact />
        </section>

        {/* FAQs */}
        <section className="max-w-3xl space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Brand Link Stitching FAQs
          </h2>
          <dl className="space-y-3">
            {brandHubFaqs.map((faq) => (
              <div
                key={faq.q}
                className="rounded-xl bg-[#FAF2EA] border border-[#EBDCD0] p-5 space-y-1.5"
              >
                <dt className="text-sm font-semibold text-[#2B1418]">
                  {faq.q}
                </dt>
                <dd className="text-xs sm:text-sm text-[#554440] leading-relaxed">
                  {faq.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </PublicMarketingShell>
  );
}
