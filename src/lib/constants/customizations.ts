export interface DesignOption {
  name: string;
  image: string;
  extraPrice?: number;
  priceLabel?: string;
}

export const WOMEN_COLLARS: DesignOption[] = [
  { name: 'Band Collar', image: '/images/tailor/w_collar_band_v2.png' },
  { name: 'Round Neck', image: '/images/tailor/w_collar_round_v2.png' },
  { name: 'V-Neck', image: '/images/tailor/w_collar_vneck_v2.png' },
  { name: 'Open Neck Collar', image: '/images/tailor/w_collar_open_v2.png' },
];

export const WOMEN_CUFFS: DesignOption[] = [
  { name: 'Straight Sleeve', image: '/images/tailor/w_cuff_straight_v2.png' },
  {
    name: 'Regular Cuff Sleeve',
    image: '/images/tailor/w_cuff_regular_v2.png',
  },
  { name: 'Flared Sleeve', image: '/images/tailor/w_cuff_flared_v2.png' },
  { name: 'Bell Sleeve', image: '/images/tailor/w_cuff_bell_v2.png' },
];

export const WOMEN_SLEEVES: DesignOption[] = [
  { name: 'Half sleeve', image: '/images/tailor/w_sleeve_half_v2.png' },
  {
    name: 'Three Quarter',
    image: '/images/tailor/w_sleeve_threequarter_v2.png',
  },
  { name: 'Full sleeve', image: '/images/tailor/w_sleeve_full_v2.png' },
];

export const WOMEN_TROUSERS: DesignOption[] = [
  {
    name: 'Straight Trouser',
    image: '/images/tailor/w_trouser_straight_v2.png',
  },
  {
    name: 'Cigarette Trouser',
    image: '/images/tailor/w_trouser_cigarette_v2.png',
  },
  { name: 'Wide-Leg Trouser', image: '/images/tailor/w_trouser_wide_v3.png' },
  { name: 'Tapered Trouser', image: '/images/tailor/w_trouser_tapered_v2.png' },
];

export const WOMEN_SHALWARS: DesignOption[] = [
  { name: 'Classic Shalwar', image: '/images/tailor/w_shalwar_classic_v2.png' },
  { name: 'Patiala Shalwar', image: '/images/tailor/w_shalwar_patiala_v2.png' },
  { name: 'Dhoti Shalwar', image: '/images/tailor/w_shalwar_dhoti_v3.png' },
  {
    name: 'Straight Shalwar',
    image: '/images/tailor/w_shalwar_straight_v2.png',
  },
];

export const MEN_COLLARS: DesignOption[] = [
  { name: 'Plain Collar', image: '/images/tailor/m_collar_plain_v2.png' },
  { name: 'Band Collar', image: '/images/tailor/m_collar_band_v2.png' },
  { name: 'Sherwani Collar', image: '/images/tailor/m_collar_sherwani_v2.png' },
  { name: 'Round Neck', image: '/images/tailor/m_collar_round_v2.png' },
];

export const MEN_CUFFS: DesignOption[] = [
  { name: 'Plain Sleeve', image: '/images/tailor/m_cuff_plain_v2.png' },
  { name: 'Button Cuff', image: '/images/tailor/m_cuff_button_v2.png' },
  { name: 'Plain Cuff', image: '/images/tailor/m_cuff_french_v2.png' },
  { name: 'Double Button Cuff', image: '/images/tailor/m_cuff_double_v2.png' },
];

export const MEN_TROUSERS: DesignOption[] = [
  {
    name: 'Straight Fit',
    image: '/images/tailor/m_trouser_straight_v2.png',
  },
  { name: 'Slim Fit', image: '/images/tailor/m_trouser_slim_v2.png' },
  { name: 'Casual', image: '/images/tailor/m_trouser_wide_v2.png' },
];

export const MEN_SHALWARS: DesignOption[] = [
  { name: 'Classic Shalwar', image: '/images/tailor/m_shalwar_classic_v2.png' },
  {
    name: 'Peshawari Shalwar',
    image: '/images/tailor/m_shalwar_peshawari_v2.png',
  },
  {
    name: 'Kandahari Shalwar',
    image: '/images/tailor/m_shalwar_kandahari_v2.png',
  },
  { name: 'Dhoti Shalwar', image: '/images/tailor/m_shalwar_dhoti_v2.png' },
];

export const FROCK_NECKLINES: DesignOption[] = [
  {
    name: 'Round',
    image: '/images/tailor/frock_neck_round_v2.png',
    extraPrice: 0,
  },
  {
    name: 'V-Neck',
    image: '/images/tailor/frock_neck_v_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Square',
    image: '/images/tailor/frock_neck_square_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Boat',
    image: '/images/tailor/frock_neck_boat_v2.png',
    extraPrice: 200,
  },
  {
    name: 'Keyhole',
    image: '/images/tailor/frock_neck_keyhole_v2.png',
    extraPrice: 300,
  },
];

