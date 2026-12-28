import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Create Account',
  description:
    'Create a Sui Dhagaa account to save body measurements and order custom stitching online.',
  robots: { index: false, follow: true },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
