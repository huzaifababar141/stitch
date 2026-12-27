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
  {
    name: 'Straight Sleeve',
    image: '/images/tailor/w_cuff_straight_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Regular Cuff Sleeve',
    image: '/images/tailor/w_cuff_regular_v2.png',
    extraPrice: 100,
  },
  {
    name: 'Flared Sleeve',
    image: '/images/tailor/w_cuff_flared_v2.png',
    extraPrice: 150,
  },
  {
    name: 'Bell Sleeve',
    image: '/images/tailor/w_cuff_bell_v2.png',
    extraPrice: 150,
  },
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
    extraPrice: 0,
  },
  {
    name: 'Cigarette Trouser',
    image: '/images/tailor/w_trouser_cigarette_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Wide-Leg Trouser',
    image: '/images/tailor/w_trouser_wide_v3.png',
    extraPrice: 200,
  },
  {
    name: 'Tapered Trouser',
    image: '/images/tailor/w_trouser_tapered_v2.png',
    extraPrice: 200,
  },
];

export const WOMEN_SHALWARS: DesignOption[] = [
  {
    name: 'Classic Shalwar',
    image: '/images/tailor/w_shalwar_classic_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Straight Shalwar',
    image: '/images/tailor/w_shalwar_straight_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Patiala Shalwar',
    image: '/images/tailor/w_shalwar_patiala_v2.png',
    extraPrice: 300,
  },
  {
    name: 'Dhoti Shalwar',
    image: '/images/tailor/w_shalwar_dhoti_v3.png',
    extraPrice: 300,
  },
];

export function calculateWomenSuitAddonFee(params: {
  cuffStyle?: string | null;
  sleeveStyle?: string | null;
  trouserStyle?: string | null;
  hasTrouser?: boolean;
  stitchMode?: string | null;
}): {
  sleeveDesignExtra: number;
  bottomExtra: number;
  total: number;
} {
  if (params.stitchMode === 'same_as_image') {
    return {
      sleeveDesignExtra: 0,
      bottomExtra: 0,
      total: 0,
    };
  }

  const sleeveDesignExtra =
    params.sleeveStyle === 'Sleeveless'
      ? 0
      : (WOMEN_CUFFS.find((o) => o.name === params.cuffStyle)?.extraPrice ?? 0);

  const bottomExtra =
    params.hasTrouser === false
      ? 0
      : ([...WOMEN_TROUSERS, ...WOMEN_SHALWARS].find(
          (o) => o.name === params.trouserStyle
        )?.extraPrice ?? 0);

  return {
    sleeveDesignExtra,
    bottomExtra,
    total: sleeveDesignExtra + bottomExtra,
  };
}

export const WOMEN_DAMANS: DesignOption[] = [
  {
    name: 'Straight',
    image: '/images/tailor/w_daman_straight.jpg',
    extraPrice: 0,
  },
  { name: 'Round', image: '/images/tailor/w_daman_round.jpg', extraPrice: 0 },
  { name: 'Curved', image: '/images/tailor/w_daman_curved.jpg', extraPrice: 0 },
];

export const MEN_DAMANS: DesignOption[] = [
  {
    name: 'Straight',
    image: '/images/tailor/m_daman_straight.jpg',
    extraPrice: 0,
  },
  { name: 'Round', image: '/images/tailor/m_daman_round.jpg', extraPrice: 0 },
];

export const WOMEN_SHIRT_FRONT_OPENINGS: DesignOption[] = [
  {
    name: 'Half Front Button',
    image: '/images/tailor/w_shirt_front_half_button.jpg',
    extraPrice: 300,
  },
  {
    name: 'Concealed Button',
    image: '/images/tailor/w_shirt_front_concealed.jpg',
    extraPrice: 300,
  },
  {
    name: 'Decorative Button',
    image: '/images/tailor/w_shirt_front_decorative.jpg',
    extraPrice: 300,
  },
  {
    name: 'Full Front Button',
    image: '/images/tailor/w_shirt_front_full_button.jpg',
    extraPrice: 500,
  },
];

export const WOMEN_SHIRT_SLEEVE_TYPES: DesignOption[] = [
  {
    name: 'Regular Sleeve',
    image: '/images/tailor/w_shirt_sleeve_regular.jpg',
    extraPrice: 0,
  },
  {
    name: 'Puff Sleeve',
    image: '/images/tailor/w_shirt_sleeve_puff.jpg',
    extraPrice: 500,
  },
];

