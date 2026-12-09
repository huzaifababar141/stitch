import { describe, it, expect } from '@jest/globals';
import {
  MEASUREMENT_ZONES,
  normalizeMeasurementZone,
} from '@/components/measurement-studio/measurementGuideData';

describe('3D Measurement Guide Zone Mapping & Camera Choreography', () => {
  it('maps every Custom Studio input field ID to its dedicated 3D anatomical zone', () => {
    expect(normalizeMeasurementZone('neck', true)).toBe('neck');
    expect(normalizeMeasurementZone('gala_depth', false)).toBe('gala');
    expect(normalizeMeasurementZone('shoulder', true)).toBe('shoulder');
    expect(normalizeMeasurementZone('bust', false)).toBe('bust');
    expect(normalizeMeasurementZone('bust', true)).toBe('chest');
    expect(normalizeMeasurementZone('chest', true)).toBe('chest');
    expect(normalizeMeasurementZone('waist', false)).toBe('waist');
    expect(normalizeMeasurementZone('hip', false)).toBe('hip');
    expect(normalizeMeasurementZone('hip_bottom', true)).toBe('seat');
    expect(normalizeMeasurementZone('armhole', true)).toBe('armhole');
    expect(normalizeMeasurementZone('sleeve_length', true)).toBe('sleeve');
    expect(normalizeMeasurementZone('cuff', true)).toBe('cuff');
    expect(normalizeMeasurementZone('shirt_length', false)).toBe('length');
    expect(normalizeMeasurementZone('waist_bottom', true)).toBe('waist_bottom');
    expect(normalizeMeasurementZone('thigh', true)).toBe('thigh');
    expect(normalizeMeasurementZone('knee', true)).toBe('knee');
    expect(normalizeMeasurementZone('trouser_length', false)).toBe('trouser');
    expect(normalizeMeasurementZone('bottom_opening', false)).toBe('paicha');
  });

  it('defines finite bounded spherical camera coordinates and non-empty instructions for every zone', () => {
    for (const [key, spec] of Object.entries(MEASUREMENT_ZONES)) {
      expect(spec.key).toBe(key);
      expect(spec.title.length).toBeGreaterThan(2);
      expect(spec.urduTitle.length).toBeGreaterThan(1);
      expect(spec.instruction.length).toBeGreaterThan(10);
      expect(Number.isFinite(spec.camera.azimuth)).toBe(true);
      expect(spec.camera.polar).toBeGreaterThan(0.4);
      expect(spec.camera.polar).toBeLessThan(2.3);
      expect(spec.camera.distance).toBeGreaterThan(0.6);
      expect(spec.camera.distance).toBeLessThan(2.2);
      expect(spec.camera.target).toHaveLength(3);
    }
  });
});
