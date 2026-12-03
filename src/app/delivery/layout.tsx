'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Truck,
  PackageCheck,
  Navigation,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function DeliveryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-[#F0FDF4] text-gray-900 font-sans flex flex-col">
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/delivery/dashboard"
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="w-9 h-9 shrink-0 flex items-center justify-center">
                <img
                  src="/images/logo/sui-dhagaa-icon.png"
                  alt="Sui Dhagaa"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <img
                  src="/images/logo/sui-dhagaa-text.png"
                  alt="Sui Dhagaa"
                  className="h-6 w-auto max-w-full object-contain object-left"
                />
                <span className="text-[10px] font-bold text-emerald-700 tracking-wider uppercase block">
                  Courier Delivery Portal
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-bold text-gray-900 leading-none">
                {user?.user_metadata?.first_name ||
                  user?.email?.split('@')[0] ||
                  'Delivery Rider'}
              </span>
              <span className="text-[10px] font-semibold text-emerald-600 mt-0.5 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />{' '}
                On Route
              </span>
            </div>

            <button
              onClick={() => signOut()}
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-gray-100 py-4 text-center text-xs text-gray-400">
        <p>Sui Dhagaa Courier Logistics & Dispatch Fleet</p>
      </footer>
    </div>
  );
}
