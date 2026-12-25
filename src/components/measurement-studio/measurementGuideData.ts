export type MeasurementZoneKey =
  | 'neck'
  | 'gala'
  | 'shoulder'
  | 'chest'
  | 'bust'
  | 'waist'
  | 'hip'
  | 'seat'
  | 'armhole'
  | 'sleeve'
  | 'cuff'
  | 'length'
  | 'waist_bottom'
  | 'rise'
  | 'thigh'
  | 'knee'
  | 'trouser'
  | 'paicha';

export interface CameraPose {
  /** Horizontal orbit angle in radians (0 = front +Z, Math.PI = back -Z, + right +X) */
  azimuth: number;
  /** Vertical polar angle from +Y axis in radians (Math.PI/2 = level) */
  polar: number;
  /** Distance from lookAt target */
  distance: number;
  /** Look-at target [x, y, z] in mannequin studio coordinates */
  target: [number, number, number];
}

export interface MeasurementZoneSpec {
  key: MeasurementZoneKey;
  /** Field key emitted when user clicks this zone on the 3D dummy */
  emitField: string;
  shortLabel: string;
  title: string;
  urduTitle: string;
  instruction: string;
  direction: 'circumference' | 'horizontal' | 'vertical';
  tabGroup: 'upper' | 'lower';
  camera: CameraPose;
}

export const MEASUREMENT_ZONES: Record<
  MeasurementZoneKey,
  MeasurementZoneSpec
> = {
  neck: {
    key: 'neck',
    emitField: 'neck',
    shortLabel: 'Collar',
    title: 'Collar / Neck Size',
    urduTitle: 'بین / گلا',
    instruction:
      'Wrap tape around the base of the neck with one finger of ease.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.32,
      polar: 1.38,
      distance: 0.82,
      target: [0, 1.45, 0],
    },
  },
  gala: {
    key: 'gala',
    emitField: 'gala_depth',
    shortLabel: 'Gala',
    title: 'Neckline Depth (Gala)',
    urduTitle: 'گلا گہرائی',
    instruction:
      'Measure diagonally from shoulder neck point to desired front neckline depth.',
    direction: 'vertical',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.18,
      polar: 1.42,
      distance: 0.85,
      target: [0, 1.36, 0.02],
    },
  },
  shoulder: {
    key: 'shoulder',
    emitField: 'shoulder',
    shortLabel: 'Teera',
    title: 'Shoulder Width (Teera)',
    urduTitle: 'تیرا',
    instruction:
      'Measure across the upper back from left shoulder bone to right shoulder bone.',
    direction: 'horizontal',
    tabGroup: 'upper',
    camera: {
      azimuth: 2.72,
      polar: 1.28,
      distance: 1.05,
      target: [0, 1.37, 0],
    },
  },
  chest: {
    key: 'chest',
    emitField: 'bust',
    shortLabel: 'Chest',
    title: 'Chest Circumference',
    urduTitle: 'چھاتی / چیسٹ',
    instruction:
      'Wrap tape level around the fullest part of the chest with arms relaxed.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.42,
      polar: 1.46,
      distance: 1.08,
      target: [0, 1.22, 0],
    },
  },
  bust: {
    key: 'bust',
    emitField: 'bust',
    shortLabel: 'Bust',
    title: 'Chest / Bust Round',
    urduTitle: 'بسٹ / چھاتی',
    instruction:
      'Wrap tape level across the fullest part of the bust and straight across the back.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.44,
      polar: 1.45,
      distance: 1.06,
      target: [0, 1.22, 0.01],
    },
  },
  waist: {
    key: 'waist',
    emitField: 'waist',
    shortLabel: 'Waist',
    title: 'Natural Waist',
    urduTitle: 'کمر ناپ',
    instruction:
      'Wrap tape around the narrowest part of the natural waistline in relaxed posture.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.4,
      polar: 1.48,
      distance: 1.08,
      target: [0, 1.04, 0],
    },
  },
  hip: {
    key: 'hip',
    emitField: 'hip',
    shortLabel: 'Hips',
    title: 'Hips / Seat Round',
    urduTitle: 'ہپ / گھیرا',
    instruction:
      'Stand with feet together and wrap tape level around the fullest part of the hips.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.48,
      polar: 1.5,
      distance: 1.12,
      target: [0, 0.89, 0],
    },
  },
  seat: {
    key: 'seat',
    emitField: 'hip_bottom',
    shortLabel: 'Seat',
    title: 'Seat / Shalwar Ghera',
    urduTitle: 'شلوار گھیرا',
    instruction:
      'Wrap tape around the fullest pelvis/seat line for comfortable sitting ease.',
    direction: 'circumference',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.52,
      polar: 1.5,
      distance: 1.14,
      target: [0, 0.89, 0],
    },
  },
  armhole: {
    key: 'armhole',
    emitField: 'armhole',
    shortLabel: 'Armhole',
    title: 'Armhole / Mudha',
    urduTitle: 'موڈھا / آرم ہول',
    instruction:
      'Loop tape smoothly under the armpit and over the top of the shoulder joint.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.98,
      polar: 1.42,
      distance: 0.92,
      target: [0.16, 1.29, 0],
    },
  },
  sleeve: {
    key: 'sleeve',
    emitField: 'sleeve_length',
    shortLabel: 'Sleeve',
    title: 'Sleeve Length',
    urduTitle: 'آستین لمبائی',
    instruction:
      'Measure from outer shoulder tip down along the slightly bent elbow to the wrist bone.',
    direction: 'vertical',
    tabGroup: 'upper',
    camera: {
      azimuth: 1.02,
      polar: 1.48,
      distance: 1.28,
      target: [0.18, 1.07, 0.03],
    },
  },
  cuff: {
    key: 'cuff',
    emitField: 'cuff',
    shortLabel: 'Cuff',
    title: 'Wrist / Cuff Opening',
    urduTitle: 'کف / کلائی',
    instruction:
      'Wrap tape around the wrist bone with comfortable cuff clearance.',
    direction: 'circumference',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.88,
      polar: 1.52,
      distance: 0.78,
      target: [0.24, 0.78, 0.06],
    },
  },
  length: {
    key: 'length',
    emitField: 'shirt_length',
    shortLabel: 'Length',
    title: 'Garment Length',
    urduTitle: 'قمیض لمبائی',
    instruction:
      'Measure straight down from high-point shoulder over chest to desired hemline.',
    direction: 'vertical',
    tabGroup: 'upper',
    camera: {
      azimuth: 0.34,
      polar: 1.5,
      distance: 1.65,
      target: [0, 0.98, 0],
    },
  },
  waist_bottom: {
    key: 'waist_bottom',
    emitField: 'waist_bottom',
    shortLabel: 'Pant Waist',
    title: 'Trouser Waist / Tie Line',
    urduTitle: 'شلوار / پینٹ کمر',
    instruction:
      'Wrap tape around the natural trouser waistband or shalwar tie line.',
    direction: 'circumference',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.42,
      polar: 1.5,
      distance: 1.1,
      target: [0, 0.98, 0],
    },
  },
  rise: {
    key: 'rise',
    emitField: 'rise',
    shortLabel: 'Rise',
    title: 'Rise / Crotch (Asan)',
    urduTitle: 'آسن / رائز',
    instruction:
      'Measure vertically from the top of the front waistband straight down to the crotch point.',
    direction: 'vertical',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.16,
      polar: 1.52,
      distance: 0.98,
      target: [0, 0.88, 0.04],
    },
  },
  thigh: {
    key: 'thigh',
    emitField: 'thigh',
    shortLabel: 'Thigh',
    title: 'Thigh Circumference',
    urduTitle: 'ران ناپ',
    instruction:
      'Wrap tape horizontally around the fullest upper part of the thigh.',
    direction: 'circumference',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.48,
      polar: 1.52,
      distance: 1.02,
      target: [0.09, 0.67, 0],
    },
  },
  knee: {
    key: 'knee',
    emitField: 'knee',
    shortLabel: 'Knee',
    title: 'Knee Circumference',
    urduTitle: 'گھٹنا ناپ',
    instruction:
      'Wrap tape level around the center of the knee joint while standing straight.',
    direction: 'circumference',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.48,
      polar: 1.54,
      distance: 0.95,
      target: [0.09, 0.46, 0],
    },
  },
  trouser: {
    key: 'trouser',
    emitField: 'trouser_length',
    shortLabel: 'Outseam',
    title: 'Trouser / Shalwar Length',
    urduTitle: 'شلوار / ٹراؤزر لمبائی',
    instruction:
      'Measure from the side waistband straight down the outer leg to the ankle bone.',
    direction: 'vertical',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.72,
      polar: 1.52,
      distance: 1.56,
      target: [0.06, 0.57, 0],
    },
  },
  paicha: {
    key: 'paicha',
    emitField: 'bottom_opening',
    shortLabel: 'Paicha',
    title: 'Bottom Opening (Paicha)',
    urduTitle: 'پائینچہ',
    instruction:
      'Measure the desired circumference around the ankle cuff / trouser hem.',
    direction: 'circumference',
    tabGroup: 'lower',
    camera: {
      azimuth: 0.48,
      polar: 1.5,
      distance: 0.82,
      target: [0.09, 0.17, 0],
    },
  },
};

