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
  rise: 'آسن / رائز',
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
  'Rise / Crotch (Asan)': 'آسن / رائز',
  'Rise / Crotch': 'آسن / رائز',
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
  rise: 'Rise / Crotch (Asan)',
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

const NON_DIMENSION_KEYS = new Set([
  'id',
  'userId',
  'unitId',
  'deletedAt',
  'createdAt',
  'updatedAt',
  'previousVersionId',
  'isDefault',
  'aiFlags',
  'aiValidationScore',
  'aiValidatedAt',
  'photoUrls',
  'version',
  'unit',
  'label',
  'notes',
  'referenceImages',
  'images',
  'latitude',
  'longitude',
]);

const TOP_KEYS = [
  'kameezLength',
  'shirt_length',
  'frontLength',
  'backLength',
  'shoulderWidth',
  'shoulder',
  'chest',
  'bust',
  'waist',
  'hips',
  'hip',
  'flare',
  'sleeveLength',
  'sleeve_length',
  'armhole',
  'wrist',
  'cuff',
  'neckCircumference',
  'neck',
  'galaDepth',
  'gala_depth',
] as const;

const BOTTOM_KEYS = [
  'trouserLength',
  'trouser_length',
  'trouserWaist',
  'waist_bottom',
  'rise',
  'seat',
  'hip_bottom',
  'thigh',
  'knee',
  'ankle',
  'bottom_opening',
] as const;

const DUPATTA_KEYS = ['dupattaLength', 'dupattaWidth'] as const;

const TOP_ORDER = new Map<string, number>(TOP_KEYS.map((k, i) => [k, i]));
const BOTTOM_ORDER = new Map<string, number>(BOTTOM_KEYS.map((k, i) => [k, i]));
const DUPATTA_ORDER = new Map<string, number>(
  DUPATTA_KEYS.map((k, i) => [k, i])
);

export interface MeasurementEntry {
  key: string;
  value: unknown;
}

export interface MeasurementGroup {
  id: 'top' | 'bottom' | 'dupatta' | 'other';
  titleEn: string;
  titleUr: string;
  entries: MeasurementEntry[];
}

export interface GroupedMeasurementsResult {
  groups: MeasurementGroup[];
  profileLabel: string | null;
  notes: string | null;
}

function resolveGarmentCategory(
  garmentHint?: string | null,
  notes?: string | null
): string {
  const combined = `${garmentHint || ''} ${notes || ''}`.toLowerCase();
  if (
    combined.includes('pant_coat') ||
    combined.includes('pant coat') ||
    combined.includes('blazer') ||
    /\bcoat\b/.test(combined)
  ) {
    return 'pant_coat';
  }
  if (combined.includes('waistcoat')) {
    return 'waistcoat';
  }
  if (combined.includes('frock') || combined.includes('maxi')) {
    return 'frock_maxi';
  }
  if (combined.includes('kurta') || combined.includes('shirt')) {
    return 'kurta';
  }
  return 'shalwar_kameez';
}

function getGroupTitles(
  garmentHint?: string | null,
  notes?: string | null
): {
  top: { titleEn: string; titleUr: string };
  bottom: { titleEn: string; titleUr: string };
  dupatta: { titleEn: string; titleUr: string };
  other: { titleEn: string; titleUr: string };
} {
  const category = resolveGarmentCategory(garmentHint, notes);

  const topByCategory: Record<string, { titleEn: string; titleUr: string }> = {
    pant_coat: {
      titleEn: 'Coat / Jacket Dimensions',
      titleUr: 'کوٹ کی پیمائش',
    },
    waistcoat: {
      titleEn: 'Waistcoat Dimensions',
      titleUr: 'واسکوٹ کی پیمائش',
    },
    frock_maxi: {
      titleEn: 'Frock / Maxi Dimensions',
      titleUr: 'فراک / میکسی کی پیمائش',
    },
    kurta: {
      titleEn: 'Kurta / Shirt Dimensions',
      titleUr: 'کرتا / قمیض کی پیمائش',
    },
    shalwar_kameez: {
      titleEn: 'Kameez / Upper Dimensions',
      titleUr: 'قمیض کی پیمائش',
    },
  };

  const bottomTitle =
    category === 'pant_coat'
      ? {
          titleEn: 'Pant / Trouser Dimensions',
          titleUr: 'پینٹ / ٹراؤزر کی پیمائش',
        }
      : {
          titleEn: 'Shalwar / Trouser Dimensions',
          titleUr: 'شلوار / ٹراؤزر کی پیمائش',
        };

  return {
    top: topByCategory[category] || topByCategory.shalwar_kameez,
    bottom: bottomTitle,
    dupatta: {
      titleEn: 'Dupatta Dimensions',
      titleUr: 'دوپٹہ کی پیمائش',
    },
    other: {
      titleEn: 'Additional Measurements',
      titleUr: 'اضافی پیمائش',
    },
  };
}

