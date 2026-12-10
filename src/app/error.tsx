'use client';

import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#FDF8F9] text-gray-900 flex flex-col justify-between px-6 py-10">
      <div className="max-w-5xl mx-auto w-full">
        <BrandLogo size="md" theme="light" href="/" />
      </div>

      <main className="max-w-lg mx-auto text-center space-y-5 my-auto py-16">
        <span className="inline-block px-3.5 py-1 rounded-full bg-red-50 text-[#7E153A] text-xs font-extrabold tracking-wider uppercase border border-red-100">
          Something Went Wrong
        </span>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          Unexpected Error
        </h1>
        <p className="text-sm text-gray-500 leading-relaxed">
          An unexpected error occurred while loading this page. You can try
          again or return to the homepage.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-6 py-3 rounded-xl bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-6 py-3 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-bold transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </main>

      <footer className="text-center text-xs text-gray-400">
        Sui Dhagaa — Bespoke Tailoring &amp; Digital Atelier
      </footer>
    </div>
  );
}
