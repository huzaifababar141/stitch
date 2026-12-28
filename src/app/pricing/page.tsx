import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { PricingRatesTable } from '@/components/seo/PricingRatesTable';
import { PublicMarketingShell } from '@/components/seo/PublicMarketingShell';
import { PLATFORM_FAQS } from '@/lib/constants/contact';
import {
  ALTERATION_TIERS,
  FEMALE_GARMENTS,
  MENS_GARMENTS,
  PANT_COAT_PIECE_TIERS,
  TIER_METADATA,
  formatPKR,
} from '@/lib/constants/pricing';
import { EXTENDED_SEO_FAQS } from '@/lib/seo/constants';
import { buildPricingJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'Stitching Charges & Tailoring Rates in Pakistan (PKR)',
  description: `Transparent online tailoring rates in Pakistan: Women's Shalwar Kameez from ${formatPKR(FEMALE_GARMENTS[0].tiers.basic, 'Rs.')}, Men's Shalwar Kameez from ${formatPKR(MENS_GARMENTS[0].tiers.basic, 'Rs.')}, Frock/Maxi from ${formatPKR(FEMALE_GARMENTS[2].tiers.basic, 'Rs.')}, 2-Piece Pant Coat from ${formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic, 'Rs.')}, Alterations from ${formatPKR(ALTERATION_TIERS.basic.price, 'Rs.')}.`,
  alternates: { canonical: '/pricing' },
  openGraph: {
    title: 'Official Stitching Charges & Tailoring Rates Pakistan | Sui Dhagaa',
    description:
      'Complete PKR rate card for Shalwar Kameez, Kurti, Frock/Maxi, Waistcoat, Sherwani, Pant Coat & Alterations with doorstep delivery.',
    url: 'https://www.suidhagaa.com/pricing',
  },
};

export default function PricingPage() {
  const pricingFaqs = [
    ...EXTENDED_SEO_FAQS.slice(0, 3),
    ...PLATFORM_FAQS.slice(2, 4),
  ];

  return (
    <PublicMarketingShell
      breadcrumbs={[{ name: 'Home', href: '/' }, { name: 'Stitching Rates' }]}
    >
      <JsonLd data={buildPricingJsonLd(pricingFaqs)} />

      <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12">
        {/* Hero */}
        <header className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#720625]">
            TRANSPARENT PKR RATE CARD
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3E0510] leading-[1.08]">
            Stitching Charges &amp; Tailoring Rates in Pakistan
          </h1>
          <p className="text-sm sm:text-base text-[#4A3731] leading-relaxed">
            Sui Dhagaa charges fixed, upfront PKR tailoring rates nationwide
            with no hidden bazaar markups. Women&apos;s Shalwar Kameez starts at{' '}
            <strong>{formatPKR(FEMALE_GARMENTS[0].tiers.basic, 'Rs.')}</strong>,
            Men&apos;s Shalwar Kameez at{' '}
            <strong>{formatPKR(MENS_GARMENTS[0].tiers.basic, 'Rs.')}</strong>,
            Frock / Maxi at{' '}
            <strong>{formatPKR(FEMALE_GARMENTS[2].tiers.basic, 'Rs.')}</strong>,
            2-Piece Pant Coat at{' '}
            <strong>
              {formatPKR(PANT_COAT_PIECE_TIERS['2_piece'].basic, 'Rs.')}
            </strong>
            , and Clothes Alterations at{' '}
            <strong>{formatPKR(ALTERATION_TIERS.basic.price, 'Rs.')}</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/new-order"
              className="inline-flex items-center gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <span>Start Custom Order</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/brand-stitching"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] text-[#3E0510] px-5 py-2.5 text-sm font-medium transition-colors"
            >
              Paste a Brand Link
            </Link>
          </div>
        </header>

        {/* Craftsmanship Tiers */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['basic', 'standard', 'luxury'] as const).map((tierKey) => {
            const tier = TIER_METADATA[tierKey];
            const isPopular = tierKey === 'standard';
            return (
              <div
                key={tierKey}
                className={`rounded-2xl border p-6 space-y-3 ${
                  isPopular
                    ? 'bg-[#FFFDFB] border-[#720625] shadow-sm'
                    : 'bg-[#FAF2EA] border-[#EBDCD0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#720625]">
                    {isPopular ? (
                      <Sparkles className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    {tier.days}
                  </span>
                  {isPopular && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#720625]">
                      Most Popular
                    </span>
                  )}
                </div>
                <h2 className="font-serif text-2xl font-medium text-[#24050C]">
                  {tier.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#554440] leading-relaxed">
                  {tier.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Women's & Men's Dynamic Tables */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Custom Stitching Price List
          </h2>
          <PricingRatesTable />
        </section>

        {/* Alteration Table */}
        <section className="bg-[#FAF2EA] border border-[#EBDCD0] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5D5C6] bg-[#F6EBE2] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#24050C]">
              Online Clothes Alteration Rates (PKR)
            </h2>
            <Link
              href="/alterations"
              className="text-xs font-semibold text-[#720625] hover:underline"
            >
              Alteration Details &rarr;
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E5D5C6] text-[#6E5C57] text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-5 font-semibold">Tier</th>
                  <th className="py-3 px-4 font-semibold">Turnaround</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-5 font-semibold">Included</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE0D4]">
                {(['basic', 'standard', 'luxury'] as const).map((key) => {
                  const item = ALTERATION_TIERS[key];
                  return (
                    <tr key={key}>
                      <td className="py-3.5 px-5 font-semibold text-[#2E1B16]">
                        {item.name}
                      </td>
                      <td className="py-3.5 px-4 text-[#554440] whitespace-nowrap">
                        {item.days}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#720625] whitespace-nowrap">
                        {formatPKR(item.price, 'Rs.')}
                      </td>
                      <td className="py-3.5 px-5 text-[#554440]">
                        {item.highlights.join(' · ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Note */}
        <section className="rounded-2xl bg-[#F6EBE2] border border-[#EDE0D4] p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm text-[#4A3731]">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#720625] shrink-0 mt-0.5" />
            <span>
              <strong>Same nationwide rate</strong> across Lahore, Karachi,
              Islamabad, Rawalpindi, Faisalabad, Multan &amp; Gujranwala.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#720625] shrink-0 mt-0.5" />
            <span>
              <strong>Multi-suit checkout</strong> lets you stitch several
              outfits in one combined order and tracking link.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#720625] shrink-0 mt-0.5" />
            <span>
              <strong>Optional extras</strong> such as custom laces, tassels, or
              heavy lining are quoted transparently if added.
            </span>
          </div>
        </section>

        {/* FAQs */}
        <section className="max-w-3xl space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Pricing &amp; Ordering FAQs
          </h2>
          <dl className="space-y-3">
            {pricingFaqs.map((faq) => (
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
