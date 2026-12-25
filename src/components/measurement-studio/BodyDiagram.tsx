'use client';

import React, { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import {
  Ruler,
  RotateCcw,
  MoveHorizontal,
  MoveVertical,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { MeasurementGarmentType } from '@/hooks/useMeasurementStudio';
import {
  MEASUREMENT_ZONES,
  MeasurementZoneKey,
  normalizeMeasurementZone,
} from './measurementGuideData';

const Mannequin3DCanvas = dynamic(() => import('./Mannequin3DCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-400">
      <Loader2 size={22} className="animate-spin text-[#7E153A]" />
      <span className="text-[11px] font-semibold text-gray-500">
        Loading 3D Form...
      </span>
    </div>
  ),
});

export interface BodyDiagramProps {
  activeField?: string;
  gender?: 'female' | 'male';
  garmentType?: string;
  category?: MeasurementGarmentType;
  onSelectField?: (field: string) => void;
  onOpenGuideModal?: () => void;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function BodyDiagram({
  activeField = 'chest',
  gender = 'female',
  garmentType,
  category,
  onSelectField,
  onOpenGuideModal,
}: BodyDiagramProps) {
  const isMale =
    category === 'men_suit' || category === 'coat' || gender === 'male';

  const activeZone = useMemo(
    () => normalizeMeasurementZone(activeField, isMale),
    [activeField, isMale]
  );
  const zoneSpec = MEASUREMENT_ZONES[activeZone];

  const [webglAvailable, setWebglAvailable] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'front' | 'back' | null>(
    null
  );
  const [replayNonce, setReplayNonce] = useState(0);
  const [hasOrbited, setHasOrbited] = useState(false);

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport());
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      const handler = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    }
  }, []);

  // Whenever activeField changes from an input focus, release manual front/back lock so camera frames the active zone
  useEffect(() => {
    setCameraPreset(null);
  }, [activeZone, isMale]);

  const quickZoneKeys = useMemo<MeasurementZoneKey[]>(() => {
    if (garmentType === 'waistcoat') {
      return ['neck', 'shoulder', 'chest', 'waist', 'armhole', 'length'];
    }
    if (garmentType === 'kameez_only') {
      return isMale
        ? ['neck', 'shoulder', 'chest', 'waist', 'sleeve', 'cuff', 'length']
        : ['gala', 'shoulder', 'bust', 'waist', 'hip', 'sleeve', 'length'];
    }
    if (garmentType === 'pant_coat') {
      return [
        'neck',
        'shoulder',
        'chest',
        'waist',
        'sleeve',
        'length',
        'waist_bottom',
        'rise',
        'thigh',
        'trouser',
        'paicha',
      ];
    }
    return isMale
      ? [
          'neck',
          'shoulder',
          'chest',
          'waist',
          'sleeve',
          'cuff',
          'length',
          'rise',
          'trouser',
          'paicha',
        ]
      : [
          'gala',
          'shoulder',
          'bust',
          'waist',
          'hip',
          'sleeve',
          'length',
          'rise',
          'trouser',
          'paicha',
        ];
  }, [garmentType, isMale]);

  const handleZonePick = (zoneKey: MeasurementZoneKey) => {
    setCameraPreset(null);
    setReplayNonce((n) => n + 1);
    onSelectField?.(MEASUREMENT_ZONES[zoneKey].emitField);
  };

  return (
    <div className="w-full max-w-[340px] flex flex-col gap-2.5 font-sans select-none">
      {/* ── 3D Atelier Mannequin Viewport ── */}
      <div className="relative w-full aspect-[1/1.38] sm:aspect-[1/1.48] rounded-2xl bg-gradient-to-b from-[#FAF7F2] via-[#F5EFE8] to-[#EDE3D7] border border-stone-200/90 shadow-xs overflow-hidden">
        {/* Subtle studio radial spotlight */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.85),transparent_72%)] pointer-events-none" />

        {/* Top Bar: Form Identity + Camera Presets */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1.5 z-10 pointer-events-none">
          <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-stone-700 border border-stone-200/80 shadow-2xs flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {isMale ? "Men's 3D Form" : "Women's 3D Form"}
          </span>

          {webglAvailable && (
            <div className="flex items-center gap-1 bg-white/90 backdrop-blur-md p-0.5 rounded-full border border-stone-200/80 shadow-2xs pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  setCameraPreset(null);
                  setReplayNonce((n) => n + 1);
                }}
                title="Focus active measurement & replay tape"
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                  cameraPreset === null
                    ? 'bg-[#7E153A] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <RotateCcw size={10} />
                Focus
              </button>
              <button
                type="button"
                onClick={() =>
                  setCameraPreset((p) => (p === 'front' ? 'back' : 'front'))
                }
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  cameraPreset !== null
                    ? 'bg-[#7E153A] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {cameraPreset === 'front' ? 'Back' : 'Full'}
              </button>
            </div>
          )}
        </div>

        {/* Interactive 3D Canvas or Graceful 2D Fallback */}
        {webglAvailable ? (
          <div className="w-full h-full">
            <Mannequin3DCanvas
              activeZone={activeZone}
              isMale={isMale}
              garmentType={garmentType}
              cameraPresetOverride={cameraPreset}
              replayNonce={replayNonce}
              reducedMotion={reducedMotion}
              onSelectField={(field) => {
                setCameraPreset(null);
                onSelectField?.(field);
              }}
              onUserOrbit={() => setHasOrbited(true)}
              onWebGLError={() => setWebglAvailable(false)}
            />
          </div>
        ) : (
          <FallbackSilhouetteSVG
            activeZone={activeZone}
            isMale={isMale}
            onSelectZone={handleZonePick}
          />
        )}

        {/* Subtle 360° Orbit Hint (auto-hides once user drags) */}
        {webglAvailable && !hasOrbited && (
          <div className="absolute bottom-2.5 inset-x-0 flex justify-center pointer-events-none z-10">
            <span className="text-[9.5px] font-semibold text-stone-600 bg-white/80 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-stone-200/70">
              Drag to rotate 360° · Tap zone to inspect
            </span>
          </div>
        )}
      </div>

      {/* ── Quick-Jump Body Zone Selector Chips ── */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
        {quickZoneKeys.map((zKey) => {
          const item = MEASUREMENT_ZONES[zKey];
          const isCurrent = activeZone === zKey;
          return (
            <button
              key={zKey}
              type="button"
              onClick={() => handleZonePick(zKey)}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                isCurrent
                  ? 'bg-[#7E153A] text-white border-[#7E153A] shadow-2xs'
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-900'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* ── Active Measurement Instruction Card ── */}
      <div className="bg-white rounded-xl p-3 border border-gray-200/90 shadow-2xs space-y-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-xs font-extrabold text-[#7E153A] leading-snug">
              {zoneSpec.title}
            </span>
            <span className="text-[11px] text-gray-500 font-medium">
              ({zoneSpec.urduTitle})
            </span>
          </div>

          <div className="w-6 h-6 rounded-full bg-red-50 text-[#7E153A] flex items-center justify-center shrink-0">
            {zoneSpec.direction === 'horizontal' ? (
              <MoveHorizontal size={12} />
            ) : zoneSpec.direction === 'vertical' ? (
              <MoveVertical size={12} />
            ) : (
              <Ruler size={12} />
            )}
          </div>
        </div>

        <p className="text-[11px] text-gray-600 leading-relaxed">
          {zoneSpec.instruction}
        </p>

        {onOpenGuideModal && (
          <button
            type="button"
            onClick={onOpenGuideModal}
            className="pt-0.5 text-[11px] font-bold text-[#7E153A] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen size={11} /> Full Measuring Guide
          </button>
        )}
      </div>
    </div>
  );
}

function FallbackSilhouetteSVG({
  activeZone,
  isMale,
  onSelectZone,
}: {
  activeZone: MeasurementZoneKey;
  isMale: boolean;
  onSelectZone: (z: MeasurementZoneKey) => void;
}) {
  const tapeY: Record<MeasurementZoneKey, number> = {
    neck: 62,
    gala: 82,
    shoulder: 78,
    chest: 112,
    bust: 112,
    armhole: 102,
    waist: 150,
    waist_bottom: 168,
    rise: 184,
    hip: 186,
    seat: 186,
    sleeve: 135,
    cuff: 188,
    length: 165,
    thigh: 225,
    knee: 278,
    trouser: 265,
    paicha: 338,
  };
  const y = tapeY[activeZone] || 112;

  return (
    <svg
      viewBox="0 0 200 370"
      className="w-full h-full p-4"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Dress form silhouette fallback when WebGL is disabled */}
      <rect x="94" y="42" width="12" height="16" rx="3" fill="#4A2E1E" />
      <path
        d={
          isMale
            ? 'M58 76 Q100 66 142 76 L136 150 L138 196 Q100 204 62 196 L64 150 Z'
            : 'M66 78 Q100 68 134 78 Q138 114 126 150 Q142 186 136 200 Q100 208 64 200 Q58 186 74 150 Q62 114 66 78 Z'
        }
        fill="#EFE7DB"
        stroke="#B8AA96"
        strokeWidth="2"
        onClick={() => onSelectZone(isMale ? 'chest' : 'bust')}
        className="cursor-pointer"
      />
      <line
        x1="78"
        y1="202"
        x2="78"
        y2="342"
        stroke="#D4C9BA"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <line
        x1="122"
        y1="202"
        x2="122"
        y2="342"
        stroke="#D4C9BA"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <line
        x1="56"
        y1={y}
        x2="144"
        y2={y}
        stroke="#FACC15"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle
        cx="100"
        cy={y}
        r="5"
        fill="#7E153A"
        stroke="#FFFFFF"
        strokeWidth="2"
      />
    </svg>
  );
}
