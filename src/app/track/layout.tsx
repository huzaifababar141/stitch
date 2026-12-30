import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Track Your Tailoring Order Live',
  description:
    'Check live order progress across Payment Verification, Payment Verified, In Stitching, and Dispatched at Sui Dhagaa Pakistan.',
  alternates: { canonical: '/track' },
};

export default function TrackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
