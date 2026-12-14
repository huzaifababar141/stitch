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
