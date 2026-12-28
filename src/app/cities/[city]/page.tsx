import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin, Truck } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { PricingRatesTable } from '@/components/seo/PricingRatesTable';
import { PublicMarketingShell } from '@/components/seo/PublicMarketingShell';
import {
  SERVED_CITIES,
  SUPPORTED_BRANDS,
  absoluteUrl,
  getCityBySlug,
} from '@/lib/seo/constants';
import { buildCityJsonLd } from '@/lib/seo/structured-data';

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVED_CITIES.map((city) => ({ city: city.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city: slug } = await params;
  const city = getCityBySlug(slug);
  if (!city) return { title: 'Online Tailor' };

  const title = `Online Tailor & Custom Stitching Service in ${city.name}`;
  const description = `Reliable online darzi & custom stitching in ${city.name}. Paste any Sapphire, Khaadi, Maria.B or brand unstitched link, submit measurements & get doorstep delivery.`;

  return {
    title,
    description,
    alternates: { canonical: `/cities/${city.slug}` },
    openGraph: {
      title: `${title} | Sui Dhagaa`,
      description,
      url: absoluteUrl(`/cities/${city.slug}`),
    },
  };
}

export default async function CityDetailPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city: slug } = await params;
  const city = getCityBySlug(slug);
  if (!city) notFound();

  const otherCities = SERVED_CITIES.filter((c) => c.slug !== city.slug);

  return (
    <PublicMarketingShell
      breadcrumbs={[
        { name: 'Home', href: '/' },
        { name: 'Cities We Serve', href: '/cities' },
        { name: city.name },
      ]}
    >
      <JsonLd data={buildCityJsonLd(city)} />

      <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12">
        <header className="max-w-3xl space-y-4">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#720625]">
            <MapPin className="w-3.5 h-3.5" />
            {city.isHeadquarters
              ? `ATELIER HQ · ${city.name.toUpperCase()}`
              : `${city.name.toUpperCase()}, ${city.province.toUpperCase()}`}
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3E0510] leading-[1.08]">
            Online Tailor &amp; Custom Stitching in {city.name}
          </h1>
          <p className="text-sm sm:text-base text-[#4A3731] leading-relaxed">
            {city.intro}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/new-order"
              className="inline-flex items-center gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <span>Order in {city.name}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] text-[#3E0510] px-5 py-2.5 text-sm font-medium transition-colors"
            >
              View PKR Rates
            </Link>
          </div>
        </header>

        {/* Coverage & Popular Garments */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#FAF2EA] border border-[#EBDCD0] p-6 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#720625]">
              <Truck className="w-4 h-4" />
              Delivery Coverage in {city.name}
            </div>
            <h2 className="font-serif text-2xl font-medium text-[#24050C]">
              Areas &amp; Turnaround
            </h2>
            <p className="text-sm text-[#4A3731] leading-relaxed">
              {city.neighborhoodsSummary}
            </p>
            <p className="text-xs text-[#6E5C57] pt-1">
              <strong>Turnaround:</strong> {city.deliveryWindow}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6EBE2] border border-[#EDE0D4] p-6 space-y-2.5">
            <h2 className="font-serif text-2xl font-medium text-[#24050C]">
              Most Requested in {city.name}
            </h2>
            <p className="text-sm text-[#4A3731] leading-relaxed">
              {city.popularGarments}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {SUPPORTED_BRANDS.slice(0, 6).map((b) => (
                <Link
                  key={b.slug}
                  href={`/brand-stitching/${b.slug}`}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#FDF6EF] border border-[#E5D3C2] text-[#3E0510] hover:border-[#720625]/40"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Stitching Rates for {city.name} (PKR)
          </h2>
          <PricingRatesTable compact />
        </section>

        {/* FAQs */}
        <section className="max-w-3xl space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            {city.name} Tailoring FAQs
          </h2>
          <dl className="space-y-3">
            {city.faqs.map((faq) => (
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

        {/* Other Cities */}
        <section className="space-y-2.5 pt-2 border-t border-[#E5D5C6]">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7B575E]">
            Other Cities We Serve
          </h2>
          <div className="flex flex-wrap gap-2">
            {otherCities.map((other) => (
              <Link
                key={other.slug}
                href={`/cities/${other.slug}`}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] px-3.5 py-1.5 text-xs font-medium text-[#3E0510] transition-colors"
              >
                <span>{other.name}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            ))}
          </div>
        </section>
      </article>
    </PublicMarketingShell>
  );
}
