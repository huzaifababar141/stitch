import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Order Tracking Status',
  robots: { index: false, follow: false },
};

export default function TrackOrderNumberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
