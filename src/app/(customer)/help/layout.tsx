import type { Metadata } from 'next';
import React from 'react';
import { PLATFORM_FAQS } from '@/lib/constants/contact';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildFaqJsonLd } from '@/lib/seo/structured-data';

export const metadata: Metadata = {
  title: 'Help, FAQs & Customer Care — WhatsApp & Tailoring Support',
  description:
    'Get answers on custom stitching turnaround, measurements, bank transfer payment, order tracking, and WhatsApp customer support at Sui Dhagaa Pakistan.',
  alternates: { canonical: '/help' },
};

export default function HelpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd data={buildFaqJsonLd(PLATFORM_FAQS)} />
      {children}
    </>
  );
}
