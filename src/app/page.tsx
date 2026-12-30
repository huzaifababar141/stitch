'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildHomeJsonLd } from '@/lib/seo/structured-data';
import {
  PLATFORM_FAQS,
  SOCIAL_LINKS,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '@/lib/constants/contact';
import {
  ArrowRight,
  ChevronDown,
  Link2,
  MapPin,
  Menu,
  Package,
  PencilLine,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';

/* ── Custom Inline Craft Icons matching the Reference Design ── */

function SewingMachineIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 18h16" />
      <path d="M5 18v-2a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v2" />
      <path d="M17 15V9.5A2.5 2.5 0 0 0 14.5 7H8.5A2.5 2.5 0 0 0 6 9.5V12h3.5v-1.5" />
      <path d="M7.5 12v3" />
      <circle cx="15" cy="10" r="1" />
      <path d="M18 9h2" />
    </svg>
  );
}

function MeasuringTapeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="11" cy="10" rx="6.5" ry="3.8" />
      <path d="M4.5 10v4.5c0 2.1 2.9 3.8 6.5 3.8 1.5 0 2.9-.3 4-.8" />
      <path d="M17.5 10v3.5c0 1.4 1.3 2.5 3 2.5" />
      <path d="M8 14v1.6M11 14.5v1.6M14 14v1.6" />
      <ellipse cx="11" cy="10" rx="2.4" ry="1.2" />
    </svg>
  );
}

function DressIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.5 3.5L12 5.2l2.5-1.7L16 5.5l-1.3 4.2 3.3 9.8c.2.6-.2 1.2-.9 1.2H6.9c-.7 0-1.1-.6-.9-1.2l3.3-9.8L8 5.5l1.5-2z" />
    </svg>
  );
}

function JacketIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M8.5 3.5L12 8l3.5-4.5L19 5.5l1.2 4.5-2.2.8V20a1 1 0 0 1-1 1h-4.3v-8.8L12 11l-.7 1.2V21H7a1 1 0 0 1-1-1v-9.2L3.8 10 5 5.5l3.5-2z" />
    </svg>
  );
}

function FoldedFabricIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 4L3.5 8.5 12 13l8.5-4.5L12 4z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path d="M3.5 12.5L12 17l8.5-4.5" />
      <path d="M3.5 16.5L12 21l8.5-4.5" />
    </svg>
  );
}

function QualitySealIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 4l5.2 3.4 6.2-.7 2.8 5.6 5.9 2.1.3 6.2 4.1 4.7-2.6 5.7 1.4 6.1-5 3.8-1.4 6.1-6.1 1.1-3.9 4.9-6.1-1.7L26 59l-3.9-4.9-6.1-1.1-1.4-6.1-5-3.8 1.4-6.1-2.6-5.7 4.1-4.7.3-6.2 5.9-2.1 2.8-5.6 6.2.7L32 4z"
        fill="#720625"
      />
      <circle
        cx="32"
        cy="32"
        r="19"
        stroke="#F6D6DE"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        d="M23.5 32.5l5.5 5.5 11.5-12"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FloralAccent({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none absolute top-0 bottom-0 h-full w-24 sm:w-44 opacity-30 ${
        flip ? 'right-0 -scale-x-100' : 'left-0'
      }`}
      aria-hidden="true"
    >
      <path
        d="M-8 110 C22 86, 48 64, 78 36 M20 96 C26 70, 44 52, 72 48 M34 80 C56 80, 74 72, 92 54"
        stroke="#F7C7D2"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M78 36 C90 22, 108 18, 118 26 C110 38, 94 42, 78 36 Z"
        stroke="#F7C7D2"
        strokeWidth="1.1"
      />
      <path
        d="M52 56 C44 38, 52 22, 66 18 C72 32, 66 46, 52 56 Z"
        stroke="#F7C7D2"
        strokeWidth="1.1"
      />
      <path
        d="M84 62 C98 52, 118 56, 126 70 C110 78, 94 74, 84 62 Z"
        stroke="#F7C7D2"
        strokeWidth="1.1"
      />
      <path
        d="M24 102 C46 92, 74 92, 94 104 C74 114, 46 112, 24 102 Z"
        stroke="#F7C7D2"
        strokeWidth="1.1"
      />
      <circle cx="96" cy="30" r="1.5" fill="#F7C7D2" />
      <circle cx="60" cy="36" r="1.5" fill="#F7C7D2" />
    </svg>
  );
}

function SocialLinks({ compact = false }: { compact?: boolean }) {
  const pillCls = compact
    ? 'w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#E6D5C5] hover:border-[#720625]/40 text-[#43111E] hover:text-[#720625] flex items-center justify-center shadow-2xs transition-all'
    : 'w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#E6D5C5] hover:border-[#720625]/40 text-[#43111E] hover:text-[#720625] flex items-center justify-center shadow-2xs transition-all';
  const iconCls = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <a
        href={SOCIAL_LINKS.instagram}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
        className={pillCls}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className={iconCls}
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <a
        href={SOCIAL_LINKS.facebook}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
        className={pillCls}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M12 2a10 10 0 1 0 1.56 19.88v-7H11V12h2.56v-2c0-2.53 1.5-3.93 3.81-3.93 1.1 0 2.26.2 2.26.2v2.48h-1.27c-1.25 0-1.64.78-1.64 1.58V12h2.79l-.45 2.88h-2.34v7A10 10 0 0 0 12 2z" />
        </svg>
      </a>
      <a
        href={SOCIAL_LINKS.tiktok}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="TikTok"
        className={pillCls}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
        </svg>
      </a>
      <a
        href={SOCIAL_LINKS.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp"
        className={pillCls}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.18-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 2a10 10 0 0 0-8.5 15.27L2 22l4.86-1.52A10 10 0 1 0 12.05 2zm0 18.2a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-2.88.9.94-2.8-.2-.31a8.2 8.2 0 1 1 6.62 3.54z" />
        </svg>
      </a>
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const steps = [
    {
      num: '1.',
      title: 'Share a Product Link',
      desc: 'Paste the link of any brand or choose our fabric.',
      icon: Link2,
    },
    {
      num: '2.',
      title: 'Provide Measurements',
      desc: 'Enter your measurements or use our guide.',
      icon: MeasuringTapeIcon,
    },
    {
      num: '3.',
      title: 'We Stitch with Care',
      desc: 'Our expert tailors bring your design to life.',
      icon: SewingMachineIcon,
    },
    {
      num: '4.',
      title: 'Receive Your Outfit',
      desc: 'Get your perfectly stitched outfit at your doorstep.',
      icon: Package,
    },
  ];

  const services = [
    {
      label: "Women's Collection",
      href: '/stock?gender=female',
      icon: DressIcon,
    },
    {
      label: "Men's Collection",
      href: '/stock?gender=male',
      icon: JacketIcon,
    },
    {
      label: 'Unstitched Fabric',
      href: '/stock',
      icon: FoldedFabricIcon,
    },
    {
      label: 'Custom Design',
      href: '/new-order',
      icon: PencilLine,
    },
  ];

  const testimonials = [
    {
      quote:
        '“Amazing service! I just shared a Sapphire link and got a perfect fit.”',
      author: 'Ayesha Khan',
    },
    {
      quote: '“Super easy process and excellent quality. Highly recommended!”',
      author: 'Fatima Noor',
    },
    {
      quote: '“Finally a stitching service that understands modern fashion.”',
      author: 'Hira Malik',
    },
  ];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FDF6EF] text-[#24050C] font-sans flex flex-col selection:bg-[#720625]/15 selection:text-[#720625]">
      <JsonLd data={buildHomeJsonLd()} />
      {/* ── HERO + HEADER WRAPPER ── */}
      <div className="relative w-full overflow-hidden bg-[linear-gradient(90deg,#FDF6EE_0%,#FDF6EE_55%,#F6E3D0_85%,#F3DDC7_100%)] border-b border-[#EFE3D7]">
        {/* Desktop Hero Background (native 16:9 scale, unoptimized, 100% crisp opacity — zero upscaling blur) */}
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-0"
        >
          <div className="relative h-full max-w-[1160px] mx-auto">
            <Image
              src="/images/home/hero-banner.jpg"
              alt=""
              width={1024}
              height={576}
              unoptimized
              priority
              className="absolute inset-y-0 right-0 lg:right-6 h-full w-auto max-w-none block select-none [mask-image:linear-gradient(to_right,black_0%,black_94%,transparent_100%)]"
            />
          </div>
        </div>

        {/* Header / Navbar */}
        <header className="relative z-20 w-full bg-[#FDF6EF] md:bg-transparent border-b border-[#EFE3D7] md:border-b-0">
          <div className="max-w-[1160px] mx-auto px-3 sm:px-8 h-14 md:h-18 flex items-center justify-between gap-2 min-w-0">
            {/* Brand Lockup */}
            <BrandLogo
              size="md"
              theme="light"
              subtitle="you link it, we stitch it"
              href="/"
              className="shrink"
            />

            {/* Desktop Center Nav */}
            <nav
              aria-label="Primary Navigation"
              className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#4D342C]"
            >
              <Link
                href="/"
                className="text-[#5B1124] font-semibold border-b-[1.5px] border-[#720625] pb-0.5"
              >
                Home
              </Link>
              <a
                href="#collections"
                className="hover:text-[#720625] transition-colors"
              >
                Collections
              </a>
              <a
                href="#how-it-works"
                className="hover:text-[#720625] transition-colors"
              >
                How It Works
              </a>
              <a
                href="#quality"
                className="hover:text-[#720625] transition-colors"
              >
                Quality
              </a>
              <a
                href="#faqs"
                className="hover:text-[#720625] transition-colors"
              >
                FAQs
              </a>
            </nav>

            {/* Right CTA + Desktop Quick Links + Mobile Hamburger */}
            <div className="flex items-center gap-1.5 md:gap-2 shrink-0 md:-mr-3 lg:-mr-6">
              <Link
                href="/track"
                className="hidden md:inline-flex items-center rounded-full bg-[#FDF6EF]/92 hover:bg-[#FDF6EF] backdrop-blur-sm border border-[#E5D3C2] text-[#3B0610] hover:text-[#720625] px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap"
              >
                Track Order
              </Link>
              <Link
                href="/login"
                className="hidden md:inline-flex items-center rounded-full bg-white/95 hover:bg-white backdrop-blur-sm border border-[#720625]/25 hover:border-[#720625] text-[#720625] px-4 py-1.5 text-xs font-bold shadow-xs transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                href="/new-order"
                className="inline-flex items-center gap-1 md:gap-1.5 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-3 md:px-5 py-1.5 md:py-2 text-[10px] md:text-xs font-medium tracking-wide transition-colors shadow-xs whitespace-nowrap"
              >
                <span>Start Your Order</span>
                <ArrowRight className="w-3 h-3 md:w-3.5 md:h-3.5" />
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                className="md:hidden p-1 text-[#3B0610] hover:bg-[#EFE2D5] rounded-md transition-colors cursor-pointer"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Slide-Down Drawer */}
          {mobileMenuOpen && (
            <div className="md:hidden bg-[#FDF6EF] border-t border-[#ECE0D4] px-5 py-3.5 space-y-2 text-sm font-medium text-[#4A342D]">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 text-[#720625] font-semibold"
              >
                Home
              </Link>
              <a
                href="#collections"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 hover:text-[#720625]"
              >
                Collections
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 hover:text-[#720625]"
              >
                How It Works
              </a>
              <a
                href="#quality"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 hover:text-[#720625]"
              >
                Quality
              </a>
              <a
                href="#faqs"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 hover:text-[#720625]"
              >
                FAQs
              </a>
              <div className="pt-2 border-t border-[#ECE0D4] flex items-center gap-3">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold text-[#720625] hover:underline"
                >
                  Sign In
                </Link>
                <span className="text-[#C9B6A4]">|</span>
                <Link
                  href="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-semibold text-[#4A342D] hover:text-[#720625]"
                >
                  Track Order
                </Link>
              </div>
            </div>
          )}
        </header>

        {/* Hero Body */}
        <section className="relative w-full overflow-hidden">
          {/* Mobile Hero Background (sits below solid cream header, unoptimized, crisp full opacity on model) */}
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute inset-0 bg-[#FDF6EE]"
          >
            <Image
              src="/images/home/hero-banner.jpg"
              alt=""
              width={1024}
              height={576}
              unoptimized
              priority
              className="absolute inset-y-0 right-0 h-full w-auto max-w-none block select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FDF6EE] via-[#FDF6EE]/90 via-44% to-transparent to-62%" />
          </div>

          <div className="relative z-10 max-w-[1160px] mx-auto px-3 sm:px-8 pt-4 md:pt-7 pb-0">
            <div className="grid grid-cols-12 gap-2 md:gap-8 items-end">
              {/* Hero Left Copy */}
              <div className="col-span-6 md:col-span-7 py-5 md:pt-4 md:pb-12 min-w-0">
                {/* Eyebrow + Hairline */}
                <div className="flex items-center gap-2 mb-1.5 md:mb-3 min-w-0">
                  <span className="text-[7.5px] md:text-[11px] font-semibold uppercase tracking-[0.12em] md:tracking-[0.16em] text-[#6B3B42] whitespace-nowrap">
                    PREMIUM STITCHING SERVICE
                  </span>
                  <span className="hidden sm:block h-px bg-[#D7BFAF] flex-1 max-w-[100px]" />
                </div>

                {/* Editorial Serif Headline */}
                <h1 className="font-serif text-[#3E0510] leading-[1.06] tracking-[-0.01em]">
                  <span className="block text-[20px] min-[400px]:text-[22px] md:text-[50px] lg:text-[56px] font-medium">
                    Your Favourite
                  </span>
                  <span className="block text-[20px] min-[400px]:text-[22px] md:text-[50px] lg:text-[56px] font-medium">
                    Designs.
                  </span>
                  <span className="block italic text-[13px] min-[400px]:text-[15px] md:text-[36px] lg:text-[42px] font-normal text-[#2D0509] mt-1">
                    Tailored to Your Perfect Fit.
                  </span>
                </h1>

                {/* Subcopy */}
                <p className="mt-2 md:mt-4 text-[10.5px] md:text-[14.5px] leading-snug md:leading-[1.55] text-[#4A3731] max-w-[430px]">
                  <span className="md:hidden">
                    Paste any brand link — we stitch &amp; deliver to your door.
                  </span>
                  <span className="hidden md:inline">
                    Paste any product link from Sapphire, Khaadi, Limelight or
                    any brand — and let SUI DHAGAA handle the rest.
                  </span>
                </p>

                {/* Hero CTA */}
                <div className="mt-3 md:mt-6">
                  <Link
                    href="/new-order"
                    className="inline-flex items-center gap-1.5 md:gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-3.5 md:px-7 py-1.5 md:py-2.5 text-[10px] md:text-sm font-medium tracking-wide transition-colors shadow-xs"
                  >
                    <span>Order Now</span>
                    <ArrowRight className="w-3 h-3 md:w-4 md:h-4" />
                  </Link>
                </div>

                {/* 3 Trust Features Row (Desktop & Tablet) */}
                <div className="hidden md:grid mt-7 grid-cols-3 divide-x divide-[#DECBB9] max-w-[410px]">
                  <div className="flex items-center gap-2.5 pr-3 min-w-0">
                    <ShieldCheck className="w-5 h-5 text-[#720625] shrink-0 stroke-[1.6]" />
                    <span className="text-[11.5px] font-medium text-[#47342F] leading-tight">
                      Premium
                      <br />
                      Quality
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 px-3 min-w-0">
                    <SewingMachineIcon className="w-5 h-5 text-[#720625] shrink-0" />
                    <span className="text-[11.5px] font-medium text-[#47342F] leading-tight">
                      Expert
                      <br />
                      Tailoring
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 pl-3 min-w-0">
                    <Truck className="w-5 h-5 text-[#720625] shrink-0 stroke-[1.6]" />
                    <span className="text-[11.5px] font-medium text-[#47342F] leading-tight">
                      On-Time
                      <br />
                      Delivery
                    </span>
                  </div>
                </div>
              </div>

              {/* Hero Right Open Composition Space (exposes model in full-bleed hero-banner.jpg) */}
              <div
                aria-hidden="true"
                className="col-span-6 md:col-span-5 min-h-[195px] md:min-h-[385px] lg:min-h-[420px]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* ── MAIN CONTENT SECTIONS ── */}
      <main className="flex-1 w-full">
        {/* SECTION 2 — HOW SUI DHAGAA WORKS */}
        <section
          id="how-it-works"
          className="max-w-[1160px] mx-auto px-3 sm:px-8 pt-6 md:pt-10 pb-6 md:pb-9"
        >
          <div className="text-center mb-4 md:mb-7">
            <div className="flex items-center justify-center gap-2.5 mb-1">
              <span className="h-px w-7 bg-[#D9C6B6]" />
              <span className="text-[8.5px] md:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#735056]">
                SIMPLE STEPS
              </span>
              <span className="h-px w-7 bg-[#D9C6B6]" />
            </div>
            <h2 className="font-serif text-[22px] md:text-[34px] font-medium text-[#24050C] leading-tight">
              How SUI DHAGAA Works?
            </h2>
            <p className="text-[10px] md:text-[13.5px] text-[#584843] mt-1">
              Get your favourite outfit stitched in just 4 easy steps.
            </p>
          </div>

          {/* 4-Step Cards with Arrow Connectors */}
          <div className="grid grid-cols-2 min-[460px]:grid-cols-4 gap-2 md:gap-5 relative">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="relative flex items-stretch min-w-0"
                >
                  <div className="w-full min-w-0 bg-[#F8EEE4] border border-[#EFE2D5] rounded-[10px] md:rounded-[12px] px-1.5 md:px-4 py-3 md:py-5 text-center flex flex-col items-center">
                    <div className="w-8 h-8 md:w-12 md:h-12 rounded-full bg-[#720625] text-white flex items-center justify-center mb-2 md:mb-3 shadow-xs shrink-0">
                      <Icon className="w-3.5 h-3.5 md:w-5 md:h-5" />
                    </div>
                    <h3 className="font-serif text-[10px] md:text-[15.5px] font-semibold text-[#2E1B16] leading-tight">
                      {step.num} {step.title}
                    </h3>
                    <p className="text-[7.5px] md:text-[11.5px] text-[#6B5A55] leading-snug mt-1">
                      {step.desc}
                    </p>
                  </div>

                  {/* Connector Arrow between cards */}
                  {idx < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden min-[460px]:flex items-center justify-center absolute -right-2 md:-right-4 top-1/2 -translate-y-1/2 z-10 text-[#720625]/70"
                    >
                      <ArrowRight className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 3 — OUR COLLECTIONS / EXPLORE OUR SERVICES */}
        <section
          id="collections"
          className="max-w-[1160px] mx-auto px-3 sm:px-8 py-3.5 md:py-6"
        >
          <div className="grid grid-cols-1 min-[460px]:grid-cols-12 gap-3.5 md:gap-8 items-center">
            {/* Left: 3 Staggered Collection Photos (Women | Maroon Fabric | Men) */}
            <div className="min-[460px]:col-span-6 md:col-span-7 grid grid-cols-3 gap-1.5 md:gap-3.5 items-center min-w-0">
              <div className="relative w-full aspect-[3/4.1] rounded-lg md:rounded-2xl overflow-hidden bg-[#EFE1D3]">
                <Image
                  src="/images/home/collection-women.jpg"
                  alt="Women's Bespoke Embroidered Collection"
                  fill
                  sizes="(max-width: 768px) 30vw, 220px"
                  className="object-cover object-top"
                />
              </div>
              <div className="relative w-full aspect-[3/3.65] rounded-lg md:rounded-2xl overflow-hidden bg-[#EFE1D3]">
                <Image
                  src="/images/home/collection-fabric.jpg"
                  alt="Unstitched Embroidered Maroon Fabric"
                  fill
                  sizes="(max-width: 768px) 30vw, 220px"
                  className="object-cover object-center"
                />
              </div>
              <div className="relative w-full aspect-[3/4.1] rounded-lg md:rounded-2xl overflow-hidden bg-[#EFE1D3]">
                <Image
                  src="/images/home/collection-men.jpg"
                  alt="Men's Bespoke Waistcoat Collection"
                  fill
                  sizes="(max-width: 768px) 30vw, 220px"
                  className="object-cover object-top"
                />
              </div>
            </div>

            {/* Right: Explore Our Services */}
            <div className="min-[460px]:col-span-6 md:col-span-5 min-w-0">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <span className="text-[8px] md:text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7A4F54]">
                  OUR COLLECTIONS
                </span>
                <span className="h-px w-6 md:w-8 bg-[#D9C6B6]" />
              </div>

              <h2 className="font-serif text-[18px] md:text-[32px] font-medium text-[#200507] leading-tight mb-2.5 md:mb-5">
                Explore Our Services
              </h2>

              {/* 2x2 Service Tiles */}
              <div className="grid grid-cols-2 gap-1.5 md:gap-3">
                {services.map((svc) => {
                  const Icon = svc.icon;
                  return (
                    <Link
                      key={svc.label}
                      href={svc.href}
                      className="flex items-center gap-1.5 md:gap-2.5 bg-[#F6EBE2] hover:bg-[#EFE0D2] border border-[#EDE0D4] rounded-[6px] md:rounded-[8px] px-1.5 md:px-3.5 py-2 md:py-3 transition-colors group min-w-0"
                    >
                      <Icon className="w-3 h-3 md:w-4.5 md:h-4.5 text-[#720625] shrink-0" />
                      <span className="text-[8px] md:text-[12.5px] font-medium text-[#530A1E] group-hover:text-[#720625] leading-tight">
                        {svc.label}
                      </span>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-2.5 md:mt-5">
                <Link
                  href="/stock"
                  className="inline-flex items-center gap-1 text-[9.5px] md:text-[13px] font-medium text-[#5F3942] hover:text-[#720625] border-b border-[#720625]/60 pb-0.5 transition-colors"
                >
                  <span>Browse Collections</span>
                  <ArrowRight className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4 — OUR PROMISE / UNCOMPROMISING QUALITY */}
        <section
          id="quality"
          className="max-w-[1160px] mx-auto px-3 sm:px-8 py-3.5 md:py-6"
        >
          <div className="bg-[#F6EBE2] border border-[#EDE0D4] rounded-xl md:rounded-2xl px-3 md:px-7 py-3.5 md:py-6">
            <div className="grid grid-cols-1 min-[460px]:grid-cols-12 gap-2.5 md:gap-5 items-center">
              {/* Left Promise Text */}
              <div className="min-[460px]:col-span-4 min-w-0">
                <span className="block text-[7.5px] md:text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6A3B41] mb-1">
                  OUR PROMISE
                </span>
                <h2 className="font-serif text-[16px] md:text-[27px] lg:text-[29px] font-medium text-[#250808] leading-[1.08]">
                  Uncompromising
                  <br />
                  Quality
                </h2>
                <p className="text-[7.5px] md:text-[11.5px] text-[#6B5A55] leading-snug mt-1 md:mt-2 max-w-[260px]">
                  Every outfit is carefully stitched and inspected by our
                  quality team before delivery.
                </p>
              </div>

              {/* Middle 3 Craftsmanship Photos (Measuring | Machine Stitching | Hand Finishing) */}
              <div className="min-[460px]:col-span-6 grid grid-cols-3 gap-1.5 md:gap-3 min-w-0">
                <div className="relative w-full aspect-[16/11] rounded-md md:rounded-xl overflow-hidden bg-[#EFE1D3]">
                  <Image
                    src="/images/home/quality-measure.jpg"
                    alt="Precision Tailoring Measurement"
                    fill
                    sizes="(max-width: 768px) 25vw, 200px"
                    className="object-cover object-center"
                  />
                </div>
                <div className="relative w-full aspect-[16/11] rounded-md md:rounded-xl overflow-hidden bg-[#EFE1D3]">
                  <Image
                    src="/images/home/quality-stitch.jpg"
                    alt="Expert Machine Stitching Craft"
                    fill
                    sizes="(max-width: 768px) 25vw, 200px"
                    className="object-cover object-center"
                  />
                </div>
                <div className="relative w-full aspect-[16/11] rounded-md md:rounded-xl overflow-hidden bg-[#EFE1D3]">
                  <Image
                    src="/images/home/quality-handcraft.jpg"
                    alt="Hand Embroidery and Quality Inspection"
                    fill
                    sizes="(max-width: 768px) 25vw, 200px"
                    className="object-cover object-center"
                  />
                </div>
              </div>

              {/* Right Quality Checked Seal */}
              <div className="min-[460px]:col-span-2 flex min-[460px]:flex-col items-center justify-center gap-1 text-center min-w-0">
                <QualitySealIcon className="w-8 h-8 md:w-13 md:h-13 shrink-0" />
                <div className="font-serif text-[8.5px] md:text-[13px] font-medium text-[#5B252F] leading-tight">
                  Quality
                  <br className="hidden min-[460px]:inline" /> Checked
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5 — TESTIMONIALS / TRUSTED BY FASHION LOVERS */}
        <section className="max-w-[1160px] mx-auto px-3 sm:px-8 pt-3.5 md:pt-6 pb-5 md:pb-8">
          <div className="text-center mb-3.5 md:mb-6">
            <div className="flex items-center justify-center gap-2.5 mb-1">
              <span className="h-px w-6 bg-[#D9C6B6]" />
              <span className="text-[8px] md:text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7B575E]">
                WHAT OUR CUSTOMERS SAY
              </span>
              <span className="h-px w-6 bg-[#D9C6B6]" />
            </div>
            <h2 className="font-serif text-[20px] md:text-[31px] font-medium text-[#1E0708] leading-tight">
              Trusted by Fashion Lovers
            </h2>
          </div>

          <div className="grid grid-cols-1 min-[460px]:grid-cols-3 gap-2 md:gap-4">
            {testimonials.map((t) => (
              <div
                key={t.author}
                className="bg-[#FAF2EA] border border-[#EBDCD0] rounded-lg md:rounded-xl px-2 md:px-4 py-2.5 md:py-4 flex items-start gap-2 md:gap-3.5 min-w-0"
              >
                <div
                  aria-hidden="true"
                  className="w-7 h-7 md:w-11 md:h-11 rounded-full shrink-0 bg-[#F4DFD0] border border-[#E0C3AD] text-[#720625] flex items-center justify-center font-serif font-semibold text-[10px] md:text-sm tracking-wide select-none"
                >
                  {getInitials(t.author)}
                </div>
                <div className="min-w-0">
                  <p className="text-[8px] md:text-[12.5px] text-[#3E312E] leading-snug">
                    {t.quote}
                  </p>
                  <p className="text-[7.5px] md:text-[11px] font-medium text-[#7A6762] mt-1.5">
                    {t.author}
                  </p>
                  <div
                    className="flex items-center gap-0.5 mt-0.5"
                    aria-label="5 out of 5 stars"
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-2 h-2 md:w-3 md:h-3 fill-[#720625] text-[#720625]"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 6 — DEEP MAROON CTA BANNER */}
        <section className="max-w-[1160px] mx-auto px-3 sm:px-8 pb-5 md:pb-8">
          <div className="relative overflow-hidden rounded-xl md:rounded-2xl bg-gradient-to-r from-[#6D0623] via-[#780828] to-[#680521] px-3.5 md:px-14 py-4 md:py-7">
            <FloralAccent />
            <FloralAccent flip />

            <div className="relative z-10 flex flex-row items-center justify-between gap-2.5 md:gap-6">
              <div className="min-w-0 text-left">
                <h2 className="font-serif italic text-[16px] md:text-[32px] font-normal text-[#FFE8EF] leading-tight">
                  Ready to Stitch Your Style?
                </h2>
                <p className="text-[7.5px] md:text-[13px] text-[#F5C5D1] mt-1 leading-snug">
                  Paste your link, share your design, and let SUI DHAGAA take
                  care of the rest.
                </p>
              </div>

              <div className="flex items-center gap-2.5 md:gap-6 shrink-0">
                <span
                  aria-hidden="true"
                  className="w-px h-7 md:h-10 bg-[#F5C5D1]/30"
                />
                <Link
                  href="/new-order"
                  className="inline-flex items-center gap-1 md:gap-2 rounded-full bg-[#FDF6EF] hover:bg-white text-[#56071E] px-3 md:px-7 py-1.5 md:py-2.5 text-[9px] md:text-sm font-semibold tracking-wide transition-colors shadow-xs whitespace-nowrap"
                >
                  <span>Start Your Order</span>
                  <ArrowRight className="w-2.5 h-2.5 md:w-4 md:h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7 — FREQUENTLY ASKED QUESTIONS */}
        <section
          id="faqs"
          className="scroll-mt-16 max-w-[1160px] mx-auto px-3 sm:px-8 pt-2 md:pt-4 pb-8 md:pb-12"
        >
          <div className="text-center mb-4 md:mb-7">
            <div className="flex items-center justify-center gap-2.5 mb-1">
              <span className="h-px w-6 bg-[#D9C6B6]" />
              <span className="text-[8px] md:text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7B575E]">
                COMMON QUESTIONS
              </span>
              <span className="h-px w-6 bg-[#D9C6B6]" />
            </div>
            <h2 className="font-serif text-[20px] md:text-[31px] font-medium text-[#1E0708] leading-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-[10px] md:text-[13px] text-[#6E5C57] mt-1 max-w-lg mx-auto">
              Everything you need to know about ordering, measurements, payment,
              and doorstep delivery.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-2.5 md:space-y-3">
            {PLATFORM_FAQS.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={faq.q}
                  className={`rounded-xl md:rounded-2xl border transition-all overflow-hidden ${
                    isOpen
                      ? 'bg-[#FDF8F3] border-[#720625]/35 shadow-xs'
                      : 'bg-[#FAF2EA] border-[#EBDCD0] hover:border-[#DEC9B5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="w-full px-4 md:px-6 py-3.5 md:py-4 text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span
                      className={`text-xs md:text-sm font-semibold leading-snug ${
                        isOpen ? 'text-[#720625]' : 'text-[#2B1418]'
                      }`}
                    >
                      {faq.q}
                    </span>
                    <span
                      className={`w-6 h-6 md:w-7 md:h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-[#720625] text-white'
                          : 'bg-[#EFE1D3] text-[#5B1124]'
                      }`}
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 md:w-4 md:h-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>
                  <div
                    hidden={!isOpen}
                    className="px-4 md:px-6 pb-4 md:pb-5 pt-0.5 text-[11px] md:text-[13px] text-[#554440] leading-relaxed border-t border-[#EBDCD0]/70"
                  >
                    {faq.a}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center mt-4 md:mt-6">
            <p className="text-[10.5px] md:text-xs text-[#6E5C57]">
              Still have a question?{' '}
              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#720625] hover:underline"
              >
                Chat with us on WhatsApp
              </a>
            </p>
          </div>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="w-full bg-[#FAF2EA] border-t border-[#EBDCD0]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 py-8 md:py-10">
            {/* Brand & Social */}
            <div className="md:col-span-4 space-y-4">
              <BrandLogo
                variant="text"
                size="md"
                theme="light"
                subtitle="you link it, we stitch it"
                href="/"
              />
              <SocialLinks />
            </div>

            {/* Navigation Columns */}
            <div className="md:col-span-4 grid grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7B575E]">
                  Explore
                </h3>
                <ul className="space-y-2 text-xs sm:text-[13px] text-[#4D342C]">
                  <li>
                    <Link
                      href="/pricing"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Stitching Rates
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/brand-stitching"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Brand Stitching
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/alterations"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Alteration Service
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/cities"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Cities We Serve
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/stock"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Browse Stock
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/help"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Help &amp; FAQs
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7B575E]">
                  Account
                </h3>
                <ul className="space-y-2 text-xs sm:text-[13px] text-[#4D342C]">
                  <li>
                    <Link
                      href="/new-order"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Start Order
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/track"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Track Order
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/register"
                      className="hover:text-[#720625] transition-colors"
                    >
                      Create Account
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Support */}
            <div className="md:col-span-4 space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7B575E]">
                Support
              </h3>
              <ul className="space-y-2 text-xs sm:text-[13px] text-[#4D342C]">
                <li>
                  <a
                    href={SUPPORT_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#720625] transition-colors font-medium"
                  >
                    WhatsApp: {SUPPORT_PHONE_DISPLAY}
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:support@suidhagaa.com"
                    className="hover:text-[#720625] transition-colors"
                  >
                    support@suidhagaa.com
                  </a>
                </li>
                <li className="flex items-start gap-1.5 text-xs sm:text-[13px] text-[#4D342C] pt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#720625] shrink-0 mt-0.5" />
                  <span>Allama Iqbal Town, Lahore</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Legal Bar */}
          <div className="border-t border-[#E5D5C6] py-4 md:py-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[11px] sm:text-xs text-[#766361]">
            <p className="text-center sm:text-left">
              &copy; {new Date().getFullYear()} Sui Dhagaa. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/terms"
                className="hover:text-[#720625] transition-colors"
              >
                Terms of Service
              </Link>
              <span aria-hidden="true" className="text-[#C9B6A4]">
                &middot;
              </span>
              <Link
                href="/privacy"
                className="hover:text-[#720625] transition-colors"
              >
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
