import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Unstitched Fabric & Designer Suits Catalog with Custom Stitching',
  description:
    "Browse Sui Dhagaa's curated unstitched lawn, cotton, chiffon, waistcoat, and pant coat fabrics — customize your cut and measurements online with doorstep delivery across Pakistan.",
  alternates: { canonical: '/stock' },
  openGraph: {
    title: 'Unstitched Fabric Catalog with Custom Tailoring | Sui Dhagaa',
    description:
      'Pick from approved unstitched suits and tailor them to your exact fit online in Pakistan.',
    url: 'https://www.suidhagaa.com/stock',
  },
};

export default function StockLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
