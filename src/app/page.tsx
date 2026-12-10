'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Link2,
  Menu,
  Package,
  PencilLine,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';

/* ── Custom Inline Brand & Craft Icons matching the Reference Design ── */

function BrandMonogram({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 31C11 37 22 36 27 28C32 20 26 11 19 10C13 9 9 14 11 19C13 24 21 25 28 20C34 15 39 10 43 6"
        stroke="#720625"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M8 34C17 39 30 35 35 24C39 15 34 6 24 5C16 4 11 10 14 16"
        stroke="#8C2A45"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d="M15 34L35 9"
        stroke="#720625"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <ellipse
        cx="33.2"
        cy="11.2"
        rx="2.3"
        ry="0.95"
        transform="rotate(-51 33.2 11.2)"
        fill="#FDF6EF"
        stroke="#720625"
        strokeWidth="1.1"
      />
    </svg>
  );
}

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
  const iconCls = compact
    ? 'w-3.5 h-3.5 md:w-4 md:h-4 text-[#43111E] hover:text-[#720625] transition-colors'
    : 'w-4 h-4 text-[#43111E] hover:text-[#720625] transition-colors';
  return (
    <div className="flex items-center gap-3 md:gap-4 shrink-0">
      <a
        href="https://instagram.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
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
        href="https://facebook.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M12 2a10 10 0 1 0 1.56 19.88v-7H11V12h2.56v-2c0-2.53 1.5-3.93 3.81-3.93 1.1 0 2.26.2 2.26.2v2.48h-1.27c-1.25 0-1.64.78-1.64 1.58V12h2.79l-.45 2.88h-2.34v7A10 10 0 0 0 12 2z" />
        </svg>
      </a>
      <a
        href="https://tiktok.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="TikTok"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
        </svg>
      </a>
      <a
        href="https://youtube.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="YouTube"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.3 3.2-5.3 3.2z" />
        </svg>
      </a>
      <a
        href="https://linkedin.com"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="LinkedIn"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className={iconCls}>
          <path d="M6.94 8.5H3.56V19.5h3.38V8.5zM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92zM20.44 13.02c0-3.04-1.62-4.77-4.08-4.77-1.88 0-2.72 1.03-3.19 1.76V8.5H9.8c.04.99 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.89.26-.66.86-1.34 1.86-1.34 1.31 0 1.84 1 1.84 2.47V19.5h3.45v-6.48z" />
        </svg>
      </a>
    </div>
  );
}