export const FROCK_SLEEVES: DesignOption[] = [
  {
    name: 'Full',
    image: '/images/tailor/frock_sleeve_full_v2.png',
    extraPrice: 0,
  },
  {
    name: '3/4',
    image: '/images/tailor/frock_sleeve_threequarter_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Bell',
    image: '/images/tailor/frock_sleeve_bell_v2.png',
    extraPrice: 300,
  },
  {
    name: 'Detailed Bell',
    image: '/images/tailor/w_cuff_bell_v2.png',
    extraPrice: 400,
  },
  {
    name: 'Puff',
    image: '/images/tailor/frock_sleeve_puff_v2.png',
    extraPrice: 500,
  },
];

export const FROCK_STYLES: DesignOption[] = [
  {
    name: 'A-Line',
    image: '/images/tailor/frock_style_aline_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Straight',
    image: '/images/tailor/frock_style_straight_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Flared',
    image: '/images/tailor/frock_style_flared_v2.png',
    extraPrice: 700,
  },
  {
    name: 'Anarkali',
    image: '/images/tailor/frock_style_anarkali_v2.png',
    extraPrice: 1200,
  },
  {
    name: 'Tiered',
    image: '/images/tailor/frock_style_tiered_v2.png',
    extraPrice: 1500,
  },
];

export const FROCK_DAMANS: DesignOption[] = [
  {
    name: 'Straight',
    image: '/images/tailor/frock_daman_straight_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Curved',
    image: '/images/tailor/frock_daman_curved_v2.png',
    extraPrice: 200,
  },
  {
    name: 'Scalloped',
    image: '/images/tailor/frock_daman_scalloped_v2.png',
    extraPrice: 500,
  },
  {
    name: 'High-Low',
    image: '/images/tailor/frock_daman_highlow_v2.png',
    extraPrice: 400,
  },
  {
    name: 'Round',
    image: '/images/tailor/frock_daman_round_v2.png',
    extraPrice: 200,
  },
];

export function calculateFrockAddonFee(params: {
  neckStyle?: string | null;
  sleeveStyle?: string | null;
  frockStyle?: string | null;
  damanStyle?: string | null;
  stitchMode?: string | null;
}): {
  neckExtra: number;
  sleeveExtra: number;
  frockStyleExtra: number;
  damanExtra: number;
  total: number;
} {
  if (params.stitchMode === 'same_as_image') {
    return {
      neckExtra: 0,
      sleeveExtra: 0,
      frockStyleExtra: 0,
      damanExtra: 0,
      total: 0,
    };
  }

  const neckExtra =
    FROCK_NECKLINES.find((o) => o.name === params.neckStyle)?.extraPrice ?? 0;
  const sleeveExtra =
    params.sleeveStyle === 'Sleeveless'
      ? 0
      : (FROCK_SLEEVES.find((o) => o.name === params.sleeveStyle)?.extraPrice ??
        0);
  const frockStyleExtra =
    FROCK_STYLES.find((o) => o.name === params.frockStyle)?.extraPrice ?? 0;
  const damanExtra =
    FROCK_DAMANS.find((o) => o.name === params.damanStyle)?.extraPrice ?? 0;

  return {
    neckExtra,
    sleeveExtra,
    frockStyleExtra,
    damanExtra,
    total: neckExtra + sleeveExtra + frockStyleExtra + damanExtra,
  };
}

export const WAISTCOAT_COLLARS: DesignOption[] = [
  {
    name: 'Band Collar',
    image: '/images/tailor/m_waistcoat_collar_band_v2.png',
  },
  {
    name: 'Classic V-Neck',
    image: '/images/tailor/m_waistcoat_collar_vneck_v2.png',
  },
  {
    name: 'Sherwani Collar',
    image: '/images/tailor/m_waistcoat_collar_sherwani_v2.png',
  },
];

export const WAISTCOAT_SLEEVES: DesignOption[] = [
  {
    name: 'Plain Sleeve',
    image: '/images/tailor/m_waistcoat_sleeve_plain_v2.png',
  },
  {
    name: 'Button Cuff',
    image: '/images/tailor/m_waistcoat_sleeve_button_v2.png',
  },
  {
    name: 'Plain Cuff',
    image: '/images/tailor/m_waistcoat_sleeve_plaincuff_v2.png',
  },
  {
    name: 'Double Button Cuff',
    image: '/images/tailor/m_waistcoat_sleeve_double_v2.png',
  },
];

export const PANT_COAT_STYLES: DesignOption[] = [
  {
    name: 'Single-Breasted 2 Button',
    image: '/images/tailor/m_suit_sb2_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Single-Breasted 3 Button',
    image: '/images/tailor/m_suit_sb3_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Double-Breasted 4 Button',
    image: '/images/tailor/m_suit_db4_v2.png',
    extraPrice: 250,
  },
  {
    name: 'Double-Breasted 6 Button',
    image: '/images/tailor/m_suit_db6_v2.png',
    extraPrice: 300,
  },
];

