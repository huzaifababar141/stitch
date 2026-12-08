const URDU_BY_KEY: Record<string, string> = {
  kameezLength: 'قمیض کی لمبائی',
  shirt_length: 'قمیض کی لمبائی',
  frontLength: 'اگلی لمبائی',
  backLength: 'پچھلی لمبائی',
  chest: 'چھاتی',
  bust: 'چھاتی',
  waist: 'کمر',
  hips: 'ہپس / دامن',
  hip: 'ہپس / دامن',
  shoulderWidth: 'تیرا',
  shoulder: 'تیرا',
  sleeveLength: 'بازو کی لمبائی',
  sleeve_length: 'بازو کی لمبائی',
  armhole: 'آرم ہول / مونڈھا',
  wrist: 'کف / کلائی',
  cuff: 'کف / کلائی',
  neckCircumference: 'بین / کالر',
  neck: 'بین / کالر',
  galaDepth: 'گلے کی گہرائی',
  gala_depth: 'گلے کی گہرائی',
  trouserLength: 'شلوار / ٹراؤزر کی لمبائی',
  trouser_length: 'شلوار / ٹراؤزر کی لمبائی',
  trouserWaist: 'شلوار / ٹراؤزر کی کمر',
  waist_bottom: 'شلوار / ٹراؤزر کی کمر',
  seat: 'گھیرا / سیٹ',
  hip_bottom: 'گھیرا / سیٹ',
  thigh: 'ران',
  knee: 'گھٹنا',
  ankle: 'پائنچہ',
  bottom_opening: 'پائنچہ',
  flare: 'فلیئر / گھیرا',
  dupattaLength: 'دوپٹہ کی لمبائی',
  dupattaWidth: 'دوپٹہ کی چوڑائی',
  label: 'پروفائل',
  unit: 'اکائی',
  notes: 'نوٹس',
};

const URDU_BY_LABEL: Record<string, string> = {
  'Kameez Length': 'قمیض کی لمبائی',
  'Kurta / Kameez Length': 'کرتا / قمیض کی لمبائی',
  'Shirt Length': 'قمیض کی لمبائی',
  'Frock / Maxi Length': 'فراک / میکسی کی لمبائی',
  'Frock Length': 'فراک کی لمبائی',
  'Waist Coat Length': 'واسکوٹ کی لمبائی',
  'Coat Length': 'کوٹ کی لمبائی',
  'Coat / Jacket Length': 'کوٹ کی لمبائی',
  'Front Length': 'اگلی لمبائی',
  'Back Length': 'پچھلی لمبائی',
  'Chest / Bust': 'چھاتی',
  'Chest Width': 'چھاتی',
  'Chest Width (Over Shirt)': 'چھاتی',
  Waist: 'کمر',
  'Waist / Stomach': 'کمر / پیٹ',
  'Coat Waist': 'کوٹ کی کمر',
  'Hips / Daman': 'ہپس / دامن',
  Hips: 'ہپس',
  'Hip / Seat': 'ہپس / سیٹ',
  'Hips / Seat': 'ہپس / سیٹ',
  'Hip / Seat Width': 'ہپس / سیٹ',
  'Shoulder (Teera)': 'تیرا',
  'Shoulder Width': 'تیرا',
  'Sleeve Length': 'بازو کی لمبائی',
  'Coat Sleeve Length': 'بازو کی لمبائی',
  Armhole: 'آرم ہول / مونڈھا',
  'Armhole Depth': 'آرم ہول / مونڈھا',
  'Armhole (Mudha)': 'آرم ہول / مونڈھا',
  'Armhole / Bicep': 'آرم ہول / مونڈھا',
  'Bicep / Armhole': 'آرم ہول / مونڈھا',
  'Armhole Opening': 'آرم ہول / مونڈھا',
  'Neck Depth (Gala)': 'گلے کی گہرائی',
  'Gala Depth': 'گلے کی گہرائی',
  'Collar / Neck Fit': 'بین / کالر',
  'Collar / Neck Size': 'بین / کالر',
  'Collar / Ban Size': 'بین / کالر',
  'Neck Circumference': 'بین / کالر',
  'Wrist / Cuff': 'کف / کلائی',
  'Wrist / Cuff Opening': 'کف / کلائی',
  'Cuff Opening': 'کف / کلائی',
  'Sleeve Cuff Opening': 'کف / کلائی',
  'Trouser Length': 'ٹراؤزر کی لمبائی',
  'Shalwar Length': 'شلوار کی لمبائی',
  'Pant Length': 'پینٹ کی لمبائی',
  Waistband: 'کمر / نیفہ',
  'Trouser Waist': 'ٹراؤزر کی کمر',
  'Pant Waist': 'پینٹ کی کمر',
  'Shalwar Waist / Belt': 'شلوار کی کمر / نیفہ',
  'Seat / Ghera': 'گھیرا / سیٹ',
  'Shalwar Ghera (Seat)': 'شلوار گھیرا',
  'Ghera / Seat Width': 'گھیرا',
  'Inseam / Asan Depth': 'آسن کی گہرائی',
  Thigh: 'ران',
  'Thigh Width': 'ران',
  'Thigh Circumference': 'ران',
  Knee: 'گھٹنا',
  'Knee Width': 'گھٹنا',
  'Knee Circumference': 'گھٹنا',
  'Bottom Opening / Paicha': 'پائنچہ',
  'Paicha (Bottom Opening)': 'پائنچہ',
  'Ankle Opening (Paicha)': 'پائنچہ',
  'Ankle (Paicha)': 'پائنچہ',
  'Bottom Opening / Hem': 'پائنچہ / موری',
  'Bottom Opening (Hem)': 'پائنچہ / موری',
};