function ImagePlaceholderBox({
  className = '',
  label,
}: {
  className?: string;
  label: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`bg-[#EFE1D3] border border-[#DEC9B5] select-none ${className}`}
    />
  );
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
            <Link
              href="/"
              className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink group focus:outline-none"
            >
              <BrandMonogram className="w-7 h-7 md:w-10 md:h-10 shrink-0" />
              <div className="leading-none min-w-0">
                <div className="font-serif text-[15px] md:text-[20px] font-medium tracking-[0.05em] text-[#5B1124] uppercase truncate">
                  SUI DHAGAA
                </div>
                <div className="font-serif italic text-[9px] md:text-[11px] text-[#7A545C] tracking-wide mt-0.5 truncate">
                  you link it, we stitch it
                </div>
              </div>
            </Link>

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
              <Link
                href="/help"
                className="hover:text-[#720625] transition-colors"
              >
                FAQs
              </Link>
            </nav>

            {/* Right CTA + Mobile Hamburger */}
            <div className="flex items-center gap-1.5 md:gap-2 shrink-0 md:-mr-3 lg:-mr-6">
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
              <Link
                href="/help"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 hover:text-[#720625]"
              >
                FAQs
              </Link>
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
            <div className="absolute inset-0 bg-gradient-to-r from-[#FDF6EE] via-[#FDF6EE]/70 via-30% to-transparent to-48%" />
          </div>

          <div className="relative z-10 max-w-[1160px] mx-auto px-3 sm:px-8 pt-4 md:pt-7 pb-0">
            <div className="grid grid-cols-12 gap-2.5 md:gap-8 items-end">
              {/* Hero Left Copy */}
              <div className="col-span-7 pb-5 md:pb-12 pt-1 md:pt-4 min-w-0">
                {/* Eyebrow + Hairline */}
                <div className="flex items-center gap-2 mb-2 md:mb-3 min-w-0">
                  <span className="text-[8px] md:text-[11px] font-semibold uppercase tracking-[0.14em] md:tracking-[0.16em] text-[#6B3B42] whitespace-nowrap">
                    PREMIUM STITCHING SERVICE
                  </span>
                  <span className="h-px bg-[#D7BFAF] flex-1 max-w-[100px]" />
                </div>

                {/* Editorial Serif Headline */}
                <h1 className="font-serif text-[#3E0510] leading-[1.04] tracking-[-0.01em]">
                  <span className="block text-[24px] min-[440px]:text-[28px] md:text-[50px] lg:text-[56px] font-medium">
                    Your Favourite
                  </span>
                  <span className="block text-[24px] min-[440px]:text-[28px] md:text-[50px] lg:text-[56px] font-medium">
                    Designs.
                  </span>
                  <span className="block italic text-[16px] min-[440px]:text-[19px] md:text-[36px] lg:text-[42px] font-normal text-[#2D0509] mt-1">
                    Tailored to Your Perfect Fit.
                  </span>
                </h1>

                {/* Subcopy */}
                <p className="mt-2 md:mt-4 text-[9.5px] md:text-[14.5px] leading-[1.5] md:leading-[1.55] text-[#4A3731] max-w-[430px]">
                  Paste any product link from Sapphire, Khaadi, Limelight or any
                  brand — and let SUI DHAGAA handle the rest.
                </p>

                {/* Hero CTA */}
                <div className="mt-3 md:mt-6">
                  <Link
                    href="/new-order"
                    className="inline-flex items-center gap-1.5 md:gap-2 rounded-full bg-[#720625] hover:bg-[#5A041D] text-white px-4 md:px-7 py-1.5 md:py-2.5 text-[10px] md:text-sm font-medium tracking-wide transition-colors shadow-xs"
                  >
                    <span>Order Now</span>
                    <ArrowRight className="w-3 h-3 md:w-4 md:h-4" />
                  </Link>
                </div>

                {/* 3 Trust Features Row */}
                <div className="mt-3.5 md:mt-7 grid grid-cols-3 divide-x divide-[#DECBB9] max-w-[410px]">
                  <div className="flex items-center gap-1 md:gap-2.5 pr-1 md:pr-3 min-w-0">
                    <ShieldCheck className="w-3.5 h-3.5 md:w-5 md:h-5 text-[#720625] shrink-0 stroke-[1.6]" />
                    <span className="text-[7.5px] md:text-[11.5px] font-medium text-[#47342F] leading-tight">
                      Premium
                      <br />
                      Quality
                    </span>
                  </div>
                  <div className="flex items-center gap-1 md:gap-2.5 px-1 md:px-3 min-w-0">
                    <SewingMachineIcon className="w-3.5 h-3.5 md:w-5 md:h-5 text-[#720625] shrink-0" />
                    <span className="text-[7.5px] md:text-[11.5px] font-medium text-[#47342F] leading-tight">
                      Expert
                      <br />
                      Tailoring
                    </span>
                  </div>
                  <div className="flex items-center gap-1 md:gap-2.5 pl-1 md:pl-3 min-w-0">
                    <Truck className="w-3.5 h-3.5 md:w-5 md:h-5 text-[#720625] shrink-0 stroke-[1.6]" />
                    <span className="text-[7.5px] md:text-[11.5px] font-medium text-[#47342F] leading-tight">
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
                className="col-span-5 min-h-[195px] md:min-h-[385px] lg:min-h-[420px]"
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
                <ImagePlaceholderBox
                  label={`${t.author} Avatar Placeholder`}
                  className="w-7 h-7 md:w-11 md:h-11 rounded-full shrink-0"
                />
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
      </main>

      {/* ── FOOTER ── */}
      <footer className="w-full bg-[#FDF6EF] border-t border-[#EFE3D7]">
        <div className="max-w-[1160px] mx-auto px-3 sm:px-8 py-4 md:py-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {/* Footer Brand */}
            <Link href="/" className="flex items-center gap-1.5 shrink-0">
              <BrandMonogram className="w-6 h-6 md:w-9 md:h-9 shrink-0" />
              <div className="leading-none">
                <div className="font-serif text-[12px] md:text-[16px] font-medium tracking-[0.05em] text-[#5B1124] uppercase">
                  SUI DHAGAA
                </div>
                <div className="font-serif italic text-[8px] md:text-[10px] text-[#7A545C] mt-0.5">
                  you link it, we stitch it
                </div>
              </div>
            </Link>

            {/* Footer Links */}
            <div className="flex items-center gap-1.5 md:gap-3 text-[8.5px] md:text-xs text-[#665854]">
              <a
                href="#quality"
                className="hover:text-[#720625] transition-colors"
              >
                About Us
              </a>
              <span className="text-[#C9B6A4]">|</span>
              <a
                href="#how-it-works"
                className="hover:text-[#720625] transition-colors"
              >
                How It Works
              </a>
              <span className="text-[#C9B6A4]">|</span>
              <Link
                href="/help"
                className="hover:text-[#720625] transition-colors"
              >
                FAQ
              </Link>
              <span className="text-[#C9B6A4]">|</span>
              <a
                href="mailto:support@suidhagaa.com"
                className="hover:text-[#720625] transition-colors"
              >
                Contact
              </a>
            </div>

            {/* Social Icons */}
            <SocialLinks compact />

            {/* Copyright */}
            <p className="text-[8.5px] md:text-[11px] text-[#766361] whitespace-nowrap ml-auto md:ml-0">
              &copy; {new Date().getFullYear()} SUI DHAGAA. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
