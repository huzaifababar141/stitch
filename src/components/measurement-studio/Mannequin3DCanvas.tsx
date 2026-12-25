'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  MEASUREMENT_ZONES,
  MeasurementZoneKey,
  CameraPose,
} from './measurementGuideData';

export interface Mannequin3DCanvasProps {
  activeZone: MeasurementZoneKey;
  isMale: boolean;
  garmentType?: string;
  cameraPresetOverride?: 'front' | 'back' | null;
  replayNonce?: number;
  reducedMotion?: boolean;
  onSelectField?: (fieldKey: string) => void;
  onUserOrbit?: () => void;
  onWebGLError?: () => void;
}

interface TorsoSlice {
  y: number;
  rx: number;
  rz: number;
  zShift: number;
}

const FEMALE_SLICES: TorsoSlice[] = [
  { y: 0.77, rx: 0.166, rz: 0.114, zShift: -0.006 },
  { y: 0.83, rx: 0.188, rz: 0.13, zShift: -0.01 },
  { y: 0.89, rx: 0.196, rz: 0.136, zShift: -0.012 }, // Fullest hip
  { y: 0.97, rx: 0.162, rz: 0.114, zShift: -0.002 },
  { y: 1.04, rx: 0.136, rz: 0.1, zShift: 0.006 }, // Natural waist
  { y: 1.13, rx: 0.15, rz: 0.112, zShift: 0.008 },
  { y: 1.225, rx: 0.168, rz: 0.125, zShift: 0.01 }, // Bust plane
  { y: 1.31, rx: 0.172, rz: 0.108, zShift: 0.003 },
  { y: 1.368, rx: 0.186, rz: 0.096, zShift: -0.002 }, // Acromion / shoulder
  { y: 1.41, rx: 0.115, rz: 0.072, zShift: 0.0 }, // Trapezius slope
  { y: 1.448, rx: 0.056, rz: 0.054, zShift: 0.002 }, // Neck base
  { y: 1.54, rx: 0.05, rz: 0.048, zShift: 0.002 }, // Neck top
];

const MALE_SLICES: TorsoSlice[] = [
  { y: 0.77, rx: 0.162, rz: 0.112, zShift: -0.005 },
  { y: 0.83, rx: 0.174, rz: 0.12, zShift: -0.007 },
  { y: 0.89, rx: 0.178, rz: 0.124, zShift: -0.008 }, // Hip / seat
  { y: 0.97, rx: 0.166, rz: 0.118, zShift: -0.001 },
  { y: 1.04, rx: 0.158, rz: 0.114, zShift: 0.004 }, // Natural waist
  { y: 1.14, rx: 0.182, rz: 0.128, zShift: 0.006 },
  { y: 1.235, rx: 0.204, rz: 0.138, zShift: 0.008 }, // Chest plane
  { y: 1.315, rx: 0.214, rz: 0.124, zShift: 0.002 },
  { y: 1.372, rx: 0.228, rz: 0.11, zShift: -0.003 }, // Broad shoulder
  { y: 1.415, rx: 0.135, rz: 0.08, zShift: 0.0 }, // Trapezius slope
  { y: 1.452, rx: 0.066, rz: 0.064, zShift: 0.002 }, // Neck base
  { y: 1.545, rx: 0.06, rz: 0.058, zShift: 0.002 }, // Neck top
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function interpolateSlices(slices: TorsoSlice[], y: number): TorsoSlice {
  if (y <= slices[0].y) return slices[0];
  const last = slices[slices.length - 1];
  if (y >= last.y) return last;

  for (let i = 0; i < slices.length - 1; i++) {
    const a = slices[i];
    const b = slices[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = smoothstep(a.y, b.y, y);
      return {
        y,
        rx: a.rx + (b.rx - a.rx) * t,
        rz: a.rz + (b.rz - a.rz) * t,
        zShift: a.zShift + (b.zShift - a.zShift) * t,
      };
    }
  }
  return last;
}

/**
 * Evaluates a point on the continuous sculpted tailor's dress-form torso.
 * theta = 0 is Front (+Z), Math.PI/2 is +X, Math.PI is Back (-Z).
 */
function evaluateTorsoPoint(
  y: number,
  theta: number,
  isMale: boolean,
  bridgeSternum = false
): THREE.Vector3 {
  const slices = isMale ? MALE_SLICES : FEMALE_SLICES;
  const s = interpolateSlices(slices, y);
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  // Subtle anatomical squaring of torso cross-section (fades out at neck)
  const neckFade = 1 - smoothstep(1.38, 1.45, y);
  const superEllipse = 1 + 0.032 * Math.cos(2 * theta) * neckFade;

  let x = s.rx * sinT * superEllipse;
  let z = s.rz * cosT * superEllipse + s.zShift;

  if (!isMale) {
    // Sculpted female couture bust projection
    const bustBellY = Math.exp(-Math.pow((y - 1.22) / 0.068, 2));
    const lateralLobe = bridgeSternum
      ? Math.exp(-Math.pow(Math.max(0, Math.abs(sinT) - 0.45) / 0.3, 2))
      : Math.exp(-Math.pow((Math.abs(sinT) - 0.45) / 0.28, 2));
    if (cosT > 0) {
      z += 0.036 * bustBellY * lateralLobe * Math.pow(cosT, 1.25);
    }
    // Gentle glute contour at hip/seat
    const gluteBellY = Math.exp(-Math.pow((y - 0.87) / 0.075, 2));
    if (cosT < 0) {
      z -=
        0.014 *
        gluteBellY *
        Math.exp(-Math.pow((Math.abs(sinT) - 0.38) / 0.34, 2)) *
        Math.pow(-cosT, 1.3);
    }
  } else {
    // Athletic male pectoral plate & upper-back latissimus contour
    const pecBellY = Math.exp(-Math.pow((y - 1.245) / 0.075, 2));
    const pecLat = bridgeSternum
      ? Math.exp(-Math.pow(Math.max(0, Math.abs(sinT) - 0.44) / 0.34, 2))
      : Math.exp(-Math.pow((Math.abs(sinT) - 0.44) / 0.32, 2));
    if (cosT > 0) {
      z += 0.015 * pecBellY * pecLat * Math.pow(cosT, 1.35);
    }
  }

  // Subtle center-back spine channel (skipped when tape bridges straight across back)
  if (!bridgeSternum && cosT < -0.2) {
    const spineMask =
      smoothstep(0.92, 1.02, y) * (1 - smoothstep(1.34, 1.42, y));
    const groove = Math.exp(-Math.pow(sinT / 0.16, 2));
    z += 0.006 * spineMask * groove * -cosT;
  }

  return new THREE.Vector3(x, y, z);
}

function buildSculptedTorsoGeometry(isMale: boolean): THREE.BufferGeometry {
  const radialSegs = 96;
  const heightSegs = 88;
  const yMin = 0.77;
  const yMax = 1.54;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const y = yMin + (yMax - yMin) * v;

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const pt = evaluateTorsoPoint(y, theta, isMale, false);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(u * 6, v * 8);
    }
  }

  const rowStride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = (iy + 1) * rowStride + ix;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  // Bottom pelvis cap so looking from below never shows hollow interior
  const bottomCenterIdx = positions.length / 3;
  positions.push(0, yMin, -0.005);
  uvs.push(0.5, 0.5);
  for (let ix = 0; ix < radialSegs; ix++) {
    indices.push(bottomCenterIdx, ix + 1, ix);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function getArmCurve(side: 1 | -1, isMale: boolean): THREE.CatmullRomCurve3 {
  const sx = isMale ? 0.224 : 0.184;
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * sx, 1.358, -0.004),
    new THREE.Vector3(side * (sx + 0.032), 1.205, -0.008),
    new THREE.Vector3(side * (sx + 0.048), 1.045, 0.012), // Slight natural elbow bend
    new THREE.Vector3(side * (sx + 0.056), 0.9, 0.04),
    new THREE.Vector3(side * (sx + 0.06), 0.78, 0.062), // Wrist bone
    new THREE.Vector3(side * (sx + 0.061), 0.705, 0.074), // Tapered mannequin hand tip
  ]);
}

