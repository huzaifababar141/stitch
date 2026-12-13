'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  HelpCircle,
  MessageCircle,
  Phone,
  Mail,
  ShieldCheck,
  Truck,
  Scissors,
  RotateCcw,
  ChevronDown,
  Sparkles,
  Clock,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_WHATSAPP_URL,
} from '@/lib/constants/contact';

function WhatsAppIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function HelpSupportPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const faqs = [
    {
      q: 'How does custom tailoring & delivery work?',
      a: 'Once you select your design options and submit measurements (or paste an unstitched brand suit link for us to source), our centralized stitching workshop crafts your suit to perfection and returns the finished tailored suit to your doorstep within 5-7 working days across Pakistan.',
    },
    {
      q: 'What if the garment does not fit me perfectly?',
      a: 'We offer a 100% Perfect Fit Guarantee. If any measurement deviates from your submitted profile, we provide free alteration within 7 days of delivery. You can request this with 1 click directly from your order tracking screen.',
    },
    {
      q: 'How do I submit my measurements?',
      a: 'You can easily enter your dimensions in our interactive Measurement Studio (in cm or inches), select a pre-saved profile from your account, or choose standard size presets from our built-in size chart.',
    },
    {
      q: 'Which payment methods are accepted?',
      a: 'We accept direct Bank Transfer to our official Meezan Bank account. Simply transfer the order total and upload your payment receipt during checkout for quick verification.',
    },
    {
      q: 'How can I track my tailoring order progression?',
      a: 'You can track all 7 production stages live in the Customer Portal: Order Placed → Master Assigned → Precision Cutting → Master Stitching → 14-Point QC → Dispatched via Courier → Delivered. You will also receive real-time WhatsApp alerts at each milestone.',
    },
  ];

  return (
    <div className="w-full min-w-0 max-w-5xl mx-auto space-y-5 sm:space-y-8 font-sans">
      {/* ── Top Header Banner ── */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 p-4 sm:p-6 md:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-1 sm:space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-red-50 text-[#7E153A] flex items-center justify-center font-bold shrink-0">
              <HelpCircle size={20} />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
              Help & Customer Care
            </h1>
          </div>
          <p className="text-xs text-gray-500 max-w-xl leading-relaxed">
            Need assistance with your tailoring order, body measurements, or
            courier delivery? Our dedicated customer happiness team is here to
            assist.
          </p>
        </div>

        <a
          href={`${SUPPORT_WHATSAPP_URL}?text=Hi%20Sui%20Dhagaa%20Support%2C%20I%20need%20assistance%20with%20my%20order`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto shrink-0"
        >
          <Button className="w-full sm:w-auto h-11 bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold px-6 rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer flex items-center justify-center gap-2">
            <WhatsAppIcon size={16} /> Instant WhatsApp Chat
          </Button>
        </a>
      </div>

      {/* ── Support Channels Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6">
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-3.5 hover:shadow-md transition-all">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <WhatsAppIcon size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">
                WhatsApp Live Hotline
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Mon–Sat (9:00 AM to 9:00 PM PKT)
              </p>
            </div>
          </div>
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-between pt-3 border-t border-gray-100"
          >
            <span>{SUPPORT_PHONE_DISPLAY}</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-3.5 hover:shadow-md transition-all">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Mail size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">
                Email Customer Desk
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Average reply time under 2 hours
              </p>
            </div>
          </div>
          <a
            href="mailto:support@suidhagaa.com"
            className="text-xs font-bold text-blue-700 hover:text-blue-800 flex items-center justify-between pt-3 border-t border-gray-100"
          >
            <span>support@suidhagaa.com</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs flex flex-col justify-between space-y-3.5 hover:shadow-md transition-all">
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
              <RotateCcw size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">
                Free 7-Day Alteration
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Free alteration & re-stitch guarantee
              </p>
            </div>
          </div>
          <Link
            href="/orders"
            className="text-xs font-bold text-purple-700 hover:text-purple-800 flex items-center justify-between pt-3 border-t border-gray-100"
          >
            <span>Track & Request Fix</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      {/* ── Accordion FAQs ── */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 p-4 sm:p-6 md:p-8 shadow-xs space-y-4">
        <div className="border-b border-gray-100 pb-3">
          <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-red-50 text-[#7E153A] flex items-center justify-center shrink-0">
              <HelpCircle size={16} />
            </span>
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Answers to common questions regarding unstitched suit stitching and
            doorstep delivery
          </p>
        </div>

        <div className="space-y-2.5">
          {faqs.map((f, i) => {
            const isOpen = openFaqIndex === i;
            return (
              <div
                key={i}
                className="rounded-2xl border border-gray-100 overflow-hidden transition-all bg-gray-50/50"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <span className="font-extrabold text-xs sm:text-sm text-gray-900">
                    {f.q}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#7E153A]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-1 text-xs text-gray-600 leading-relaxed border-t border-gray-100 bg-white">
                    {f.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
