import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Link2, Ruler, Scissors, Truck } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { PricingRatesTable } from '@/components/seo/PricingRatesTable';
import { PublicMarketingShell } from '@/components/seo/PublicMarketingShell';
import {
  SUPPORTED_BRANDS,
  absoluteUrl,
  getBrandBySlug,
} from '@/lib/seo/constants';
import { buildBrandStitchingJsonLd } from '@/lib/seo/structured-data';

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_BRANDS.map((brand) => ({ brand: brand.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const { brand: slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand) return { title: 'Brand Stitching' };

  const title = `${brand.name} Unstitched Suit Stitching Service Online in Pakistan`;
  const description = `Custom online tailoring for ${brand.name} (${brand.domain}) unstitched suits. Paste your product link, submit measurements online & receive doorstep delivery across Pakistan.`;

  return {
    title,
    description,
    alternates: { canonical: `/brand-stitching/${brand.slug}` },
    openGraph: {
      title: `${title} | Sui Dhagaa`,
      description,
      url: absoluteUrl(`/brand-stitching/${brand.slug}`),
    },
  };
}

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ brand: string }>;
}) {
  const { brand: slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand) notFound();

  const siblingBrands = SUPPORTED_BRANDS.filter(
    (b) => b.slug !== brand.slug
  ).slice(0, 6);

  return (
    <PublicMarketingShell
      breadcrumbs={[
        { name: 'Home', href: '/' },
        { name: 'Brand Stitching', href: '/brand-stitching' },
        { name: brand.name },
      ]}
    >
      <JsonLd data={buildBrandStitchingJsonLd(brand)} />

      <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12">
        <header className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#720625]">
            CUSTOM TAILORING FOR {brand.name.toUpperCase()} ({brand.domain})
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3E0510] leading-[1.08]">
            {brand.name} Unstitched Suit Stitching Online
          </h1>
          <p className="text-sm sm:text-base text-[#4A3731] leading-relaxed">
            {brand.intro}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/new-order"
              className="inline-flex items-center gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <Link2 className="w-4 h-4" />
              <span>Paste {brand.name} Link &amp; Order</span>
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] text-[#3E0510] px-5 py-2.5 text-sm font-medium transition-colors"
            >
              Full PKR Rate Card
            </Link>
          </div>
        </header>

        {/* Collections & Tailoring Notes */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#FAF2EA] border border-[#EBDCD0] p-6 space-y-2.5">
            <h2 className="font-serif text-2xl font-medium text-[#24050C]">
              Collections We Regularly Tailor
            </h2>
            <p className="text-sm text-[#4A3731] leading-relaxed">
              {brand.popularCollections}
            </p>
            <p className="text-xs text-[#6E5C57] pt-1">
              <strong>Focus:</strong> {brand.garmentFocus}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6EBE2] border border-[#EDE0D4] p-6 space-y-2.5">
            <h2 className="font-serif text-2xl font-medium text-[#24050C]">
              How Our Atelier Finishes {brand.name} Suits
            </h2>
            <p className="text-sm text-[#4A3731] leading-relaxed">
              {brand.stitchingNotes}
            </p>
          </div>
        </section>

        {/* 4 Steps */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            How to Stitch Your {brand.name} Suit in 4 Steps
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Link2,
                title: `1. Copy ${brand.name} URL`,
                desc: `Copy any unstitched product link from ${brand.domain} and paste it in /new-order.`,
              },
              {
                icon: Ruler,
                title: '2. Style & Measurements',
                desc: 'Pick neckline, sleeves, daman & trousers, then enter exact inches or cm.',
              },
              {
                icon: Scissors,
                title: '3. Master Tailoring',
                desc: 'Cut, stitched & quality-checked in 5–10 days based on your chosen tier.',
              },
              {
                icon: Truck,
                title: '4. Doorstep Delivery',
                desc: 'Tracked delivery to Lahore, Karachi, Islamabad & cities nationwide.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-2xl bg-[#FAF2EA] border border-[#EBDCD0] p-5 space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-full bg-[#720625] text-white flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#2E1B16]">
                    {step.title}
                  </h3>
                  <p className="text-xs text-[#554440] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dynamic Pricing */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            {brand.name} Custom Stitching Rates (PKR)
          </h2>
          <PricingRatesTable compact />
        </section>

        {/* Brand FAQs */}
        <section className="max-w-3xl space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Frequently Asked Questions
          </h2>
          <dl className="space-y-3">
            {brand.faqs.map((faq) => (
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

        {/* Independent Disclaimer + Sibling Links */}
        <section className="space-y-5 pt-2 border-t border-[#E5D5C6]">
          <p className="text-xs text-[#766361]">
            <strong>Disclaimer:</strong> Sui Dhagaa is an independent custom
            tailoring service in Pakistan and is not affiliated with, sponsored
            by, or officially connected to {brand.name} ({brand.domain}). All
            trademarks belong to their respective owners.
          </p>
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7B575E]">
              Other Brand Stitching Guides
            </h2>
            <div className="flex flex-wrap gap-2">
              {siblingBrands.map((other) => (
                <Link
                  key={other.slug}
                  href={`/brand-stitching/${other.slug}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] px-3.5 py-1.5 text-xs font-medium text-[#3E0510] transition-colors"
                >
                  <span>{other.name}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </article>
    </PublicMarketingShell>
  );
}
