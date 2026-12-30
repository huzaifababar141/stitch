import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, Scissors } from 'lucide-react';
import { JsonLd } from '@/components/seo/JsonLd';
import { PublicMarketingShell } from '@/components/seo/PublicMarketingShell';
import {
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '@/lib/constants/contact';
import { ALTERATION_TIERS, formatPKR } from '@/lib/constants/pricing';
import { buildAlterationsJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'Online Clothes Alteration & Refitting Service in Pakistan',
  description: `Professional online clothes alteration & suit fitting adjustments in Lahore & Pakistan. Basic ${formatPKR(ALTERATION_TIERS.basic.price, 'Rs.')} (${ALTERATION_TIERS.basic.days}), Standard ${formatPKR(ALTERATION_TIERS.standard.price, 'Rs.')} (${ALTERATION_TIERS.standard.days}), Luxury ${formatPKR(ALTERATION_TIERS.luxury.price, 'Rs.')} (${ALTERATION_TIERS.luxury.days}).`,
  alternates: { canonical: '/alterations' },
  openGraph: {
    title: 'Online Clothes Alteration & Refitting Pakistan | Sui Dhagaa',
    description:
      'Fix loose, tight, or long shalwar kameez, kurtis, frocks, waistcoats & pant coats with transparent PKR alteration pricing.',
    url: 'https://www.suidhagaa.com/alterations',
  },
};

const ALTERATION_FAQS = [
  {
    q: 'How much does online clothes alteration cost in Pakistan?',
    a: `Sui Dhagaa offers three fixed alteration tiers: Basic Alteration at ${formatPKR(ALTERATION_TIERS.basic.price)} (${ALTERATION_TIERS.basic.days}), Standard Alteration at ${formatPKR(ALTERATION_TIERS.standard.price)} (${ALTERATION_TIERS.standard.days}), and Luxury Alteration at ${formatPKR(ALTERATION_TIERS.luxury.price)} (${ALTERATION_TIERS.luxury.days}).`,
  },
  {
    q: 'Which garments can I send for fitting adjustment or alteration?',
    a: "We alter both women's and men's eastern and formal wear — including Shalwar Kameez, Kurtis / Shirts, Frocks / Maxis, Trousers / Shalwars, Waistcoats, Sherwanis, Blazers, and Pant Coats.",
  },
  {
    q: 'How do I share exact alteration instructions online?',
    a: `Start an Alteration order in /new-order, enter your target dimensions in inches or centimeters with fitting notes, or message our team on WhatsApp at ${SUPPORT_PHONE_DISPLAY} for quick guidance.`,
  },
];

export default function AlterationsPage() {
  return (
    <PublicMarketingShell
      breadcrumbs={[{ name: 'Home', href: '/' }, { name: 'Alterations' }]}
    >
      <JsonLd data={buildAlterationsJsonLd(ALTERATION_FAQS)} />

      <article className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12">
        <header className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#720625]">
            BESPOKE REFITTING &amp; HEMMING
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3E0510] leading-[1.08]">
            Online Clothes Alteration Service in Pakistan
          </h1>
          <p className="text-sm sm:text-base text-[#4A3731] leading-relaxed">
            Ready-to-wear outfit too loose, too long, or slightly off in the
            shoulders? Sui Dhagaa alters women&apos;s and men&apos;s eastern and
            formal garments to your exact measurements starting at{' '}
            <strong>{formatPKR(ALTERATION_TIERS.basic.price, 'Rs.')}</strong>{' '}
            with clean seam finishing, steam pressing, and tracked doorstep
            delivery.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/new-order"
              className="inline-flex items-center gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              <Scissors className="w-4 h-4" />
              <span>Book an Alteration</span>
            </Link>
            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAF2EA] hover:bg-[#EFE0D2] border border-[#E5D3C2] text-[#3E0510] px-5 py-2.5 text-sm font-medium transition-colors"
            >
              Ask on WhatsApp
            </a>
          </div>
        </header>

        {/* Alteration Tiers */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['basic', 'standard', 'luxury'] as const).map((tierKey) => {
            const tier = ALTERATION_TIERS[tierKey];
            const isPopular = tierKey === 'standard';
            return (
              <div
                key={tierKey}
                className={`rounded-2xl border p-6 space-y-4 ${
                  isPopular
                    ? 'bg-[#FFFDFB] border-[#720625] shadow-sm'
                    : 'bg-[#FAF2EA] border-[#EBDCD0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#720625]">
                    <Clock className="w-3.5 h-3.5" />
                    {tier.days}
                  </span>
                  {isPopular && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#720625]">
                      Recommended
                    </span>
                  )}
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#24050C]">
                    {tier.name}
                  </h2>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#720625]">
                    {formatPKR(tier.price, 'Rs.')}
                  </p>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#554440]">
                  {tier.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#720625] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>

        {/* Supported Alterations */}
        <section className="rounded-2xl bg-[#F6EBE2] border border-[#EDE0D4] p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Common Fitting Adjustments We Handle
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs sm:text-sm text-[#4A3731]">
            {[
              'Kameez & kurti chest, waist & hip tapering',
              'Shirt & trouser length shortening or hemming',
              'Sleeve shortening, cuff narrowing & armhole easing',
              'Readymade brand suit refitting (Sapphire, Khaadi, etc.)',
              'Waistcoat & formal pant coat taking in / letting out',
              'Zipper, seam reinforcement & neat pressing',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2">
                <ArrowRight className="w-4 h-4 text-[#720625] shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="max-w-3xl space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#24050C]">
            Alteration FAQs
          </h2>
          <dl className="space-y-3">
            {ALTERATION_FAQS.map((faq) => (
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