export function normalizeMeasurementZone(
  rawField: string | undefined,
  isMale: boolean
): MeasurementZoneKey {
  if (!rawField) return isMale ? 'chest' : 'bust';
  const f = rawField.toLowerCase();

  if (f.includes('gala')) return 'gala';
  if (f.includes('neck') || f.includes('collar') || f.includes('ban'))
    return 'neck';
  if (f.includes('shoulder') || f.includes('teera')) return 'shoulder';
  if (f.includes('cuff') || f.includes('wrist')) return 'cuff';
  if (f.includes('armhole') || f.includes('mudha') || f.includes('bicep'))
    return 'armhole';
  if (f.includes('sleeve')) return 'sleeve';
  if (f.includes('rise') || f.includes('crotch') || f.includes('asan'))
    return 'rise';
  if (f === 'waist_bottom' || f.includes('trouserwaist')) return 'waist_bottom';
  if (f.includes('waist')) return 'waist';
  if (f.includes('thigh')) return 'thigh';
  if (f.includes('knee')) return 'knee';
  if (
    f.includes('paicha') ||
    f.includes('ankle') ||
    f.includes('bottom_opening')
  )
    return 'paicha';
  if (f === 'hip_bottom' || f.includes('seat') || f.includes('ghera'))
    return 'seat';
  if (f.includes('hip') || f.includes('chaak')) return 'hip';
  if (
    f.includes('trouser') ||
    f.includes('shalwar') ||
    f.includes('pant') ||
    f.includes('inseam')
  )
    return 'trouser';
  if (
    f.includes('kameez') ||
    f.includes('shirt') ||
    f.includes('kurta') ||
    f.includes('frock') ||
    f.includes('coat') ||
    f.includes('length')
  )
    return 'length';
  if (f.includes('bust')) return isMale ? 'chest' : 'bust';
  if (f.includes('chest')) return 'chest';

  return isMale ? 'chest' : 'bust';
}
