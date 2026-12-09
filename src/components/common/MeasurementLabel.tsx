'use client';

import React from 'react';
import {
  splitMeasurementLabel,
  splitMeasurementSnapshotKey,
} from '@/lib/constants/measurement-labels';

interface MeasurementLabelProps {
  /** English field label (omit if passing `snapshotKey` only). */
  label?: string;
  /** Optional field key or snapshot key used to resolve Urdu translation. */
  fieldKey?: string;
  /** Treat `fieldKey` as a DB/snapshot key (used in Admin / Super Admin detail). */
  fromSnapshotKey?: boolean;
  /** Optional unit/suffix rendered right after English label, e.g. "(in)" or "*". */
  suffix?: React.ReactNode;
  className?: string;
  urduClassName?: string;
}

/**
 * Renders a crisp bilingual "English / اردو" measurement label with dedicated
 * Noto Naskh Arabic typography, RTL direction, and comfortable sizing so Urdu
 * text stays legible even inside compact form cards and tables.
 */
export function MeasurementLabel({
  label,
  fieldKey,
  fromSnapshotKey = false,
  suffix,
  className = '',
  urduClassName = '',
}: MeasurementLabelProps) {
  const { english, urdu } = fromSnapshotKey
    ? splitMeasurementSnapshotKey(fieldKey || label || '')
    : splitMeasurementLabel(label || '', fieldKey);

  return (
    <span
      className={`inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 ${className}`}
    >
      <span>{english}</span>
      {urdu && (
        <>
          <span className="text-gray-300 font-normal" aria-hidden="true">
            /
          </span>
          <span
            dir="rtl"
            lang="ur"
            className={`font-urdu text-[13px] sm:text-[13.5px] font-semibold text-[#7E153A] ${urduClassName}`}
          >
            {urdu}
          </span>
        </>
      )}
      {suffix}
    </span>
  );
}
