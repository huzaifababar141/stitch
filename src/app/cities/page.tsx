import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { PublicMarketingShell } from '@/components/seo/PublicMarketingShell';
import { SERVED_CITIES } from '@/lib/seo/constants';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'Online Tailor & Custom Stitching Cities in Pakistan',
  description:
    'Online custom tailoring and darzi service from our Lahore headquarters with tracked delivery across Karachi, Islamabad, Rawalpindi, Faisalabad, Multan & Gujranwala.',
  alternates: { canonical: '/cities' },
};

export default function CitiesHubPage() {
  return (
    <PublicMarketingShell
      breadcrumbs={[{ name: 'Home', href: '/' }, { name: 'Cities We Serve' }]}
    >
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Cities We Serve', path: '/cities' },
        ])}
      />

      <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-10">
        <header className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#720625]">
            NATIONWIDE PAKISTAN COVERAGE
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3E0510] leading-[1.08]">
            Online Tailoring &amp; Delivery Cities in Pakistan
          </h1>
          <p className="text-sm sm:text-base text-[#4A3731] leading-relaxed">
            Operating from our central tailoring headquarters in{' '}
            <strong>Allama Iqbal Town, Lahore</strong>, Sui Dhagaa delivers
            custom-stitched women&apos;s and men&apos;s outfits to major cities
            across Pakistan at one transparent PKR rate card.
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVED_CITIES.map((city) => (
            <Link
              key={city.slug}
              href={`/cities/${city.slug}`}
              className="group rounded-2xl bg-[#FAF2EA] hover:bg-[#FFFDFB] border border-[#EBDCD0] hover:border-[#720625]/40 p-6 flex flex-col justify-between gap-4 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#720625]">
                    <MapPin className="w-3.5 h-3.5" />
                    {city.province}
                  </span>
                  {city.isHeadquarters && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#720625]">
                      Atelier HQ
                    </span>
                  )}
                </div>
                <h2 className="font-serif text-2xl font-medium text-[#24050C] group-hover:text-[#720625]">
                  {city.name}
                </h2>
                <p className="text-xs text-[#554440] leading-relaxed">
                  {city.deliveryWindow}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#720625]">
                <span>Explore {city.name} tailoring</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </section>
      </article>
    </PublicMarketingShell>
  );
}