function getArmRadiusAt(t: number, isMale: boolean): number {
  const base = isMale
    ? [0.051, 0.046, 0.039, 0.036, 0.028, 0.018]
    : [0.042, 0.037, 0.032, 0.029, 0.023, 0.015];
  const scaled = t * (base.length - 1);
  const idx = Math.min(base.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  return base[idx] + (base[idx + 1] - base[idx]) * smoothstep(0, 1, frac);
}

function getLegCurve(side: 1 | -1, isMale: boolean): THREE.CatmullRomCurve3 {
  const hx = isMale ? 0.088 : 0.09;
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * hx, 0.815, -0.004),
    new THREE.Vector3(side * (hx + 0.003), 0.67, 0.005), // Thigh
    new THREE.Vector3(side * (hx + 0.005), 0.46, 0.006), // Knee
    new THREE.Vector3(side * (hx + 0.005), 0.31, -0.005), // Calf
    new THREE.Vector3(side * (hx + 0.005), 0.145, 0.0), // Ankle / Paicha
  ]);
}

function getLegRadiusAt(t: number, isMale: boolean): number {
  const base = isMale
    ? [0.078, 0.073, 0.052, 0.049, 0.036]
    : [0.082, 0.075, 0.05, 0.047, 0.033];
  const scaled = t * (base.length - 1);
  const idx = Math.min(base.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  return base[idx] + (base[idx + 1] - base[idx]) * smoothstep(0, 1, frac);
}

function buildVariableLimbGeometry(
  curve: THREE.CatmullRomCurve3,
  radiusFn: (t: number) => number,
  tubularSegs = 48,
  radialSegs = 28
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    const r = radiusFn(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const px = center.x + r * (cosP * N.x + sinP * B.x);
      const py = center.y + r * (cosP * N.y + sinP * B.y);
      const pz = center.z + r * (cosP * N.z + sinP * B.z);

      positions.push(px, py, pz);
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  // Smooth rounded end-cap at t = 1
  const tipCenter = curve.getPointAt(1);
  const tipTan = frames.tangents[tubularSegs];
  const tipR = radiusFn(1);
  const tipIdx = positions.length / 3;
  positions.push(
    tipCenter.x + tipTan.x * tipR * 0.45,
    tipCenter.y + tipTan.y * tipR * 0.45,
    tipCenter.z + tipTan.z * tipR * 0.45
  );
  uvs.push(0.5, 1);
  const lastRingStart = tubularSegs * stride;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRingStart + j, tipIdx, lastRingStart + j + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates procedural woven oatmeal-linen canvas texture for the atelier dress form.
 */
function createLinenWeaveTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EFE7DB';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(182, 166, 145, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 128; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates high-DPI golden tailor's measuring tape texture with inch ticks & maroon edge trim.
 */
function createMeasuringTapeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#FDE047');
  grad.addColorStop(0.5, '#FACC15');
  grad.addColorStop(1, '#EAB308');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  // Maroon bespoke border trim
  ctx.fillStyle = '#7E153A';
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillRect(0, 116, 1024, 12);

  // Crisp inch & fraction ticks (16 inches per 1024px cycle => 64px per inch)
  const pxPerInch = 64;
  ctx.strokeStyle = '#451A03';
  ctx.fillStyle = '#451A03';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let x = 0; x < 1024; x += pxPerInch / 4) {
    const step = Math.round((x / (pxPerInch / 4)) % 4);
    const tickH = step === 0 ? 44 : step === 2 ? 30 : 18;
    ctx.lineWidth = step === 0 ? 3.5 : 2;

    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 12 + tickH);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, 116);
    ctx.lineTo(x, 116 - tickH * 0.55);
    ctx.stroke();

    if (step === 0 && x > 0) {
      const inchNum = Math.round(x / pxPerInch);
      ctx.fillText(String(inchNum), x - 18, 72);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  grad.addColorStop(0, 'rgba(30, 20, 24, 0.22)');
  grad.addColorStop(0.55, 'rgba(30, 20, 24, 0.08)');
  grad.addColorStop(1, 'rgba(30, 20, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds a 3D double-sided ribbon mesh along sampled surface points & outward surface normals.
 */
function buildTapeRibbonGeometry(
  points: THREE.Vector3[],
  normals: THREE.Vector3[],
  width = 0.024
): { geometry: THREE.BufferGeometry; totalLength: number } {
  const count = points.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let cumulativeLen = 0;

  for (let i = 0; i < count; i++) {
    const p = points[i];
    if (i > 0) {
      cumulativeLen += p.distanceTo(points[i - 1]);
    }
    const tangent =
      i < count - 1
        ? points[i + 1].clone().sub(p).normalize()
        : p
            .clone()
            .sub(points[i - 1])
            .normalize();
    const normal = normals[i].clone().normalize();
    const side = new THREE.Vector3()
      .crossVectors(tangent, normal)
      .normalize()
      .multiplyScalar(width * 0.5);

    const left = p.clone().add(side);
    const right = p.clone().sub(side);

    positions.push(left.x, left.y, left.z);
    positions.push(right.x, right.y, right.z);

    // 1 studio unit ~= 39.37 inches; 16 inches per texture repeat => ~2.46 repeats per unit
    const uCoord = cumulativeLen * 2.5;
    uvs.push(uCoord, 0);
    uvs.push(uCoord, 1);
  }

  for (let i = 0; i < count - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return { geometry, totalLength: cumulativeLen };
}

function sampleTorsoCircumference(
  yPlane: number,
  isMale: boolean,
  offset = 0.0055,
  samples = 112
): { points: THREE.Vector3[]; normals: THREE.Vector3[] } {
  const points: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const bridge = yPlane > 1.15 && yPlane < 1.3;

  for (let i = 0; i <= samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    const surf = evaluateTorsoPoint(yPlane, theta, isMale, bridge);
    const radialNormal = new THREE.Vector3(
      Math.sin(theta),
      0,
      Math.cos(theta)
    ).normalize();
    points.push(surf.addScaledVector(radialNormal, offset));
    normals.push(radialNormal);
  }

  return { points, normals };
}

function sampleLimbRing(
  curve: THREE.CatmullRomCurve3,
  t: number,
  radius: number,
  offset = 0.0055,
  samples = 72
): { points: THREE.Vector3[]; normals: THREE.Vector3[] } {
  const frames = curve.computeFrenetFrames(60, false);
  const idx = Math.min(60, Math.round(t * 60));
  const center = curve.getPointAt(t);
  const N = frames.normals[idx];
  const B = frames.binormals[idx];

  const points: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const R = radius + offset;

  for (let i = 0; i <= samples; i++) {
    const phi = (i / samples) * Math.PI * 2;
    const dir = new THREE.Vector3()
      .addScaledVector(N, Math.cos(phi))
      .addScaledVector(B, Math.sin(phi))
      .normalize();
    points.push(center.clone().addScaledVector(dir, R));
    normals.push(dir);
  }
  return { points, normals };
}

function buildZoneTapePath(
  zone: MeasurementZoneKey,
  isMale: boolean,
  garmentType?: string
): {
  points: THREE.Vector3[];
  normals: THREE.Vector3[];
  isClosedLoop: boolean;
  highlightY?: [number, number];
} {
  const shoulderX = isMale ? 0.228 : 0.186;
  const rightArm = getArmCurve(1, isMale);
  const rightLeg = getLegCurve(1, isMale);

  switch (zone) {
    case 'neck': {
      const { points, normals } = sampleTorsoCircumference(
        isMale ? 1.462 : 1.458,
        isMale,
        0.0055
      );
      return { points, normals, isClosedLoop: true, highlightY: [1.44, 1.51] };
    }

    case 'chest':
    case 'bust': {
      const yPlane = isMale ? 1.235 : 1.225;
      const { points, normals } = sampleTorsoCircumference(
        yPlane,
        isMale,
        0.006
      );
      return {
        points,
        normals,
        isClosedLoop: true,
        highlightY: [yPlane - 0.045, yPlane + 0.045],
      };
    }

    case 'waist': {
      const { points, normals } = sampleTorsoCircumference(1.04, isMale, 0.006);
      return { points, normals, isClosedLoop: true, highlightY: [1.0, 1.08] };
    }

    case 'waist_bottom': {
      const { points, normals } = sampleTorsoCircumference(
        0.975,
        isMale,
        0.006
      );
      return { points, normals, isClosedLoop: true, highlightY: [0.94, 1.01] };
    }

    case 'hip':
    case 'seat': {
      const { points, normals } = sampleTorsoCircumference(0.89, isMale, 0.006);
      return { points, normals, isClosedLoop: true, highlightY: [0.84, 0.94] };
    }

    case 'armhole': {
      // Closed loop around the right shoulder armscye joint
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const cx = isMale ? 0.205 : 0.168;
      const cy = 1.335;
      const ry = isMale ? 0.078 : 0.068;
      const rz = isMale ? 0.066 : 0.058;
      const samples = 84;
      for (let i = 0; i <= samples; i++) {
        const a = (i / samples) * Math.PI * 2;
        const py = cy + Math.cos(a) * ry;
        const pz = Math.sin(a) * rz - 0.004;
        const px = cx + Math.cos(a) * 0.016;
        const n = new THREE.Vector3(0.35, Math.cos(a), Math.sin(a)).normalize();
        points.push(new THREE.Vector3(px, py, pz));
        normals.push(n);
      }
      return { points, normals, isClosedLoop: true };
    }

    case 'cuff': {
      const t = 0.82;
      const r = getArmRadiusAt(t, isMale);
      const { points, normals } = sampleLimbRing(rightArm, t, r, 0.0055);
      return { points, normals, isClosedLoop: true };
    }

    case 'thigh': {
      const t = 0.22;
      const r = getLegRadiusAt(t, isMale);
      const { points, normals } = sampleLimbRing(rightLeg, t, r, 0.0055);
      return { points, normals, isClosedLoop: true };
    }

    case 'knee': {
      const t = 0.53;
      const r = getLegRadiusAt(t, isMale);
      const { points, normals } = sampleLimbRing(rightLeg, t, r, 0.0055);
      return { points, normals, isClosedLoop: true };
    }

    case 'paicha': {
      const t = 0.96;
      const r = getLegRadiusAt(t, isMale);
      const { points, normals } = sampleLimbRing(rightLeg, t, r, 0.0055);
      return { points, normals, isClosedLoop: true };
    }

    case 'shoulder': {
      // Across upper back from Left Acromion (-X) to Right Acromion (+X)
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const samples = 64;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const xTarget = -shoulderX + u * (shoulderX * 2);
        const arch = Math.sin(u * Math.PI);
        const y = 1.368 + 0.036 * arch;
        // Back surface z at this (x, y)
        const sinT = Math.max(-0.98, Math.min(0.98, xTarget / shoulderX));
        const theta = Math.PI - Math.asin(sinT);
        const surf = evaluateTorsoPoint(y, theta, isMale, true);
        const backNormal = new THREE.Vector3(
          sinT * 0.25,
          0.35,
          -0.9
        ).normalize();
        points.push(
          new THREE.Vector3(xTarget, y, surf.z).addScaledVector(
            backNormal,
            0.007
          )
        );
        normals.push(backNormal);
      }
      return { points, normals, isClosedLoop: false };
    }

    case 'gala': {
      // Straight diagonal neckline drop from High-Point Shoulder (neck base)
      // to upper-chest center neckline (stays cleanly above bust/belly)
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const slices = isMale ? MALE_SLICES : FEMALE_SLICES;
      const yStart = isMale ? 1.432 : 1.428;
      const yEnd = isMale ? 1.328 : 1.315;
      const xStart = isMale ? 0.062 : 0.054;
      const samples = 40;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const y = yStart + u * (yEnd - yStart);
        const xTarget = xStart * (1 - u);
        const s = interpolateSlices(slices, y);
        const sinTheta = Math.max(
          -0.92,
          Math.min(0.92, xTarget / Math.max(s.rx, 0.01))
        );
        const theta = Math.asin(sinTheta);
        const surf = evaluateTorsoPoint(y, theta, isMale, true);
        const n = new THREE.Vector3(sinTheta * 0.25, 0.2, 1).normalize();
        points.push(
          new THREE.Vector3(xTarget, y, surf.z).addScaledVector(n, 0.007)
        );
        normals.push(n);
      }
      return { points, normals, isClosedLoop: false };
    }

    case 'sleeve': {
      // Along outer lateral contour of Right Arm from Shoulder Tip to Wrist
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const samples = 64;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const t = 0.01 + u * 0.82;
        const center = rightArm.getPointAt(t);
        const r = getArmRadiusAt(t, isMale) + 0.007;
        const outDir = new THREE.Vector3(0.94, 0.08, 0.32).normalize();
        points.push(center.clone().addScaledVector(outDir, r));
        normals.push(outDir);
      }
      return { points, normals, isClosedLoop: false };
    }

    case 'length': {
      // High-Point Shoulder -> drapes over front bust/chest apex -> hangs plumb down to garment hem
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const hemY =
        garmentType === 'waistcoat'
          ? 0.84
          : garmentType === 'pant_coat'
            ? 0.77
            : garmentType === 'frock_maxi'
              ? 0.3
              : 0.5;
      const apexY = isMale ? 1.235 : 1.225;
      const xLine = isMale ? 0.072 : 0.068;
      const samples = 76;

      // Measure front-most Z at bust/chest apex so plumb drop hangs straight down cleanly
      const apexTheta = Math.asin(Math.min(0.9, xLine / (isMale ? 0.2 : 0.17)));
      const apexSurf = evaluateTorsoPoint(apexY, apexTheta, isMale, false);
      const plumbZ = apexSurf.z + 0.008;

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const y = 1.442 - u * (1.442 - hemY);
        if (y >= apexY) {
          const s = interpolateSlices(isMale ? MALE_SLICES : FEMALE_SLICES, y);
          const sinVal = Math.min(0.95, xLine / Math.max(0.065, s.rx));
          const theta = Math.asin(sinVal);
          const surf = evaluateTorsoPoint(y, theta, isMale, false);
          const n = new THREE.Vector3(0, 0.22, 1).normalize();
          points.push(
            new THREE.Vector3(xLine, y, Math.max(surf.z + 0.008, surf.z))
          );
          normals.push(n);
        } else {
          // Gravity plumb drop below chest/bust apex
          const surfCheck = evaluateTorsoPoint(
            Math.max(0.78, y),
            0.35,
            isMale,
            false
          );
          const zVal = Math.max(plumbZ, surfCheck.z + 0.008);
          points.push(new THREE.Vector3(xLine, y, zVal));
          normals.push(new THREE.Vector3(0, 0, 1));
        }
      }
      return { points, normals, isClosedLoop: false };
    }

    case 'rise': {
      // Straight vertical tape down center-front from waistband (y=1.00) to crotch point (y=0.775)
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const samples = 36;
      const yStart = 1.0;
      const yEnd = 0.775;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const y = yStart + u * (yEnd - yStart);
        const surf = evaluateTorsoPoint(y, 0, isMale, false);
        const n = new THREE.Vector3(0, -0.15 * u, 1).normalize();
        points.push(new THREE.Vector3(0, y, surf.z).addScaledVector(n, 0.008));
        normals.push(n);
      }
      return { points, normals, isClosedLoop: false };
    }

    case 'trouser': {
      // Side outseam from Waistband (y=0.98) -> Outer Hip -> Outer Right Leg -> Ankle (y=0.15)
      const points: THREE.Vector3[] = [];
      const normals: THREE.Vector3[] = [];
      const samples = 72;
      const outNormal = new THREE.Vector3(1, 0.04, 0.12).normalize();

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const y = 0.985 - u * (0.985 - 0.155);
        if (y >= 0.81) {
          const surf = evaluateTorsoPoint(y, Math.PI * 0.48, isMale, false);
          points.push(surf.addScaledVector(outNormal, 0.007));
        } else {
          const legT = Math.max(0, Math.min(1, (0.815 - y) / (0.815 - 0.145)));
          const c = rightLeg.getPointAt(legT);
          const r = getLegRadiusAt(legT, isMale) + 0.007;
          // Blend smoothly at hip-to-leg transition
          const hipBlend = smoothstep(0.81, 0.74, y);
          const surfHip = evaluateTorsoPoint(
            0.81,
            Math.PI * 0.48,
            isMale,
            false
          );
          const legOuterX = c.x + r;
          const xBlended =
            surfHip.x + 0.007 + (legOuterX - (surfHip.x + 0.007)) * hipBlend;
          points.push(new THREE.Vector3(xBlended, y, c.z + 0.006));
        }
        normals.push(outNormal);
      }
      return { points, normals, isClosedLoop: false };
    }
  }
}