export function calculateWomenOnlyShirtAddonFee(params: {
  sleeveType?: string | null;
  sleeveStyle?: string | null;
  frontOpening?: string | null;
  stitchMode?: string | null;
}): {
  sleeveTypeExtra: number;
  frontOpeningExtra: number;
  total: number;
} {
  if (params.stitchMode === 'same_as_image') {
    return {
      sleeveTypeExtra: 0,
      frontOpeningExtra: 0,
      total: 0,
    };
  }

  const sleeveTypeExtra =
    params.sleeveStyle === 'Sleeveless'
      ? 0
      : (WOMEN_SHIRT_SLEEVE_TYPES.find((o) => o.name === params.sleeveType)
          ?.extraPrice ?? 0);

  const frontOpeningExtra =
    WOMEN_SHIRT_FRONT_OPENINGS.find((o) => o.name === params.frontOpening)
      ?.extraPrice ?? 0;

  return {
    sleeveTypeExtra,
    frontOpeningExtra,
    total: sleeveTypeExtra + frontOpeningExtra,
  };
}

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
  {
    name: 'Classic Shalwar',
    image: '/images/tailor/m_shalwar_classic_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Peshawari Shalwar',
    image: '/images/tailor/m_shalwar_peshawari_v2.png',
    extraPrice: 0,
  },
  {
    name: 'Kandahari Shalwar',
    image: '/images/tailor/m_shalwar_kandahari_v2.png',
    extraPrice: 250,
  },
  {
    name: 'Dhoti Shalwar',
    image: '/images/tailor/m_shalwar_dhoti_v2.png',
    extraPrice: 250,
  },
];

export function calculateMenSuitAddonFee(params: {
  trouserStyle?: string | null;
  hasTrouser?: boolean;
  stitchMode?: string | null;
}): {
  bottomExtra: number;
  total: number;
} {
  if (params.stitchMode === 'same_as_image' || params.hasTrouser === false) {
    return { bottomExtra: 0, total: 0 };
  }
  const bottomExtra =
    [...MEN_TROUSERS, ...MEN_SHALWARS].find(
      (o) => o.name === params.trouserStyle
    )?.extraPrice ?? 0;
  return { bottomExtra, total: bottomExtra };
}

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
    extraPrice: 1000,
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
    extraPrice: 0,
  },
  {
    name: 'Round',
    image: '/images/tailor/frock_daman_round_v2.png',
    extraPrice: 300,
  },
  {
    name: 'High-Low',
    image: '/images/tailor/frock_daman_highlow_v2.png',
    extraPrice: 500,
  },
  {
    name: 'Scalloped',
    image: '/images/tailor/frock_daman_scalloped_v2.png',
    extraPrice: 500,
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
    name: 'Classic V Neck Collar',
    image: '/images/tailor/m_waistcoat_collar_classic_vneck.jpg',
    extraPrice: 0,
  },
  {
    name: 'Sherwani Collar',
    image: '/images/tailor/m_waistcoat_collar_sherwani_v3.jpg',
    extraPrice: 300,
  },
  {
    name: 'Waistcoat Style',
    image: '/images/tailor/m_waistcoat_collar_waistcoat_style.jpg',
    extraPrice: 500,
  },
];

export const SHERWANI_STYLES: DesignOption[] = [
  {
    name: 'Classic Long Coat',
    image: '/images/tailor/m_sherwani_classic.jpg',
    extraPrice: 0,
  },
  {
    name: 'Button Long Coat',
    image: '/images/tailor/m_sherwani_button.jpg',
    extraPrice: 750,
  },
  {
    name: 'Double Breast Coat',
    image: '/images/tailor/m_sherwani_double_breast.jpg',
    extraPrice: 1500,
  },
];

export function calculateWaistcoatSherwaniAddonFee(params: {
  waistcoatStyle?: string | null;
  collarStyle?: string | null;
  sherwaniStyle?: string | null;
  stitchMode?: string | null;
}): {
  collarExtra: number;
  sherwaniStyleExtra: number;
  total: number;
} {
  if (params.stitchMode === 'same_as_image') {
    return {
      collarExtra: 0,
      sherwaniStyleExtra: 0,
      total: 0,
    };
  }

  if (params.waistcoatStyle === 'sherwani') {
    const sherwaniStyleExtra =
      SHERWANI_STYLES.find((o) => o.name === params.sherwaniStyle)
        ?.extraPrice ?? 0;
    return {
      collarExtra: 0,
      sherwaniStyleExtra,
      total: sherwaniStyleExtra,
    };
  }

  const collarExtra =
    WAISTCOAT_COLLARS.find((o) => o.name === params.collarStyle)?.extraPrice ??
    0;
  return {
    collarExtra,
    sherwaniStyleExtra: 0,
    total: collarExtra,
  };
}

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
    name: 'Band Collar',
    image: '/images/tailor/m_suit_lapel_band_v2.png',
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