function collectLeafDimensions(
  obj: Record<string, unknown>,
  out: MeasurementEntry[]
): void {
  for (const [k, v] of Object.entries(obj)) {
    if (NON_DIMENSION_KEYS.has(k)) continue;
    if (
      v === null ||
      v === undefined ||
      v === '' ||
      (Array.isArray(v) && v.length === 0)
    ) {
      continue;
    }
    if (typeof v === 'object' && !Array.isArray(v)) {
      collectLeafDimensions(v as Record<string, unknown>, out);
      continue;
    }
    out.push({ key: k, value: v });
  }
}

/**
 * Separates a measurement snapshot into Upper/Kameez, Bottom/Shalwar, Dupatta,
 * and Additional dimensions with category-aware bilingual titles, while keeping
 * profile metadata (`label`, `notes`) and internal fields (`version`, etc.) out
 * of the body measurement grid.
 */
export function groupMeasurementSnapshot(
  snapshot: Record<string, unknown> | null | undefined,
  garmentHint?: string | null
): GroupedMeasurementsResult {
  if (!snapshot || typeof snapshot !== 'object') {
    return { groups: [], profileLabel: null, notes: null };
  }

  const profileLabel =
    typeof snapshot.label === 'string' && snapshot.label.trim().length > 0
      ? snapshot.label.trim()
      : null;
  const notes =
    typeof snapshot.notes === 'string' && snapshot.notes.trim().length > 0
      ? snapshot.notes.trim()
      : null;

  const flatEntries: MeasurementEntry[] = [];
  collectLeafDimensions(snapshot, flatEntries);

  const topEntries: MeasurementEntry[] = [];
  const bottomEntries: MeasurementEntry[] = [];
  const dupattaEntries: MeasurementEntry[] = [];
  const otherEntries: MeasurementEntry[] = [];

  for (const entry of flatEntries) {
    if (TOP_ORDER.has(entry.key)) {
      topEntries.push(entry);
    } else if (BOTTOM_ORDER.has(entry.key)) {
      bottomEntries.push(entry);
    } else if (DUPATTA_ORDER.has(entry.key)) {
      dupattaEntries.push(entry);
    } else {
      otherEntries.push(entry);
    }
  }

  topEntries.sort(
    (a, b) => (TOP_ORDER.get(a.key) ?? 999) - (TOP_ORDER.get(b.key) ?? 999)
  );
  bottomEntries.sort(
    (a, b) =>
      (BOTTOM_ORDER.get(a.key) ?? 999) - (BOTTOM_ORDER.get(b.key) ?? 999)
  );
  dupattaEntries.sort(
    (a, b) =>
      (DUPATTA_ORDER.get(a.key) ?? 999) - (DUPATTA_ORDER.get(b.key) ?? 999)
  );

  const titles = getGroupTitles(garmentHint, notes);
  const groups: MeasurementGroup[] = [];

  if (topEntries.length > 0) {
    groups.push({ id: 'top', ...titles.top, entries: topEntries });
  }
  if (bottomEntries.length > 0) {
    groups.push({ id: 'bottom', ...titles.bottom, entries: bottomEntries });
  }
  if (dupattaEntries.length > 0) {
    groups.push({ id: 'dupatta', ...titles.dupatta, entries: dupattaEntries });
  }
  if (otherEntries.length > 0) {
    groups.push({ id: 'other', ...titles.other, entries: otherEntries });
  }

  return { groups, profileLabel, notes };
}