function buildTailorSeamLine(
  theta: number,
  yStart: number,
  yEnd: number,
  isMale: boolean,
  material: THREE.LineBasicMaterial
): THREE.Line {
  const pts: THREE.Vector3[] = [];
  const steps = 56;
  for (let i = 0; i <= steps; i++) {
    const y = yStart + ((yEnd - yStart) * i) / steps;
    const p = evaluateTorsoPoint(y, theta, isMale, false);
    const n = new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta));
    pts.push(p.addScaledVector(n, 0.0014));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(geom, material);
}

function buildHorizontalSeamRing(
  y: number,
  isMale: boolean,
  material: THREE.LineBasicMaterial
): THREE.Line {
  const pts: THREE.Vector3[] = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const p = evaluateTorsoPoint(y, theta, isMale, false);
    const n = new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta));
    pts.push(p.addScaledVector(n, 0.0015));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(geom, material);
}

export default function Mannequin3DCanvas({
  activeZone,
  isMale,
  garmentType,
  cameraPresetOverride,
  replayNonce = 0,
  reducedMotion = false,
  onSelectField,
  onUserOrbit,
  onWebGLError,
}: Mannequin3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectField);
  const onUserOrbitRef = useRef(onUserOrbit);

  useEffect(() => {
    onSelectRef.current = onSelectField;
    onUserOrbitRef.current = onUserOrbit;
  }, [onSelectField, onUserOrbit]);

  // Persistent scene handles across prop updates so camera glides smoothly without remounting WebGL
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    mannequinGroup: THREE.Group;
    tapeGroup: THREE.Group;
    hotspotMeshes: THREE.Mesh[];
    linenMat: THREE.MeshStandardMaterial;
    limbMat: THREE.MeshStandardMaterial;
    walnutMat: THREE.MeshStandardMaterial;
    brassMat: THREE.MeshStandardMaterial;
    seamMat: THREE.LineBasicMaterial;
    tapeMat: THREE.MeshStandardMaterial;
    pinMat: THREE.MeshStandardMaterial;
    glowMat: THREE.MeshBasicMaterial;
    targetCamPose: CameraPose;
    isAutoFraming: boolean;
    tapeAnimStart: number;
    activeTapeIndices: number;
    activeTapeMesh: THREE.Mesh | null;
    activeTipPin: THREE.Mesh | null;
    activePulseRing: THREE.Mesh | null;
    activePoints: THREE.Vector3[];
    builtGender: boolean | null;
  } | null>(null);

  // 1. Mount WebGL Renderer, Lights, Pedestal, & Animation Loop Once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLError?.();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 440;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.08, 12);
    camera.position.set(0.45, 1.22, 1.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 0.62;
    controls.maxDistance = 2.15;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = 2.25;
    controls.target.set(0, 1.15, 0);

    // Three-point Couture Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xfffdf9, 0xe8ddd2, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.1);
    keyLight.position.set(1.6, 2.4, 2.1);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf6f2ff, 0.48);
    fillLight.position.set(-1.8, 1.5, 1.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfde6ee, 0.65);
    rimLight.position.set(-0.9, 2.0, -1.9);
    scene.add(rimLight);

    // Studio Materials
    const linenTex = createLinenWeaveTexture();
    const linenMat = new THREE.MeshStandardMaterial({
      map: linenTex,
      bumpMap: linenTex,
      bumpScale: 0.002,
      roughness: 0.85,
      metalness: 0.02,
    });

    const limbMat = new THREE.MeshStandardMaterial({
      color: 0xf5efe6,
      roughness: 0.62,
      metalness: 0.03,
    });

    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x3b2316,
      roughness: 0.42,
      metalness: 0.08,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc89d54,
      roughness: 0.28,
      metalness: 0.78,
    });

    const seamMat = new THREE.LineBasicMaterial({
      color: 0x5c4738,
      transparent: true,
      opacity: 0.42,
    });

    const tapeTex = createMeasuringTapeTexture();
    const tapeMat = new THREE.MeshStandardMaterial({
      map: tapeTex,
      roughness: 0.42,
      metalness: 0.06,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const pinMat = new THREE.MeshStandardMaterial({
      color: 0x7e153a,
      roughness: 0.25,
      metalness: 0.35,
      emissive: 0x3a0719,
      emissiveIntensity: 0.35,
    });

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x7e153a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Static Atelier Stand & Floor Shadow
    const standGroup = new THREE.Group();
    const shadowTex = createFloorShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.72),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    standGroup.add(shadowPlane);

    const plinthBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.215, 0.032, 48),
      walnutMat
    );
    plinthBase.position.y = 0.018;
    standGroup.add(plinthBase);

    const plinthBrassCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.048, 0.026, 32),
      brassMat
    );
    plinthBrassCollar.position.set(0, 0.045, -0.005);
    standGroup.add(plinthBrassCollar);

    const centerPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.76, 24),
      brassMat
    );
    centerPole.position.set(0, 0.42, -0.005);
    standGroup.add(centerPole);
    scene.add(standGroup);

    const mannequinGroup = new THREE.Group();
    const tapeGroup = new THREE.Group();
    scene.add(mannequinGroup);
    scene.add(tapeGroup);

    const initialPose = MEASUREMENT_ZONES[activeZone].camera;
    engineRef.current = {
      scene,
      camera,
      controls,
      mannequinGroup,
      tapeGroup,
      hotspotMeshes: [],
      linenMat,
      limbMat,
      walnutMat,
      brassMat,
      seamMat,
      tapeMat,
      pinMat,
      glowMat,
      targetCamPose: initialPose,
      isAutoFraming: true,
      tapeAnimStart: performance.now(),
      activeTapeIndices: 0,
      activeTapeMesh: null,
      activeTipPin: null,
      activePulseRing: null,
      activePoints: [],
      builtGender: null,
    };

    const handleControlStart = () => {
      if (engineRef.current) {
        engineRef.current.isAutoFraming = false;
      }
      onUserOrbitRef.current?.();
    };
    controls.addEventListener('start', handleControlStart);

    // Pointer Raycasting for clicking/hovering directly on 3D mannequin zones
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const eng = engineRef.current;
      if (!eng || eng.hotspotMeshes.length === 0) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, eng.camera);
      const hits = raycaster.intersectObjects(eng.hotspotMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (dist > 6) return;
      const eng = engineRef.current;
      if (!eng || eng.hotspotMeshes.length === 0) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, eng.camera);
      const hits = raycaster.intersectObjects(eng.hotspotMeshes, false);
      if (hits.length > 0) {
        const emitField = hits[0].object.userData?.emitField;
        if (typeof emitField === 'string') {
          onSelectRef.current?.(emitField);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);
    renderer.setSize(width, height, false);

    // 60fps Studio Render & Choreography Loop
    let rafId = 0;
    const currentSpherical = new THREE.Spherical();
    const desiredTarget = new THREE.Vector3();
    const offsetVec = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const eng = engineRef.current;
      if (!eng) return;

      // 1. Smooth Camera Glide toward active zone pose
      if (eng.isAutoFraming) {
        const pose = eng.targetCamPose;
        desiredTarget.set(pose.target[0], pose.target[1], pose.target[2]);
        eng.controls.target.lerp(desiredTarget, 0.09);

        offsetVec.copy(eng.camera.position).sub(eng.controls.target);
        currentSpherical.setFromVector3(offsetVec);

        // Shortest angular path around Y axis
        let deltaTheta = pose.azimuth - currentSpherical.theta;
        while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
        while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;

        currentSpherical.theta += deltaTheta * 0.085;
        currentSpherical.phi += (pose.polar - currentSpherical.phi) * 0.085;
        currentSpherical.radius +=
          (pose.distance - currentSpherical.radius) * 0.085;
        currentSpherical.makeSafe();

        offsetVec.setFromSpherical(currentSpherical);
        eng.camera.position.copy(eng.controls.target).add(offsetVec);

        if (
          Math.abs(deltaTheta) < 0.004 &&
          Math.abs(pose.polar - currentSpherical.phi) < 0.004 &&
          Math.abs(pose.distance - currentSpherical.radius) < 0.004 &&
          eng.controls.target.distanceTo(desiredTarget) < 0.003
        ) {
          eng.isAutoFraming = false;
        }
      }

      // 2. Progressive Measuring Tape Wrap / Draw Animation
      if (eng.activeTapeMesh && eng.activeTapeIndices > 0) {
        const duration = reducedMotion ? 1 : 680;
        const rawT = Math.min(
          1,
          Math.max(0, (now - eng.tapeAnimStart) / duration)
        );
        const eased = 1 - Math.pow(1 - rawT, 3); // Cubic ease-out
        const visibleQuads = Math.max(
          1,
          Math.round((eng.activeTapeIndices / 6) * eased)
        );
        eng.activeTapeMesh.geometry.setDrawRange(0, visibleQuads * 6);

        if (eng.activeTipPin && eng.activePoints.length > 1) {
          const ptIdx = Math.min(
            eng.activePoints.length - 1,
            Math.max(0, Math.round((eng.activePoints.length - 1) * eased))
          );
          const tipPos = eng.activePoints[ptIdx];
          eng.activeTipPin.position.copy(tipPos);

          if (eng.activePulseRing) {
            eng.activePulseRing.position.copy(tipPos);
            eng.activePulseRing.lookAt(eng.camera.position);
            const pulse = 1 + 0.45 * Math.sin(now * 0.0055);
            eng.activePulseRing.scale.setScalar(pulse);
            (eng.activePulseRing.material as THREE.MeshBasicMaterial).opacity =
              0.55 - 0.25 * Math.sin(now * 0.0055);
          }
        }
      }

      // Subtle breathing shimmer on active zone glow band
      eng.glowMat.opacity = 0.13 + 0.045 * Math.sin(now * 0.0035);

      eng.controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
        }
      });
      linenTex.dispose();
      tapeTex.dispose();
      shadowTex.dispose();
      linenMat.dispose();
      limbMat.dispose();
      walnutMat.dispose();
      brassMat.dispose();
      seamMat.dispose();
      tapeMat.dispose();
      pinMat.dispose();
      glowMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Rebuild Sculpted Mannequin & Hotspots when Gender (isMale) changes
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || eng.builtGender === isMale) return;
    eng.builtGender = isMale;

    // Dispose previous mannequin meshes
    while (eng.mannequinGroup.children.length > 0) {
      const child = eng.mannequinGroup.children[0];
      eng.mannequinGroup.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry.dispose();
      }
    }
    eng.hotspotMeshes = [];

    // 2A. Sculpted Oatmeal-Linen Torso
    const torsoGeom = buildSculptedTorsoGeometry(isMale);
    const torsoMesh = new THREE.Mesh(torsoGeom, eng.linenMat);
    eng.mannequinGroup.add(torsoMesh);

    // 2B. Turned Walnut & Brass Neck Finial Cap
    const neckTopY = isMale ? 1.545 : 1.54;
    const neckTopR = isMale ? 0.061 : 0.051;
    const woodCap = new THREE.Mesh(
      new THREE.CylinderGeometry(neckTopR * 0.92, neckTopR * 1.02, 0.024, 36),
      eng.walnutMat
    );
    woodCap.position.set(0, neckTopY + 0.01, 0.002);
    eng.mannequinGroup.add(woodCap);

    const finialStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.018, 0.026, 24),
      eng.brassMat
    );
    finialStem.position.set(0, neckTopY + 0.032, 0.002);
    eng.mannequinGroup.add(finialStem);

    const finialKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 24, 24),
      eng.walnutMat
    );
    finialKnob.scale.set(1, 1.18, 1);
    finialKnob.position.set(0, neckTopY + 0.054, 0.002);
    eng.mannequinGroup.add(finialKnob);

    // 2C. Couture Tailor Seam Lines on Torso
    eng.mannequinGroup.add(
      buildTailorSeamLine(0, 0.78, 1.445, isMale, eng.seamMat),
      buildTailorSeamLine(Math.PI, 0.78, 1.445, isMale, eng.seamMat),
      buildTailorSeamLine(0.45, 0.8, 1.37, isMale, eng.seamMat),
      buildTailorSeamLine(-0.45, 0.8, 1.37, isMale, eng.seamMat),
      buildHorizontalSeamRing(1.04, isMale, eng.seamMat)
    );

    // 2D. Articulated Arms & Wooden Shoulder Joint Caps
    const shoulderX = isMale ? 0.224 : 0.184;
    ([-1, 1] as const).forEach((side) => {
      const jointCap = new THREE.Mesh(
        new THREE.SphereGeometry(isMale ? 0.052 : 0.043, 24, 24),
        eng.walnutMat
      );
      jointCap.position.set(side * (shoulderX - 0.005), 1.362, -0.004);
      eng.mannequinGroup.add(jointCap);

      const armCurve = getArmCurve(side, isMale);
      const armGeom = buildVariableLimbGeometry(armCurve, (t) =>
        getArmRadiusAt(t, isMale)
      );
      eng.mannequinGroup.add(new THREE.Mesh(armGeom, eng.limbMat));

      const legCurve = getLegCurve(side, isMale);
      const legGeom = buildVariableLimbGeometry(legCurve, (t) =>
        getLegRadiusAt(t, isMale)
      );
      eng.mannequinGroup.add(new THREE.Mesh(legGeom, eng.limbMat));

      // Subtle ankle end-cap
      const anklePt = legCurve.getPointAt(1);
      const ankleCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.036, 0.022, 24),
        eng.walnutMat
      );
      ankleCap.position.set(anklePt.x, anklePt.y - 0.012, anklePt.z);
      eng.mannequinGroup.add(ankleCap);
    });

    // 2E. Invisible Raycast Hit Zones for Interactive Click-to-Select
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const addHotspot = (
      emitField: string,
      pos: [number, number, number],
      scale: [number, number, number]
    ) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 12), hitMat);
      m.position.set(...pos);
      m.scale.set(...scale);
      m.userData = { emitField };
      eng.mannequinGroup.add(m);
      eng.hotspotMeshes.push(m);
    };

    addHotspot('neck', [0, 1.47, 0], [0.08, 0.06, 0.08]);
    addHotspot('shoulder', [0, 1.38, -0.04], [shoulderX, 0.05, 0.09]);
    addHotspot('bust', [0, 1.23, 0.01], [0.21, 0.08, 0.16]);
    addHotspot('waist', [0, 1.04, 0], [0.17, 0.07, 0.13]);
    addHotspot('hip', [0, 0.89, 0], [0.21, 0.08, 0.15]);
    addHotspot('armhole', [shoulderX, 1.34, 0], [0.07, 0.08, 0.07]);
    addHotspot(
      'sleeve_length',
      [shoulderX + 0.048, 1.05, 0.02],
      [0.06, 0.22, 0.06]
    );
    addHotspot('cuff', [shoulderX + 0.06, 0.78, 0.06], [0.05, 0.05, 0.05]);
    addHotspot('thigh', [0.09, 0.67, 0], [0.09, 0.09, 0.09]);
    addHotspot('knee', [0.09, 0.46, 0], [0.07, 0.07, 0.07]);
    addHotspot('bottom_opening', [0.09, 0.16, 0], [0.06, 0.06, 0.06]);
  }, [isMale]);

  // 3. Update Active Measuring Tape, Zone Highlight, & Target Camera Pose
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    while (eng.tapeGroup.children.length > 0) {
      const child = eng.tapeGroup.children[0];
      eng.tapeGroup.remove(child);
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry.dispose();
      }
    }

    const { points, normals, highlightY } = buildZoneTapePath(
      activeZone,
      isMale,
      garmentType
    );
    const { geometry: tapeGeom } = buildTapeRibbonGeometry(
      points,
      normals,
      0.024
    );
    const totalIndices = tapeGeom.index ? tapeGeom.index.count : 0;

    const tapeMesh = new THREE.Mesh(tapeGeom, eng.tapeMat);
    eng.tapeGroup.add(tapeMesh);

    // Soft glowing highlight band on torso when a torso circumference zone is active
    if (highlightY) {
      const [y0, y1] = highlightY;
      const glowPtsA = sampleTorsoCircumference(y0, isMale, 0.0022, 72);
      const glowPtsB = sampleTorsoCircumference(y1, isMale, 0.0022, 72);
      const bandPos: number[] = [];
      const bandIdx: number[] = [];
      for (let i = 0; i < glowPtsA.points.length; i++) {
        const pa = glowPtsA.points[i];
        const pb = glowPtsB.points[i];
        bandPos.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
      }
      for (let i = 0; i < glowPtsA.points.length - 1; i++) {
        const a = i * 2;
        bandIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      const bandGeom = new THREE.BufferGeometry();
      bandGeom.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(bandPos, 3)
      );
      bandGeom.setIndex(bandIdx);
      eng.tapeGroup.add(new THREE.Mesh(bandGeom, eng.glowMat));
    }

    // Start Anchor Pin & Advancing Tip Pin + Pulse Halo
    const startPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 20, 20),
      eng.pinMat
    );
    startPin.position.copy(points[0]);
    eng.tapeGroup.add(startPin);

    const tipPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 20, 20),
      eng.pinMat
    );
    tipPin.position.copy(points[0]);
    eng.tapeGroup.add(tipPin);

    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.016, 0.024, 32),
      new THREE.MeshBasicMaterial({
        color: 0x7e153a,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pulseRing.position.copy(points[0]);
    eng.tapeGroup.add(pulseRing);

    eng.activeTapeMesh = tapeMesh;
    eng.activeTapeIndices = totalIndices;
    eng.activeTipPin = tipPin;
    eng.activePulseRing = pulseRing;
    eng.activePoints = points;
    eng.tapeAnimStart = performance.now();

    const basePose = MEASUREMENT_ZONES[activeZone].camera;
    if (cameraPresetOverride === 'front') {
      eng.targetCamPose = {
        azimuth: 0,
        polar: 1.48,
        distance: 1.62,
        target: [0, 0.94, 0],
      };
    } else if (cameraPresetOverride === 'back') {
      eng.targetCamPose = {
        azimuth: Math.PI,
        polar: 1.48,
        distance: 1.62,
        target: [0, 0.94, 0],
      };
    } else {
      eng.targetCamPose = basePose;
    }
    eng.isAutoFraming = true;
  }, [activeZone, isMale, garmentType, cameraPresetOverride, replayNonce]);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
