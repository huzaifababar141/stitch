export const SUPPORT_PHONE_DISPLAY = '+92 321 0225522';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/923210225522';
export const SUPPORT_TEL_URL = 'tel:+923210225522';

export const BANK_TRANSFER_DETAILS = {
  bankName: 'Meezan Bank',
  accountTitle: 'HUZAIFA BABAR',
  accountNumber: '02120114616872',
} as const;

export const SOCIAL_LINKS = {
  instagram:
    process.env.NEXT_PUBLIC_INSTAGRAM_URL ||
    'https://www.instagram.com/suidhagaa',
  facebook:
    process.env.NEXT_PUBLIC_FACEBOOK_URL ||
    'https://www.facebook.com/suidhagaa',
  tiktok:
    process.env.NEXT_PUBLIC_TIKTOK_URL || 'https://www.tiktok.com/@suidhagaa',
  whatsapp: SUPPORT_WHATSAPP_URL,
} as const;

export const PLATFORM_FAQS: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: 'How does custom tailoring & delivery work?',
    a: 'Once you select your design options and submit measurements (or paste an unstitched brand suit link or pick from our stock), our workshop tailors your outfit to perfection and delivers it to your doorstep. Estimated turnaround depends on your tier: Basic (7–10 days), Standard (6–8 days), and Luxury (5 days).',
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
    a: 'You can track all 4 platform order stages live in the Customer Portal: Payment Verification → Payment Verified → In Stitching → Dispatched. You will also receive in-app and email updates whenever your order status changes.',
  },
];