const ENGLISH_BY_KEY: Record<string, string> = {
  kameezLength: 'Kameez Length',
  shirt_length: 'Kameez Length',
  frontLength: 'Front Length',
  backLength: 'Back Length',
  chest: 'Chest / Bust',
  bust: 'Chest / Bust',
  waist: 'Waist',
  hips: 'Hips / Daman',
  hip: 'Hips / Daman',
  shoulderWidth: 'Shoulder (Teera)',
  shoulder: 'Shoulder (Teera)',
  sleeveLength: 'Sleeve Length',
  sleeve_length: 'Sleeve Length',
  armhole: 'Armhole (Mudha)',
  wrist: 'Wrist / Cuff',
  cuff: 'Wrist / Cuff',
  neckCircumference: 'Collar / Neck',
  neck: 'Collar / Neck',
  galaDepth: 'Neck Depth (Gala)',
  gala_depth: 'Neck Depth (Gala)',
  trouserLength: 'Trouser / Shalwar Length',
  trouser_length: 'Trouser / Shalwar Length',
  trouserWaist: 'Trouser / Shalwar Waist',
  waist_bottom: 'Trouser / Shalwar Waist',
  seat: 'Seat / Ghera',
  hip_bottom: 'Seat / Ghera',
  thigh: 'Thigh',
  knee: 'Knee',
  ankle: 'Ankle (Paicha)',
  bottom_opening: 'Ankle (Paicha)',
  flare: 'Flare / Ghera',
  dupattaLength: 'Dupatta Length',
  dupattaWidth: 'Dupatta Width',
};

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_.-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * Returns separate English and Urdu parts for rich bilingual rendering.
 */
export function splitMeasurementLabel(
  englishLabel: string,
  key?: string
): { english: string; urdu: string | null } {
  const urdu =
    URDU_BY_LABEL[englishLabel] || (key ? URDU_BY_KEY[key] : undefined) || null;
  return { english: englishLabel, urdu };
}

/**
 * Returns separate English and Urdu parts from a measurement snapshot key.
 */
export function splitMeasurementSnapshotKey(key: string): {
  english: string;
  urdu: string | null;
} {
  const english = ENGLISH_BY_KEY[key] || humanizeKey(key);
  const urdu = URDU_BY_KEY[key] || URDU_BY_LABEL[english] || null;
  return { english, urdu };
}

/**
 * Formats an English measurement field label with its Urdu equivalent using " / ".
 */
export function withUrduLabel(englishLabel: string, key?: string): string {
  const { english, urdu } = splitMeasurementLabel(englishLabel, key);
  return urdu ? `${english} / ${urdu}` : english;
}

/**
 * Formats a measurement snapshot key (used in Admin / Super Admin & PDFs) as "English / اردو".
 */
export function formatMeasurementSnapshotKey(key: string): string {
  const { english, urdu } = splitMeasurementSnapshotKey(key);
  return urdu ? `${english} / ${urdu}` : english;
}
