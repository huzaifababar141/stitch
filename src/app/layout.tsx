import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ConfirmDialogHost } from '@/components/ui/confirm-dialog';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { Providers } from './providers';
import { BRAND_IDENTITY, getCanonicalSiteUrl } from '@/lib/seo/constants';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

const siteUrl = getCanonicalSiteUrl();
const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default:
      'Sui Dhagaa — Online Custom Tailoring & Unstitched Brand Stitching in Pakistan',
    template: '%s | Sui Dhagaa',
  },
  description:
    'Online custom tailoring & darzi service in Pakistan. Paste any Sapphire, Khaadi, Maria.B or brand unstitched link, submit measurements & get doorstep delivery.',
  keywords: [
    'online tailoring Pakistan',
    'online darzi Pakistan',
    'online tailor Lahore',
    'unstitched suit stitching service Pakistan',
    'Sapphire unstitched stitching online',
    'Khaadi unstitched tailoring',
    'Maria B suit stitching',
    'Limelight unstitched stitching',
    'shalwar kameez stitching charges Pakistan',
    'frock maxi stitching price Pakistan',
    'pant coat stitching Lahore',
    'waistcoat sherwani stitching Pakistan',
    'online clothes alteration Pakistan',
    'Sui Dhagaa',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_PK',
    url: siteUrl,
    siteName: BRAND_IDENTITY.name,
    title:
      'Sui Dhagaa — Online Custom Tailoring & Unstitched Brand Stitching in Pakistan',
    description:
      'Paste any unstitched Pakistani clothing brand link or choose from our stock. Custom fit, transparent PKR rates, and doorstep delivery across Pakistan.',
    images: [
      {
        url: BRAND_IDENTITY.ogImagePath,
        width: 1024,
        height: 576,
        alt: 'Sui Dhagaa Bespoke Tailoring & Unstitched Brand Stitching Pakistan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title:
      'Sui Dhagaa — Online Custom Tailoring & Unstitched Brand Stitching in Pakistan',
    description:
      'You Link It, We Stitch It. Custom tailoring for Sapphire, Khaadi, Limelight, Maria.B & all Pakistani unstitched brands with doorstep delivery.',
    images: [BRAND_IDENTITY.ogImagePath],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  ...(googleVerification
    ? { verification: { google: googleVerification } }
    : {}),
  icons: {
    icon: [
      { url: '/images/logo/sui-dhagaa-icon.png?v=2', type: 'image/png' },
      { url: '/favicon.ico?v=2' },
    ],
    shortcut: '/favicon.ico?v=2',
    apple: '/apple-touch-icon.png?v=2',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Noto+Naskh+Arabic:wght@500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link
          rel="alternate"
          type="text/plain"
          href="/llms.txt"
          title="LLM Context for Sui Dhagaa"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased selection:bg-[#7E153A]/15 selection:text-[#7E153A]`}
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
        <ScrollToTop />
        <Toaster />
        <ConfirmDialogHost />
      </body>
    </html>
  );
}