export const PANT_COAT_LAPELS: DesignOption[] = [
  {
    name: 'Notch Lapel',
    image: '/images/tailor/m_suit_lapel_notch_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Peak Lapel',
    image: '/images/tailor/m_suit_lapel_peak_v2.png',
    extraPrice: 400,
  },
  {
    name: 'Shawl Lapel',
    image: '/images/tailor/m_suit_lapel_shawl_v2.png',
    extraPrice: 400,
  },
  {
    name: 'Band Collar',
    image: '/images/tailor/m_suit_lapel_band_v2.png',
    extraPrice: 0,
  },
];

export const PANT_COAT_POCKETS: DesignOption[] = [
  {
    name: 'Straight Flap Pocket',
    image: '/images/tailor/m_suit_pocket_straight_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Slanted Flap Pocket',
    image: '/images/tailor/m_suit_pocket_slanted_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Jetted Pocket',
    image: '/images/tailor/m_suit_pocket_jetted_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Patch Pocket',
    image: '/images/tailor/m_suit_pocket_patch_v2.png',
    extraPrice: 300,
  },
];

export function calculatePantCoatAddonFee(params: {
  coatStyle?: string | null;
  coatLapel?: string | null;
  coatPocket?: string | null;
  stitchMode?: string | null;
}): {
  coatStyleExtra: number;
  coatLapelExtra: number;
  coatPocketExtra: number;
  total: number;
} {
  if (params.stitchMode === 'same_as_image') {
    return {
      coatStyleExtra: 0,
      coatLapelExtra: 0,
      coatPocketExtra: 0,
      total: 0,
    };
  }

  const coatStyleExtra =
    PANT_COAT_STYLES.find((o) => o.name === params.coatStyle)?.extraPrice ?? 0;
  const coatLapelExtra =
    PANT_COAT_LAPELS.find((o) => o.name === params.coatLapel)?.extraPrice ?? 0;
  const coatPocketExtra =
    PANT_COAT_POCKETS.find((o) => o.name === params.coatPocket)?.extraPrice ??
    0;

  return {
    coatStyleExtra,
    coatLapelExtra,
    coatPocketExtra,
    total: coatStyleExtra + coatLapelExtra + coatPocketExtra,
  };
}

export const PANT_COAT_CUFFS: DesignOption[] = [
  { name: 'Plain Sleeve', image: '/images/tailor/m_suit_cuff_plain_v2.png' },
  { name: 'Button Cuff', image: '/images/tailor/m_suit_cuff_button_v2.png' },
  {
    name: 'Functional Button Cuff',
    image: '/images/tailor/m_suit_cuff_functional_v2.png',
  },
  {
    name: "Surgeon's Cuff",
    image: '/images/tailor/m_suit_cuff_surgeon_v2.png',
  },
];

export const PANT_COAT_VENTS: DesignOption[] = [
  { name: 'Single Vent', image: '/images/tailor/m_vent_single_v2.png' },
  { name: 'Double Vent', image: '/images/tailor/m_vent_double_v2.png' },
  { name: 'No Vent', image: '/images/tailor/m_vent_none_v2.png' },
];

export const PANT_COAT_TROUSER_DESIGNS: DesignOption[] = [
  {
    name: 'Straight Fit',
    image: '/images/tailor/m_suit_trouser_straight_v2.png',
  },
  { name: 'Slim Fit', image: '/images/tailor/m_suit_trouser_slim_v2.png' },
  {
    name: 'Casual',
    image: '/images/tailor/m_suit_trouser_pleated_v2.png',
  },
];

export interface PocketChoiceOption {
  name: string;
  subtitle: string;
  urdu: string;
}

export const MENS_CHEST_POCKETS: PocketChoiceOption[] = [
  {
    name: 'Single Chest Pocket',
    subtitle: 'Classic front left pocket',
    urdu: 'سامنے کی جیب',
  },
  {
    name: 'Flap Chest Pocket',
    subtitle: 'Buttoned flap style',
    urdu: 'فلیپ جیب',
  },
  {
    name: 'No Chest Pocket',
    subtitle: 'Clean plain front',
    urdu: 'بغیر جیب',
  },
];

export const MENS_SIDE_POCKETS: PocketChoiceOption[] = [
  {
    name: 'Both Side Pockets (2)',
    subtitle: 'Left & right side seams',
    urdu: 'دونوں سائیڈ جیبیں',
  },
  {
    name: 'Single Side Pocket (Right)',
    subtitle: 'Right side only',
    urdu: 'صرف دائیں سائیڈ',
  },
  {
    name: 'No Side Pockets',
    subtitle: 'Clean side seams',
    urdu: 'بغیر سائیڈ جیب',
  },
];

export const MENS_BOTTOM_POCKETS: PocketChoiceOption[] = [
  {
    name: 'Standard Side Pocket',
    subtitle: 'Classic in-seam pocket',
    urdu: 'سائیڈ جیب',
  },
  {
    name: 'Zippered Side Pocket',
    subtitle: 'Secure zip closure',
    urdu: 'زپ والی جیب',
  },
  {
    name: 'No Pocket',
    subtitle: 'Plain shalwar / trouser',
    urdu: 'بغیر جیب',
  },
];
