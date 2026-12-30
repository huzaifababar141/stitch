'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Link2,
  Scissors,
  Truck,
  CheckCircle2,
  Ruler,
  MapPin,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Plus,
  Star,
  Briefcase,
  Home,
  Sliders,
  Check,
  Tag,
  AlertCircle,
  User,
  Table2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Image as ImageIcon,
  Boxes,
  Upload,
  X,
  Edit2,
  Copy,
  Landmark,
  CreditCard,
  Clock,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { BANK_TRANSFER_DETAILS } from '@/lib/constants/contact';
import { formatStyleSnapshotEntries } from '@/lib/utils/order-display';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { BodyDiagram } from '@/components/measurement-studio/BodyDiagram';
import { HowToMeasureModal } from '@/components/measurement-studio/HowToMeasureModal';
import { SizeChartModal } from '@/components/measurement-studio/SizeChartModal';
import { ValidationFeedback } from '@/components/measurement-studio/ValidationFeedback';
import { FetchingDetailsModal } from '@/components/common/FetchingDetailsModal';
import { confirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  useMeasurementStudio,
  getProfileGarmentType,
  isProfileMatchingOrder,
  MEN_TROUSER_CODES,
  WOMEN_TROUSER_CODES,
} from '@/hooks/useMeasurementStudio';
import {
  FEMALE_GARMENTS,
  MENS_GARMENTS,
  extractCustomStitchingPrices,
  getStitchingTiers,
  calculateStitchingFee,
  formatPKR,
  PANT_COAT_PIECE_TIERS,
  WAISTCOAT_STYLE_TIERS,
  type StitchingTierKey,
  type ServiceType,
  type PantCoatPieceOption,
  type WaistcoatStyleOption,
} from '@/lib/constants/pricing';
import {
  WOMEN_COLLARS,
  WOMEN_CUFFS,
  WOMEN_DAMANS,
  WOMEN_SLEEVES,
  WOMEN_SHIRT_FRONT_OPENINGS,
  WOMEN_SHIRT_SLEEVE_TYPES,
  WOMEN_TROUSERS,
  WOMEN_SHALWARS,
  MEN_COLLARS,
  MEN_CUFFS,
  MEN_DAMANS,
  MEN_TROUSERS,
  MEN_SHALWARS,
  WAISTCOAT_COLLARS,
  WAISTCOAT_SLEEVES,
  SHERWANI_STYLES,
  PANT_COAT_STYLES,
  PANT_COAT_LAPELS,
  PANT_COAT_POCKETS,
  MENS_CHEST_POCKETS,
  MENS_SIDE_POCKETS,
  MENS_BOTTOM_POCKETS,
  PANT_COAT_CUFFS,
  PANT_COAT_VENTS,
  PANT_COAT_TROUSER_DESIGNS,
  FROCK_NECKLINES,
  FROCK_SLEEVES,
  FROCK_STYLES,
  FROCK_DAMANS,
  calculateFrockAddonFee,
  calculatePantCoatAddonFee,
  calculateWaistcoatSherwaniAddonFee,
  calculateWomenOnlyShirtAddonFee,
  calculateWomenSuitAddonFee,
  calculateMenSuitAddonFee,
} from '@/lib/constants/customizations';

function normalizeGarmentTypeForGender(
  rawType: string | null | undefined,
  targetGender: 'female' | 'male'
): string | null {
  const raw = (rawType || '').trim().toLowerCase();
  if (!raw) return null;

  const validKeys = (
    targetGender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS
  ).map((g) => g.key);
  if (validKeys.includes(raw)) return raw;

  if (targetGender === 'male') {
    if (
      raw === 'shalwar_kameez' ||
      raw === 'kurta' ||
      raw === 'kurta_only' ||
      raw === 'kameez_only' ||
      raw === 'kameez'
    ) {
      return 'full_suit';
    }
    return null;
  }

  if (raw === 'shalwar_kameez') return 'full_suit';
  if (raw === 'kurta' || raw === 'kurta_only' || raw === 'kameez') {
    return 'kameez_only';
  }
  if (raw === 'frock' || raw === 'maxi') return 'frock_maxi';
  return null;
}

// ─── Main New Order Wizard Content ──────────────────────────────────────────

function NewOrderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  // Wizard Step Control (1: Fabric -> 2: Tier -> 3: Style -> 4: Fit -> 5: Address -> 6: Review)
  const [currentStep, _setCurrentStep] = useState(1);
  const [stepDirection, setStepDirection] = useState<'forward' | 'back'>(
    'forward'
  );
  const setCurrentStep = (next: number) => {
    setStepDirection(next >= currentStep ? 'forward' : 'back');
    _setCurrentStep(next);
  };

  // ── Step 1: Service Type, Product / Fabric Link & Gender ──
  const [serviceType, setServiceType] = useState<ServiceType>('stitching');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [productUrl, setProductUrl] = useState('');
  const [parsing, setParsing] = useState(false);
  const [isFetchingModalOpen, setIsFetchingModalOpen] = useState(false);
  const [fetchSuccess, setFetchSuccess] = useState(false);
  const [fetchErrorDialog, setFetchErrorDialog] = useState<{
    open: boolean;
    message: string;
  }>({ open: false, message: '' });
  const [parsedProduct, setParsedProduct] = useState<any | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [manualTitle, setManualTitle] = useState('');
  const [manualBrand, setManualBrand] = useState('');
  const [manualPrice, setManualPrice] = useState<number | ''>('');
  const [manualFabric, setManualFabric] = useState('');

  // ── Step 2: Stitching Tier & Step 3: Styling Mode / Customization ──
  const [stitchingTier, setStitchingTier] =
    useState<StitchingTierKey>('standard');
  const [stitchMode, setStitchMode] = useState<
    'same_as_image' | 'custom' | null
  >('custom');
  const [showRateCard, setShowRateCard] = useState(false);
  const [garmentType, setGarmentType] = useState('full_suit');
  // Women's Styles
  const [neckStyle, setNeckStyle] = useState('Round');
  const [frockSleeveType, setFrockSleeveType] = useState<
    'with_sleeves' | 'sleeveless'
  >('with_sleeves');
  const [womenSleeveType, setWomenSleeveType] = useState<
    'with_sleeves' | 'sleeveless'
  >('with_sleeves');
  const [womenSleeveLength, setWomenSleeveLength] = useState<
    'Half sleeve' | 'Three Quarter' | 'Full sleeve'
  >('Full sleeve');
  const [shirtFrontOpening, setShirtFrontOpening] = useState<string>('');
  const [shirtSleeveType, setShirtSleeveType] = useState<string>(
    WOMEN_SHIRT_SLEEVE_TYPES[0].name
  );
  const [frockStyle, setFrockStyle] = useState('A-Line');
  // Men's / Women's Styles
  const [collarStyle, setCollarStyle] = useState('Band Collar');
  const [cuffStyle, setCuffStyle] = useState('Straight Sleeve');
  const [waistcoatStyle, setWaistcoatStyle] =
    useState<WaistcoatStyleOption>('waistcoat');
  const [sherwaniStyle, setSherwaniStyle] = useState(SHERWANI_STYLES[0].name);
  const [waistcoatSleeveType, setWaistcoatSleeveType] = useState<
    'sleeveless' | 'full_sleeves'
  >('sleeveless');
  const [pocketStyle, setPocketStyle] = useState(
    'No Chest Pocket · Single Side Pocket (Right) · No Pocket'
  );
  const [mensChestPocket, setMensChestPocket] = useState('No Chest Pocket');
  const [mensSidePocket, setMensSidePocket] = useState(
    'Single Side Pocket (Right)'
  );
  const [mensBottomPocket, setMensBottomPocket] = useState('No Pocket');
  // Pant Coat Styles
  const [pantCoatPieces, setPantCoatPieces] =
    useState<PantCoatPieceOption>('2_piece');
  const [pantCoatActiveTab, setPantCoatActiveTab] = useState<
    'coat' | 'trouser'
  >('coat');
  const [pantCoatStyle, setPantCoatStyle] = useState(
    'Single-Breasted 2 Button'
  );
  const [pantCoatLapel, setPantCoatLapel] = useState('Notch Lapel');
  const [pantCoatPocket, setPantCoatPocket] = useState('Straight Flap Pocket');
  const [pantCoatCuff, setPantCoatCuff] = useState('Button Cuff');
  const [pantCoatVent, setPantCoatVent] = useState('Double Vent');
  const [pantCoatTrouserFit, setPantCoatTrouserFit] = useState('Straight Fit');
  const [pantCoatTrouserWaist, setPantCoatTrouserWaist] =
    useState('Belt Loops');
  const [pantCoatTrouserPocket, setPantCoatTrouserPocket] =
    useState('Side Slant Pockets');
  const [pantCoatTrouserBottom, setPantCoatTrouserBottom] =
    useState('Plain Hem');
  // Shared / General Styles
  const [sleeveStyle, setSleeveStyle] = useState('Full Sleeve');
  const [fitType, setFitType] = useState('Regular Fit');
  const [damanStyle, setDamanStyle] = useState('Straight');
  const [bottomType, setBottomType] = useState<'trouser' | 'shalwar'>(
    'trouser'
  );
  const [trouserStyle, setTrouserStyle] = useState('Straight Trouser');
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Staged customer design reference photos (in-memory only until order is placed)
  const MAX_DESIGN_PHOTOS = 4;
  const MAX_DESIGN_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB
  const [stagedDesignPhotos, setStagedDesignPhotos] = useState<
    { id: string; file: File; previewUrl: string }[]
  >([]);
  const [existingReferenceUrls, setExistingReferenceUrls] = useState<string[]>(
    []
  );
  const [expandedBagId, setExpandedBagId] = useState<string | null>(null);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(
    null
  );
  const [bagItems, setBagItems] = useState<
    Array<{
      bagItemId: string;
      serviceType?: ServiceType;
      title: string;
      brand: string;
      image: string | null;
      garmentLabel: string;
      tierLabel: string;
      measurementLabel?: string;
      isInHouseStock: boolean;
      productId?: string;
      fabricPrice: number;
      stitchingFee: number;
      addonFee: number;
      subtotal: number;
      orderItemPayload: Record<string, any>;
      referenceImageUrls: string[];
      formSnapshot?: Record<string, any>;
    }>
  >([]);
  const [addingToBag, setAddingToBag] = useState(false);
  const [showAddSuitChoices, setShowAddSuitChoices] = useState(false);

  const ORDER_BAG_STORAGE_KEY = 'suidhagaa_order_bag_v1';
  const ORDER_BAG_ADDRESS_STORAGE_KEY = 'suidhagaa_order_bag_address_v1';
  const ORDER_BAG_RETURN_STEP_KEY = 'suidhagaa_order_bag_return_step_v1';

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(ORDER_BAG_STORAGE_KEY);
      const hasProductIdParam = Boolean(searchParams.get('productId'));
      const returnStep = sessionStorage.getItem(ORDER_BAG_RETURN_STEP_KEY);

      if (hasProductIdParam) {
        sessionStorage.removeItem(ORDER_BAG_RETURN_STEP_KEY);
      }

      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBagItems(parsed);
          if (!hasProductIdParam && returnStep === '6') {
            sessionStorage.removeItem(ORDER_BAG_RETURN_STEP_KEY);
            setCurrentStep(6);
          }
        }
      }
    } catch {
      // Ignore corrupt storage
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistBag = (next: typeof bagItems) => {
    setBagItems(next);
    try {
      if (next.length === 0) {
        sessionStorage.removeItem(ORDER_BAG_STORAGE_KEY);
        sessionStorage.removeItem(ORDER_BAG_ADDRESS_STORAGE_KEY);
        sessionStorage.removeItem(ORDER_BAG_RETURN_STEP_KEY);
      } else {
        sessionStorage.setItem(ORDER_BAG_STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // Ignore storage quota errors
    }
  };
  const designFileInputRef = useRef<HTMLInputElement | null>(null);
  const stagedPhotosRef = useRef<
    { id: string; file: File; previewUrl: string }[]
  >([]);
  const inFlightUploadedUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    stagedPhotosRef.current = stagedDesignPhotos;
  }, [stagedDesignPhotos]);

  useEffect(() => {
    const flushUncommittedUploads = () => {
      const pending = inFlightUploadedUrlsRef.current;
      if (pending.length === 0) return;
      inFlightUploadedUrlsRef.current = [];
      fetch('/api/upload/design-reference', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: pending }),
        keepalive: true,
      }).catch(() => {});
    };

    window.addEventListener('pagehide', flushUncommittedUploads);
    return () => {
      window.removeEventListener('pagehide', flushUncommittedUploads);
      flushUncommittedUploads();
      stagedPhotosRef.current.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const formatPhotoSize = (bytes: number) =>
    bytes < 1024 * 100
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  const handleDesignPhotosSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const allowedTypes = new Set([
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
    ]);

    const remainingSlots =
      MAX_DESIGN_PHOTOS -
      existingReferenceUrls.length -
      stagedDesignPhotos.length;
    if (remainingSlots <= 0) {
      toast({
        title: 'Maximum Photos Reached',
        description: `You can attach up to ${MAX_DESIGN_PHOTOS} design photos.`,
        variant: 'destructive',
      });
      return;
    }

    const accepted: { id: string; file: File; previewUrl: string }[] = [];

    for (const file of selectedFiles) {
      if (accepted.length >= remainingSlots) {
        toast({
          title: 'Maximum 4 Photos Allowed',
          description: `Only the first ${MAX_DESIGN_PHOTOS} valid photos were kept.`,
          variant: 'destructive',
        });
        break;
      }

      if (file.size <= 0) {
        toast({
          title: 'Empty File',
          description: `"${file.name}" is empty and cannot be attached.`,
          variant: 'destructive',
        });
        continue;
      }

      if (!allowedTypes.has(file.type.toLowerCase())) {
        toast({
          title: 'Unsupported Image Format',
          description: `"${file.name}" must be a JPG, PNG, or WebP image.`,
          variant: 'destructive',
        });
        continue;
      }

      if (file.size > MAX_DESIGN_PHOTO_BYTES) {
        toast({
          title: 'Photo Exceeds 2 MB Limit',
          description: `"${file.name}" is ${formatPhotoSize(file.size)}. Each photo must be 2 MB or smaller.`,
          variant: 'destructive',
        });
        continue;
      }

      const isDuplicate =
        stagedDesignPhotos.some(
          (p) =>
            p.file.name === file.name &&
            p.file.size === file.size &&
            p.file.lastModified === file.lastModified
        ) ||
        accepted.some(
          (p) =>
            p.file.name === file.name &&
            p.file.size === file.size &&
            p.file.lastModified === file.lastModified
        );
      if (isDuplicate) continue;

      accepted.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (accepted.length > 0) {
      setStagedDesignPhotos((prev) => [...prev, ...accepted]);
    }
  };

  const handleRemoveDesignPhoto = (id: string) => {
    setStagedDesignPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  // Handler for Gender Switching
  const handleGenderChange = (newGender: 'female' | 'male') => {
    setGender(newGender);
    setGenderDefaults(newGender);
    setSelectedTrouserCode(newGender === 'male' ? 'P-32' : 'T-30');
    if (newGender === 'male') {
      setGarmentType('full_suit');
      setWaistcoatStyle('waistcoat');
      setSherwaniStyle(SHERWANI_STYLES[0].name);
      setWaistcoatSleeveType('sleeveless');
      setCollarStyle('Classic V Neck Collar');
      setCuffStyle('Plain Sleeve');
      setSleeveStyle('Full Sleeve');
      setPocketStyle(
        'No Chest Pocket · Single Side Pocket (Right) · No Pocket'
      );
      setMensChestPocket('No Chest Pocket');
      setMensSidePocket('Single Side Pocket (Right)');
      setMensBottomPocket('No Pocket');
      setDamanStyle('Straight');
      setBottomType('shalwar');
      setTrouserStyle('Classic Shalwar');
      setFitType('Regular Fit');
    } else {
      setGarmentType('full_suit');
      setCollarStyle('Band Collar');
      setCuffStyle('Straight Sleeve');
      setNeckStyle('Round');
      setFrockSleeveType('with_sleeves');
      setWomenSleeveType('with_sleeves');
      setWomenSleeveLength('Full sleeve');
      setShirtFrontOpening('');
      setShirtSleeveType(WOMEN_SHIRT_SLEEVE_TYPES[0].name);
      setSleeveStyle('Full sleeve');
      setFrockStyle('A-Line');
      setDamanStyle('Straight');
      setBottomType('trouser');
      setTrouserStyle('Straight Trouser');
      setFitType('Regular Fit');
    }
  };

  // ── Step 3: Measurement Profile ──
  const [savedProfiles, setSavedProfiles] = useState<any[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(
    null
  );
  const [loadingProfiles, setLoadingProfiles] = useState(true);

  // Fallback / Custom Measurements
  const {
    unit,
    toggleUnit,
    activeField,
    setActiveField,
    measurements,
    updateMeasurement,
    applyPreset,
    setGenderDefaults,
  } = useMeasurementStudio(gender);

  const [activeTab, setActiveTab] = useState<'shirt' | 'trouser'>('shirt');
  const [reviewedLowerTab, setReviewedLowerTab] = useState(false);
  const customStudioRef = useRef<HTMLDivElement | null>(null);
  const skipLowerTabResetRef = useRef(false);
  const [selectedTrouserCode, setSelectedTrouserCode] = useState<string | null>(
    'P-32'
  );
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [showHowToMeasure, setShowHowToMeasure] = useState(false);

  // Garment Part Modifiers: Only show trouser/cuff where applicable
  const hasTrouser =
    garmentType !== 'kameez_only' &&
    garmentType !== 'waistcoat' &&
    garmentType !== 'frock_maxi' &&
    !(garmentType === 'pant_coat' && pantCoatPieces === 'only_coat');

  const lowerTabShortLabel =
    garmentType === 'pant_coat'
      ? 'Pant'
      : bottomType === 'shalwar'
        ? 'Shalwar'
        : 'Trouser';
  const lowerTabLabel = `${lowerTabShortLabel} Dimensions`;

  const hasSleeves =
    garmentType === 'waistcoat'
      ? waistcoatSleeveType === 'full_sleeves'
      : garmentType === 'frock_maxi'
        ? frockSleeveType === 'with_sleeves'
        : gender === 'female'
          ? womenSleeveType === 'with_sleeves'
          : true;

  useEffect(() => {
    if (!hasTrouser && activeTab === 'trouser') {
      setActiveTab('shirt');
    }
  }, [hasTrouser, activeTab]);

  useEffect(() => {
    if (skipLowerTabResetRef.current) {
      skipLowerTabResetRef.current = false;
      return;
    }
    setReviewedLowerTab(false);
  }, [garmentType, bottomType, gender]);

  // Ensure active styles match available options for current gender, garment type & bottom type
  useEffect(() => {
    if (gender === 'female') {
      if (garmentType === 'frock_maxi') {
        if (!FROCK_NECKLINES.some((n) => n.name === neckStyle)) {
          setNeckStyle(FROCK_NECKLINES[0].name);
        }
        if (!FROCK_SLEEVES.some((s) => s.name === sleeveStyle)) {
          setSleeveStyle(FROCK_SLEEVES[0].name);
        }
        if (!FROCK_STYLES.some((s) => s.name === frockStyle)) {
          setFrockStyle(FROCK_STYLES[0].name);
        }
        if (!FROCK_DAMANS.some((d) => d.name === damanStyle)) {
          setDamanStyle(FROCK_DAMANS[0].name);
        }
      } else {
        if (!WOMEN_COLLARS.some((c) => c.name === collarStyle)) {
          setCollarStyle(WOMEN_COLLARS[0].name);
        }
        if (!WOMEN_CUFFS.some((c) => c.name === cuffStyle)) {
          setCuffStyle(WOMEN_CUFFS[0].name);
        }
        if (!WOMEN_SLEEVES.some((s) => s.name === womenSleeveLength)) {
          setWomenSleeveLength('Full sleeve');
        }
        if (
          garmentType === 'kameez_only' &&
          !WOMEN_SHIRT_SLEEVE_TYPES.some((s) => s.name === shirtSleeveType)
        ) {
          setShirtSleeveType(WOMEN_SHIRT_SLEEVE_TYPES[0].name);
        }
      }
      if (bottomType === 'shalwar') {
        if (!WOMEN_SHALWARS.some((s) => s.name === trouserStyle)) {
          setTrouserStyle(WOMEN_SHALWARS[0].name);
        }
      } else {
        if (!WOMEN_TROUSERS.some((t) => t.name === trouserStyle)) {
          setTrouserStyle(WOMEN_TROUSERS[0].name);
        }
      }
      if (garmentType !== 'frock_maxi') {
        if (!WOMEN_DAMANS.some((d) => d.name === damanStyle)) {
          setDamanStyle(WOMEN_DAMANS[0].name);
        }
      }
    } else {
      if (garmentType === 'waistcoat') {
        if (!WAISTCOAT_COLLARS.some((c) => c.name === collarStyle)) {
          setCollarStyle(WAISTCOAT_COLLARS[0].name);
        }
        if (!SHERWANI_STYLES.some((s) => s.name === sherwaniStyle)) {
          setSherwaniStyle(SHERWANI_STYLES[0].name);
        }
        if (!WAISTCOAT_SLEEVES.some((s) => s.name === cuffStyle)) {
          setCuffStyle(WAISTCOAT_SLEEVES[0].name);
        }
      } else if (garmentType === 'pant_coat') {
        if (bottomType !== 'trouser') {
          setBottomType('trouser');
        }
        if (!PANT_COAT_STYLES.some((s) => s.name === pantCoatStyle)) {
          setPantCoatStyle(PANT_COAT_STYLES[0].name);
        }
        if (!PANT_COAT_LAPELS.some((l) => l.name === pantCoatLapel)) {
          setPantCoatLapel(PANT_COAT_LAPELS[0].name);
        }
        if (
          !PANT_COAT_TROUSER_DESIGNS.some((t) => t.name === pantCoatTrouserFit)
        ) {
          setPantCoatTrouserFit(PANT_COAT_TROUSER_DESIGNS[0].name);
        }
      } else {
        if (!MEN_COLLARS.some((c) => c.name === collarStyle)) {
          setCollarStyle(MEN_COLLARS[0].name);
        }
        if (!MEN_CUFFS.some((c) => c.name === cuffStyle)) {
          setCuffStyle(MEN_CUFFS[0].name);
        }
        if (!MEN_DAMANS.some((d) => d.name === damanStyle)) {
          setDamanStyle(MEN_DAMANS[0].name);
        }
      }
      if (bottomType === 'shalwar') {
        if (!MEN_SHALWARS.some((s) => s.name === trouserStyle)) {
          setTrouserStyle(MEN_SHALWARS[0].name);
        }
      } else {
        if (!MEN_TROUSERS.some((t) => t.name === trouserStyle)) {
          setTrouserStyle(MEN_TROUSERS[0].name);
        }
      }
    }
  }, [
    gender,
    garmentType,
    bottomType,
    collarStyle,
    cuffStyle,
    trouserStyle,
    neckStyle,
    sleeveStyle,
    womenSleeveLength,
    frockStyle,
    damanStyle,
    pantCoatStyle,
    pantCoatLapel,
    pantCoatTrouserFit,
    sherwaniStyle,
    shirtSleeveType,
  ]);

  // Apply Trouser Code Handler
  const handleSelectTrouserCode = (item: any) => {
    setSelectedTrouserCode(item.code);
    Object.entries(item.measurements).forEach(([k, v]) => {
      updateMeasurement(
        k,
        unit === 'cm'
          ? (parseFloat(v as string) * 2.54).toFixed(1)
          : (v as string)
      );
    });
    toast({
      title: `Trouser Code ${item.code} Applied`,
      description: `Dimensions: Length ${item.measurements.trouser_length}" · Waist ${item.measurements.waist_bottom}" · Paicha ${item.measurements.bottom_opening}"`,
    });
  };

  // ── Step 4: Delivery Address ──
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [customLabel, setCustomLabel] = useState('Home');
  const [customFullName, setCustomFullName] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customAddressLine1, setCustomAddressLine1] = useState('');
  const [customCity, setCustomCity] = useState('Lahore');
  const [customProvince, setCustomProvince] = useState('Punjab');
  const [customLandmark, setCustomLandmark] = useState('');

  useEffect(() => {
    try {
      const rawAddr = sessionStorage.getItem(ORDER_BAG_ADDRESS_STORAGE_KEY);
      if (rawAddr) {
        const addr = JSON.parse(rawAddr);
        if (addr && typeof addr === 'object') {
          if (typeof addr.selectedAddressId === 'string') {
            setSelectedAddressId(addr.selectedAddressId);
          }
          if (typeof addr.customFullName === 'string') {
            setCustomFullName(addr.customFullName);
          }
          if (typeof addr.customPhone === 'string') {
            setCustomPhone(addr.customPhone);
          }
          if (typeof addr.customAddressLine1 === 'string') {
            setCustomAddressLine1(addr.customAddressLine1);
          }
          if (typeof addr.customCity === 'string') {
            setCustomCity(addr.customCity);
          }
          if (typeof addr.customProvince === 'string') {
            setCustomProvince(addr.customProvince);
          }
          if (typeof addr.customLandmark === 'string') {
            setCustomLandmark(addr.customLandmark);
          }
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  }, []);

  // ── Step 5: Pricing & Submission ──
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const ONLINE_PAYMENT_ENABLED =
    process.env.NEXT_PUBLIC_ENABLE_ONLINE_PAYMENT === 'true';
  const [paymentMethod, setPaymentMethod] = useState<
    'safepay' | 'bank_transfer'
  >(ONLINE_PAYMENT_ENABLED ? 'safepay' : 'bank_transfer');
  const [paymentProofUrl, setPaymentProofUrl] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [attachingStock, setAttachingStock] = useState<boolean>(() =>
    Boolean(searchParams.get('productId'))
  );

  // Fetch saved profiles and addresses
  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    const loadUserData = async () => {
      try {
        const [profilesRes, addressesRes] = await Promise.all([
          fetch('/api/measurements').catch(() => null),
          fetch('/api/users/addresses').catch(() => null),
        ]);

        if (profilesRes && profilesRes.ok) {
          const pJson = await profilesRes.json();
          const items = Array.isArray(pJson.data)
            ? pJson.data
            : Array.isArray(pJson)
              ? pJson
              : [];
          if (!isMounted) return;
          setSavedProfiles(items);
          const matching = items.filter((p: any) =>
            isProfileMatchingOrder(p, gender, garmentType)
          );
          const defaultProfile =
            matching.find((p: any) => p.isDefault) || matching[0];
          if (defaultProfile) {
            setSelectedProfileId(defaultProfile.id);
          } else {
            setSelectedProfileId('custom');
          }
        } else {
          if (!isMounted) return;
          setSelectedProfileId('custom');
        }

        if (addressesRes && addressesRes.ok) {
          const aJson = await addressesRes.json();
          const items = Array.isArray(aJson.data)
            ? aJson.data
            : Array.isArray(aJson)
              ? aJson
              : [];
          if (!isMounted) return;
          setSavedAddresses(items);
          let restoredBagAddr = false;
          try {
            const rawBagAddr = sessionStorage.getItem(
              ORDER_BAG_ADDRESS_STORAGE_KEY
            );
            if (rawBagAddr) {
              const parsedAddr = JSON.parse(rawBagAddr);
              if (
                parsedAddr?.selectedAddressId === 'custom' ||
                items.some((a: any) => a.id === parsedAddr?.selectedAddressId)
              ) {
                setSelectedAddressId(parsedAddr.selectedAddressId);
                restoredBagAddr = true;
              }
            }
          } catch {
            // Ignore storage errors
          }
          if (!restoredBagAddr) {
            const defaultAddress =
              items.find((a: any) => a.isDefault) || items[0];
            if (defaultAddress) {
              setSelectedAddressId(defaultAddress.id);
            } else {
              setSelectedAddressId('custom');
            }
          }
        } else {
          if (!isMounted) return;
          setSelectedAddressId('custom');
        }
      } catch (err) {
        console.error('Failed to load user data:', err);
        if (isMounted) {
          setSelectedProfileId('custom');
          setSelectedAddressId('custom');
        }
      } finally {
        if (isMounted) {
          setLoadingProfiles(false);
          setLoadingAddresses(false);
        }
      }
    };

    loadUserData();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Synchronize profile selection whenever gender or garmentType changes
  useEffect(() => {
    if (savedProfiles.length === 0) return;
    const matching = savedProfiles.filter((p) =>
      isProfileMatchingOrder(p, gender, garmentType)
    );
    if (selectedProfileId && selectedProfileId !== 'custom') {
      const isCurrentStillMatching = matching.some(
        (p) => p.id === selectedProfileId
      );
      if (!isCurrentStillMatching) {
        const def = matching.find((p) => p.isDefault) || matching[0];
        if (def) {
          setSelectedProfileId(def.id);
        } else {
          setSelectedProfileId('custom');
        }
      }
    }
  }, [gender, garmentType, savedProfiles, selectedProfileId]);

  // Scroll window to top smoothly whenever wizard step changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [currentStep]);

  // Load URL query parameters (e.g. from Designs "Apply to Order", etc.)
  useEffect(() => {
    const urlParam = searchParams.get('productUrl');
    const styleConfigIdParam = searchParams.get('styleConfigId');
    const titleParam = searchParams.get('title');
    const brandParam = searchParams.get('brand');
    const priceParam = searchParams.get('price');
    const genderParam = searchParams.get('gender');

    const tierParam = searchParams.get('stitchingTier');
    if (
      tierParam === 'basic' ||
      tierParam === 'standard' ||
      tierParam === 'luxury'
    ) {
      setStitchingTier(tierParam);
    }
    const suitPiecesParam = searchParams.get('suitPieces');
    if (
      suitPiecesParam === 'only_coat' ||
      suitPiecesParam === '2_piece' ||
      suitPiecesParam === '3_piece'
    ) {
      setPantCoatPieces(suitPiecesParam);
    }
    const waistcoatStyleParam = searchParams.get('waistcoatStyle');
    if (
      waistcoatStyleParam === 'waistcoat' ||
      waistcoatStyleParam === 'sherwani'
    ) {
      setWaistcoatStyle(waistcoatStyleParam);
      if (waistcoatStyleParam === 'sherwani') {
        setWaistcoatSleeveType('full_sleeves');
      }
    }
    const productIdParam = searchParams.get('productId');

    if (productIdParam) {
      setAttachingStock(true);
      fetch(`/api/products/${productIdParam}`)
        .then((res) => res.json())
        .then((json) => {
          const prod = json.data || json;
          if (prod && prod.id) {
            setParsedProduct(prod);
            setSelectedImageIndex(0);
            const meta = prod.parseMetadata || {};
            const resolvedGender: 'female' | 'male' =
              meta.gender === 'male' || meta.gender === 'female'
                ? meta.gender
                : gender;
            if (meta.gender === 'male' || meta.gender === 'female') {
              handleGenderChange(meta.gender);
            }
            if (prod.name) setManualTitle(prod.name);
            if (prod.brand) setManualBrand(prod.brand);
            if (prod.priceOriginal) setManualPrice(Number(prod.priceOriginal));
            if (prod.fabricType) setManualFabric(prod.fabricType);
            const normalizedType = normalizeGarmentTypeForGender(
              meta.garmentSubtype || prod.garmentType,
              resolvedGender
            );
            if (normalizedType) {
              setGarmentType(normalizedType);
            }

            const hasValidTier =
              tierParam === 'basic' ||
              tierParam === 'standard' ||
              tierParam === 'luxury';
            setCurrentStep(hasValidTier ? 3 : 2);

            toast({
              title: 'In-House Fabric Selected',
              description: `"${prod.name}" attached to your tailoring order.`,
            });
          }
        })
        .catch(() => {})
        .finally(() => setAttachingStock(false));
    }

    if (urlParam) {
      setProductUrl(urlParam);
    }
    if (titleParam) {
      setManualTitle(titleParam);
    }
    if (brandParam) {
      setManualBrand(brandParam);
    }
    if (priceParam && !isNaN(Number(priceParam))) {
      setManualPrice(Number(priceParam));
    }
    if (genderParam === 'male' || genderParam === 'female') {
      handleGenderChange(genderParam);
    }

    if (styleConfigIdParam) {
      fetch(`/api/designs/${styleConfigIdParam}`)
        .then((res) => res.json())
        .then((data) => {
          const style = data.data || data;
          if (style) {
            if (style.gender) handleGenderChange(style.gender);
            if (style.stitchingTier) {
              const t = String(style.stitchingTier).toLowerCase();
              if (t === 'basic' || t === 'luxury') {
                setStitchingTier(t as StitchingTierKey);
              } else {
                setStitchingTier('standard');
              }
            }
            if (style.neckStyle) setNeckStyle(style.neckStyle);
            if (style.collarStyle) setCollarStyle(style.collarStyle);
            if (style.sleeveStyle) setSleeveStyle(style.sleeveStyle);
            if (style.pocketStyle) setPocketStyle(style.pocketStyle);
            if (style.chestPocket) setMensChestPocket(style.chestPocket);
            if (style.sidePocket) setMensSidePocket(style.sidePocket);
            if (style.shalwarPocket) setMensBottomPocket(style.shalwarPocket);
            if (style.damanStyle) setDamanStyle(style.damanStyle);
            if (style.trouserStyle) setTrouserStyle(style.trouserStyle);
            if (style.fitType) setFitType(style.fitType);
            if (style.specialInstructions)
              setSpecialInstructions(style.specialInstructions);
            setStitchMode('custom');
            toast({
              title: 'Design Preset Loaded',
              description: `Applied styles from "${style.label || 'Saved Design'}"`,
            });
          }
        })
        .catch(() => {})
        .finally(() => setAttachingStock(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ── Validation Guards for Each Step ──

  const validateStep1 = (): boolean => {
    if (!gender) {
      toast({
        title: 'Gender Required',
        description:
          'Please select whether this order is for Women or Men tailoring.',
        variant: 'destructive',
      });
      return false;
    }
    const activeGarmentKeys = (
      gender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS
    ).map((g) => g.key);
    if (!garmentType || !activeGarmentKeys.includes(garmentType)) {
      toast({
        title: 'Garment Type Required',
        description: 'Please select a garment type before continuing.',
        variant: 'destructive',
      });
      return false;
    }
    if (!parsedProduct && (!manualTitle || manualTitle.trim().length < 2)) {
      toast({
        title: 'Product Details Required',
        description:
          'Please paste an online store link to fetch details, or select a fabric from our stock.',
        variant: 'destructive',
      });
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!stitchingTier) {
      toast({
        title: 'Craftsmanship Tier Required',
        description: 'Please select a stitching craftsmanship tier.',
        variant: 'destructive',
      });
      return false;
    }
    return true;
  };

  const validateStep3 = (): boolean => {
    return true;
  };

  const validateStep4 = (): boolean => {
    if (selectedProfileId && selectedProfileId !== 'custom') {
      const exists = savedProfiles.some(
        (p) =>
          p.id === selectedProfileId &&
          isProfileMatchingOrder(p, gender, garmentType)
      );
      if (exists) return true;
      toast({
        title: 'Profile Selection Required',
        description: `Please select a valid saved profile for ${garmentDisplayName} or enter dimensions in Custom Studio.`,
        variant: 'destructive',
      });
      return false;
    }

    // If custom measurements, verify all active dimensions are filled with valid numbers
    const { upper, lower } = getActiveCustomFields();

    const validateFieldGroup = (
      fields: typeof upper,
      tab: 'shirt' | 'trouser'
    ): boolean => {
      for (const field of fields) {
        const fallbackVal =
          unit === 'cm'
            ? (parseFloat(field.defaultVal) * 2.54).toFixed(1)
            : field.defaultVal;
        const rawVal = measurements[field.id] ?? fallbackVal;
        const num = parseFloat(rawVal);
        if (rawVal.trim() === '' || isNaN(num) || num <= 0) {
          setActiveTab(tab);
          if (tab === 'trouser') setReviewedLowerTab(true);
          setActiveField(field.id);
          toast({
            title: 'Measurement Required',
            description: `Please enter a valid numeric measurement for "${field.name}".`,
            variant: 'destructive',
          });
          return false;
        }
      }
      return true;
    };

    if (!validateFieldGroup(upper, 'shirt')) return false;

    if (hasTrouser && !reviewedLowerTab) {
      setActiveTab('trouser');
      setReviewedLowerTab(true);
      setActiveField('trouser_length');
      customStudioRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
      toast({
        title: `${lowerTabLabel} Required`,
        description: `Please review or enter your ${lowerTabLabel.toLowerCase()} before continuing.`,
      });
      return false;
    }

    if (!validateFieldGroup(lower, 'trouser')) return false;
    return true;
  };

  const handleProceedToLowerTab = () => {
    const { upper } = getActiveCustomFields();
    for (const field of upper) {
      const fallbackVal =
        unit === 'cm'
          ? (parseFloat(field.defaultVal) * 2.54).toFixed(1)
          : field.defaultVal;
      const rawVal = measurements[field.id] ?? fallbackVal;
      const num = parseFloat(rawVal);
      if (rawVal.trim() === '' || isNaN(num) || num <= 0) {
        setActiveTab('shirt');
        setActiveField(field.id);
        toast({
          title: 'Measurement Required',
          description: `Please enter a valid numeric measurement for "${field.name}".`,
          variant: 'destructive',
        });
        return;
      }
    }
    setActiveTab('trouser');
    setReviewedLowerTab(true);
    setActiveField('trouser_length');
    customStudioRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleStartEditAddress = (addr: any) => {
    setSelectedAddressId(addr.id);
    setEditingAddressId(addr.id);
    setCustomLabel(addr.label || 'Home');
    setCustomFullName(addr.fullName || '');
    setCustomPhone(addr.phone || '');
    setCustomAddressLine1(addr.addressLine1 || '');
    setCustomCity(addr.city || 'Lahore');
    setCustomProvince(addr.province || 'Punjab');
    setCustomLandmark(addr.landmark || '');
  };

  const handleSaveEditedAddress = async () => {
    if (!editingAddressId) return;
    if (!customFullName || customFullName.trim().length < 2) {
      toast({
        title: 'Recipient Name Required',
        description: 'Please enter the recipient full name.',
        variant: 'destructive',
      });
      return;
    }
    if (!customPhone || customPhone.trim().length < 10) {
      toast({
        title: 'Valid Phone Number Required',
        description:
          'Please provide a valid Pakistani contact number (e.g. 03001234567).',
        variant: 'destructive',
      });
      return;
    }
    if (!customAddressLine1 || customAddressLine1.trim().length < 5) {
      toast({
        title: 'Delivery Address Required',
        description: 'Please enter your street address and house/flat number.',
        variant: 'destructive',
      });
      return;
    }

    setSavingAddress(true);
    try {
      const res = await fetch(`/api/users/addresses/${editingAddressId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: customLabel.trim() || 'Home',
          fullName: customFullName.trim(),
          phone: customPhone.trim(),
          addressLine1: customAddressLine1.trim(),
          city: customCity.trim(),
          province: customProvince.trim(),
          landmark: customLandmark.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to update address');
      }
      const updated = json.data || json;
      setSavedAddresses((prev) =>
        prev.map((a) => (a.id === editingAddressId ? { ...a, ...updated } : a))
      );
      setEditingAddressId(null);
      toast({
        title: 'Address Updated',
        description: 'Your saved delivery address has been updated.',
      });
    } catch (err: any) {
      toast({
        title: 'Update Failed',
        description: err?.message || 'Could not update saved address.',
        variant: 'destructive',
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const validateStep5 = (): boolean => {
    if (editingAddressId) {
      toast({
        title: 'Unsaved Address Changes',
        description:
          'Please click "Save Address Changes" or "Cancel" before continuing.',
        variant: 'destructive',
      });
      return false;
    }

    if (selectedAddressId && selectedAddressId !== 'custom') {
      const exists = savedAddresses.some((a) => a.id === selectedAddressId);
      if (exists) return true;
    }

    // Custom address validation
    if (!customFullName || customFullName.trim().length < 2) {
      toast({
        title: 'Recipient Name Required',
        description:
          'Please enter the recipient full name for doorstep delivery.',
        variant: 'destructive',
      });
      return false;
    }

    if (!customPhone || customPhone.trim().length < 10) {
      toast({
        title: 'Valid Phone Number Required',
        description:
          'Please provide a valid Pakistani contact number (e.g. 03001234567).',
        variant: 'destructive',
      });
      return false;
    }

    if (!customAddressLine1 || customAddressLine1.trim().length < 5) {
      toast({
        title: 'Delivery Address Required',
        description:
          'Please enter your street address and house/apartment number.',
        variant: 'destructive',
      });
      return false;
    }

    if (!customCity || customCity.trim().length < 2) {
      toast({
        title: 'City Required',
        description: 'Please select or enter your delivery city.',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  // Safe Step Navigator
  const handleGoToStep = (targetStep: number) => {
    const resolvedTarget =
      serviceType === 'alteration' && targetStep === 3
        ? currentStep > 3
          ? 2
          : 4
        : targetStep;

    if (resolvedTarget < currentStep) {
      setCurrentStep(resolvedTarget);
      return;
    }

    if (resolvedTarget >= 2 && !validateStep1()) {
      setCurrentStep(1);
      return;
    }
    if (resolvedTarget >= 3 && !validateStep2()) {
      setCurrentStep(2);
      return;
    }
    if (
      serviceType !== 'alteration' &&
      resolvedTarget >= 4 &&
      !validateStep3()
    ) {
      setCurrentStep(3);
      return;
    }
    if (resolvedTarget >= 5 && !validateStep4()) {
      setCurrentStep(4);
      return;
    }
    if (resolvedTarget >= 6 && !validateStep5()) {
      setCurrentStep(5);
      return;
    }

    setCurrentStep(resolvedTarget);
  };

  // Helper to preload image URLs into the browser cache so all views render instantaneously
  const preloadImages = (urls: string[]): Promise<void> => {
    if (!urls || urls.length === 0) return Promise.resolve();
    const toPreload = urls.slice(0, 8);
    const promises = toPreload.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = url;
        })
    );
    return Promise.race([
      Promise.all(promises).then(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 2000)),
    ]);
  };

  // Helper: fetch public CORS-enabled Shopify product JSON directly from the user's browser
  // when server-side fetches are rate-limited (e.g. Cloudflare/Shopify 429 on shared IPs).
  const tryBrowserShopifyFetch = async (
    rawUrl: string
  ): Promise<Record<string, any> | null> => {
    try {
      const parsed = new URL(rawUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) return null;
      const match = parsed.pathname.match(/\/products\/([^/?#]+)/);
      if (!match?.[1]) return null;

      const handle = match[1].replace(/\.(json|js)$/i, '');
      const jsonEndpoint = `${parsed.origin}/products/${handle}.json`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(jsonEndpoint, {
          mode: 'cors',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!resp.ok) return null;
        const body = await resp.json();
        return body?.product && typeof body.product === 'object'
          ? body.product
          : null;
      } finally {
        clearTimeout(timeoutId);
      }
    } catch {
      return null;
    }
  };

  // Handle URL Link Parsing
  const handleParseUrl = async (overrideUrl?: string) => {
    const targetUrl = (
      typeof overrideUrl === 'string' ? overrideUrl : productUrl
    ).trim();

    if (!targetUrl) {
      toast({
        title: 'URL Required',
        description: 'Please paste a link to an unstitched Pakistani suit.',
        variant: 'destructive',
      });
      return;
    }

    // 1. Immediately clear previous fields and preview images
    setParsedProduct(null);
    setSelectedImageIndex(0);
    setManualTitle('');
    setManualBrand('');
    setManualPrice('');
    setManualFabric('');

    setParsing(true);
    setIsFetchingModalOpen(true);
    setFetchSuccess(false);

    try {
      const res = await fetch('/api/products/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });

      if (res.ok) {
        const json = await res.json();
        let prod = json.data || json;

        // If server-side fetch was rate-limited / incomplete (or only retrieved 1 image via Predictive Search)
        // on a Shopify product URL, try fetching the public CORS Shopify JSON from the user's browser
        // so the server can hydrate all gallery photos & variant details cleanly.
        const isIncomplete =
          (typeof prod.fallbackTier === 'number' && prod.fallbackTier >= 4) ||
          prod.priceOriginal === null ||
          prod.priceOriginal === undefined ||
          !Array.isArray(prod.images) ||
          prod.images.length <= 1;

        if (isIncomplete && /\/products\/[^/?#]+/i.test(targetUrl)) {
          const browserShopifyProduct = await tryBrowserShopifyFetch(targetUrl);
          if (browserShopifyProduct) {
            const hydrateRes = await fetch('/api/products/parse', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                url: targetUrl,
                shopifyProduct: browserShopifyProduct,
              }),
            });
            if (hydrateRes.ok) {
              const hydrateJson = await hydrateRes.json();
              prod = hydrateJson.data || hydrateJson;
            }
          }
        }

        // If even after fallback we only got a blank Tier 5 slug guess (no images and no price),
        // show a clear error instead of pretending details were fetched.
        const isEmptyFallback =
          prod.fallbackTier >= 5 &&
          (!Array.isArray(prod.images) || prod.images.length === 0) &&
          (prod.priceOriginal === null || prod.priceOriginal === undefined);

        if (isEmptyFallback) {
          setIsFetchingModalOpen(false);
          setFetchErrorDialog({
            open: true,
            message:
              'This website blocked automatic link fetching or did not expose product details. Please try copying the direct product page URL again or choose a fabric from our in-house stock.',
          });
          return;
        }

        // Preload images into cache so thumbnails & main view pop in all at once
        if (Array.isArray(prod.images) && prod.images.length > 0) {
          await preloadImages(prod.images);
        }

        // 1. Gender Synchronization:
        const targetGender: 'female' | 'male' =
          prod.gender === 'male' || prod.gender === 'female'
            ? prod.gender
            : gender;
        if (prod.gender === 'male' || prod.gender === 'female') {
          handleGenderChange(prod.gender);
        }

        // 2. Garment Type Synchronization (map strictly to visible cards so selection is never lost):
        const mappedType = normalizeGarmentTypeForGender(
          prod.garmentType,
          targetGender
        );
        if (mappedType) {
          setGarmentType(mappedType);
          if (mappedType === 'pant_coat') {
            setBottomType('trouser');
          }
        }

        // 3. Set Title, Brand, Price, Fabric, and Images
        setParsedProduct(prod);
        setSelectedImageIndex(0);
        setManualTitle(prod.name || prod.title || 'Unstitched Suit');
        setManualBrand(prod.brand || 'Designer Brand');

        if (prod.priceOriginal !== null && prod.priceOriginal !== undefined) {
          setManualPrice(Number(prod.priceOriginal) || 0);
        }

        if (prod.fabricMaterial) {
          setManualFabric(prod.fabricMaterial);
        }

        // 4. Smooth modal transition & Toast Notification
        setFetchSuccess(true);
        await new Promise((resolve) => setTimeout(resolve, 600));
        setIsFetchingModalOpen(false);

        const genderUpper = prod.gender ? prod.gender.toUpperCase() : 'APPAREL';
        const brandName = prod.brand || 'Designer Brand';
        toast({
          title: `Product Parsed: Detected ${genderUpper} apparel (${brandName})`,
          description: `Loaded suit details, synchronized ${
            prod.gender === 'male' ? "Men's" : "Women's"
          } tailoring styles, and updated pricing.`,
        });
      } else {
        setIsFetchingModalOpen(false);
        setFetchErrorDialog({
          open: true,
          message:
            'This website does not allow automatic link fetching or the product details could not be loaded. Please choose a fabric from our in-house stock instead.',
        });
      }
    } catch {
      setIsFetchingModalOpen(false);
      setFetchErrorDialog({
        open: true,
        message:
          'Unable to fetch details due to an internet connection issue or store restriction. You can select a fabric from our in-house stock instead.',
      });
    } finally {
      setParsing(false);
      setIsFetchingModalOpen(false);
    }
  };

  const getActiveCustomFields = () => {
    const upper =
      gender === 'male'
        ? garmentType === 'pant_coat'
          ? [
              {
                id: 'shirt_length',
                name: 'Coat / Jacket Length',
                defaultVal: '30',
              },
              {
                id: 'bust',
                name: 'Chest Width (Over Shirt)',
                defaultVal: '40',
              },
              { id: 'waist', name: 'Coat Waist', defaultVal: '36' },
              {
                id: 'shoulder',
                name: 'Shoulder (Teera)',
                defaultVal: '18.5',
              },
              {
                id: 'sleeve_length',
                name: 'Coat Sleeve Length',
                defaultVal: '25',
              },
              { id: 'armhole', name: 'Armhole / Bicep', defaultVal: '9.5' },
              { id: 'neck', name: 'Collar / Neck Size', defaultVal: '16' },
              { id: 'cuff', name: 'Sleeve Cuff Opening', defaultVal: '5.5' },
            ]
          : [
              {
                id: 'shirt_length',
                name:
                  garmentType === 'waistcoat'
                    ? waistcoatStyle === 'sherwani'
                      ? 'Sherwani Length'
                      : 'Waist Coat Length'
                    : 'Kurta / Kameez Length',
                defaultVal:
                  garmentType === 'waistcoat'
                    ? waistcoatStyle === 'sherwani'
                      ? '40'
                      : '28'
                    : '42',
              },
              { id: 'bust', name: 'Chest Width', defaultVal: '40' },
              { id: 'waist', name: 'Waist', defaultVal: '36' },
              { id: 'neck', name: 'Collar / Neck Size', defaultVal: '15' },
              { id: 'shoulder', name: 'Shoulder (Teera)', defaultVal: '18' },
              ...(hasSleeves
                ? [
                    {
                      id: 'sleeve_length',
                      name: 'Sleeve Length',
                      defaultVal: '24',
                    },
                    {
                      id: 'armhole',
                      name: 'Bicep / Armhole',
                      defaultVal: '9',
                    },
                    {
                      id: 'cuff',
                      name: 'Wrist / Cuff Opening',
                      defaultVal: '9.5',
                    },
                  ]
                : [
                    {
                      id: 'armhole',
                      name: 'Armhole Opening',
                      defaultVal: '9.5',
                    },
                  ]),
            ]
        : [
            {
              id: 'shirt_length',
              name:
                garmentType === 'frock_maxi'
                  ? 'Frock Length'
                  : garmentType === 'kameez_only'
                    ? 'Shirt Length'
                    : 'Kameez Length',
              defaultVal: garmentType === 'frock_maxi' ? '48' : '42',
            },
            { id: 'bust', name: 'Chest / Bust', defaultVal: '38' },
            { id: 'waist', name: 'Waist', defaultVal: '32' },
            { id: 'hip', name: 'Hips', defaultVal: '40' },
            { id: 'shoulder', name: 'Shoulder Width', defaultVal: '14.5' },
            ...(hasSleeves
              ? [
                  {
                    id: 'sleeve_length',
                    name: 'Sleeve Length',
                    defaultVal:
                      womenSleeveLength === 'Half sleeve'
                        ? '11'
                        : womenSleeveLength === 'Three Quarter'
                          ? '17'
                          : '22',
                  },
                ]
              : []),
            { id: 'armhole', name: 'Armhole', defaultVal: '8.5' },
            { id: 'gala_depth', name: 'Neck Depth (Gala)', defaultVal: '6.5' },
          ];

    const lower = !hasTrouser
      ? []
      : gender === 'male'
        ? garmentType === 'pant_coat'
          ? [
              { id: 'trouser_length', name: 'Pant Length', defaultVal: '40' },
              { id: 'waist_bottom', name: 'Pant Waist', defaultVal: '34' },
              { id: 'rise', name: 'Rise / Crotch', defaultVal: '11.5' },
              {
                id: 'bottom_opening',
                name: 'Bottom Opening (Hem)',
                defaultVal: '15.5',
              },
              { id: 'hip_bottom', name: 'Hips / Seat', defaultVal: '40' },
              { id: 'thigh', name: 'Thigh Width', defaultVal: '24' },
              { id: 'knee', name: 'Knee Width', defaultVal: '18' },
            ]
          : bottomType === 'shalwar'
            ? [
                {
                  id: 'trouser_length',
                  name: 'Shalwar Length',
                  defaultVal: '40',
                },
                {
                  id: 'waist_bottom',
                  name: 'Shalwar Waist / Belt',
                  defaultVal: '34',
                },
                {
                  id: 'rise',
                  name: 'Rise / Crotch (Asan)',
                  defaultVal: '15',
                },
                {
                  id: 'bottom_opening',
                  name: 'Paicha (Bottom Opening)',
                  defaultVal: '16',
                },
                {
                  id: 'hip_bottom',
                  name: 'Ghera / Seat Width',
                  defaultVal: '24',
                },
                { id: 'thigh', name: 'Inseam / Asan Depth', defaultVal: '34' },
              ]
            : [
                {
                  id: 'trouser_length',
                  name: 'Trouser Length',
                  defaultVal: '40',
                },
                {
                  id: 'waist_bottom',
                  name: 'Trouser Waist',
                  defaultVal: '34',
                },
                {
                  id: 'rise',
                  name: 'Rise / Crotch (Asan)',
                  defaultVal: '13.5',
                },
                {
                  id: 'bottom_opening',
                  name: 'Paicha (Bottom Opening)',
                  defaultVal: '16',
                },
                { id: 'hip_bottom', name: 'Hips / Seat', defaultVal: '40' },
                { id: 'thigh', name: 'Thigh Width', defaultVal: '24' },
              ]
        : bottomType === 'shalwar'
          ? [
              {
                id: 'trouser_length',
                name: 'Shalwar Length',
                defaultVal: '39',
              },
              {
                id: 'waist_bottom',
                name: 'Inseam / Asan Depth',
                defaultVal: '32',
              },
              {
                id: 'rise',
                name: 'Rise / Crotch (Asan)',
                defaultVal: '14.5',
              },
              {
                id: 'bottom_opening',
                name: 'Paicha (Bottom Opening)',
                defaultVal: '15',
              },
              {
                id: 'hip_bottom',
                name: 'Ghera / Seat Width',
                defaultVal: '26',
              },
            ]
          : [
              {
                id: 'trouser_length',
                name: 'Trouser Length',
                defaultVal: '39',
              },
              { id: 'waist_bottom', name: 'Trouser Waist', defaultVal: '30' },
              {
                id: 'rise',
                name: 'Rise / Crotch (Asan)',
                defaultVal: '13',
              },
              {
                id: 'bottom_opening',
                name: 'Ankle Opening (Paicha)',
                defaultVal: '14',
              },
              { id: 'hip_bottom', name: 'Hips / Seat', defaultVal: '42' },
              { id: 'thigh', name: 'Thigh', defaultVal: '23' },
              { id: 'knee', name: 'Knee', defaultVal: '16' },
            ];

    return { upper, lower };
  };

  const renderMensPocketPreferences = () => {
    if (
      gender !== 'male' ||
      garmentType === 'pant_coat' ||
      garmentType === 'waistcoat'
    ) {
      return null;
    }

    const groups = [
      {
        title: 'Chest Pocket',
        value: mensChestPocket,
        onChange: setMensChestPocket,
        options: MENS_CHEST_POCKETS,
      },
      {
        title: 'Kameez Side Pockets',
        value: mensSidePocket,
        onChange: setMensSidePocket,
        options: MENS_SIDE_POCKETS,
      },
      ...(hasTrouser
        ? [
            {
              title:
                bottomType === 'shalwar' ? 'Shalwar Pocket' : 'Trouser Pocket',
              value: mensBottomPocket,
              onChange: setMensBottomPocket,
              options: MENS_BOTTOM_POCKETS,
            },
          ]
        : []),
    ];

    return (
      <div className="space-y-4 border-t border-gray-100 pt-5 mt-5">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-gray-900">
            Pocket Preferences
          </div>
          <p className="text-[11px] text-gray-500">
            Confirm chest, kameez side, and{' '}
            {bottomType === 'shalwar' ? 'shalwar' : 'trouser'} pocket choices
            for your suit.
          </p>
        </div>

        <div className="space-y-3.5">
          {groups.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="text-[11px] font-bold text-gray-700">
                {group.title}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {group.options.map((opt) => {
                  const selected = group.value === opt.name;
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => group.onChange(opt.name)}
                      className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-[#7E153A] bg-red-50/30 ring-2 ring-[#7E153A]/15 shadow-xs'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <span
                        className={`text-xs font-bold leading-snug ${
                          selected ? 'text-[#7E153A]' : 'text-gray-900'
                        }`}
                      >
                        {opt.name}
                      </span>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shrink-0">
                          <Check size={11} strokeWidth={3.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Relevant saved measurement profiles for current order garment
  const relevantProfiles = savedProfiles.filter((p) =>
    isProfileMatchingOrder(p, gender, garmentType)
  );

  const garmentDisplayName =
    gender === 'female'
      ? garmentType === 'frock_maxi'
        ? 'Frock / Maxi'
        : garmentType === 'kameez_only'
          ? 'Only Shirt'
          : "Women's Shalwar Kameez"
      : garmentType === 'pant_coat'
        ? pantCoatPieces === 'only_coat'
          ? 'Pent Coat (Only Coat)'
          : pantCoatPieces === '3_piece'
            ? 'Pent Coat (3-Piece)'
            : 'Pent Coat (2-Piece)'
        : garmentType === 'waistcoat'
          ? waistcoatStyle === 'sherwani'
            ? 'Sherwani'
            : 'Waistcoat'
          : "Men's Shalwar Kameez";

  // Pricing Calculation
  const customStitchingPrices =
    serviceType === 'alteration'
      ? null
      : extractCustomStitchingPrices(parsedProduct?.parseMetadata);
  const currentTiers = getStitchingTiers(
    gender,
    garmentType,
    customStitchingPrices,
    pantCoatPieces,
    waistcoatStyle,
    serviceType
  );
  const currentTierObj =
    currentTiers.find((t) => t.key === stitchingTier) || currentTiers[0];
  const suitFabricPrice = Number(
    parsedProduct?.priceOriginal || manualPrice || 0
  );
  const stitchingFee = currentTierObj
    ? currentTierObj.price
    : calculateStitchingFee(
        gender,
        garmentType,
        stitchingTier,
        customStitchingPrices,
        pantCoatPieces,
        waistcoatStyle,
        serviceType
      );
  const deliveryFee = 150;
  const frockAddons =
    gender === 'female' && garmentType === 'frock_maxi'
      ? calculateFrockAddonFee({
          neckStyle,
          sleeveStyle:
            frockSleeveType === 'sleeveless' ? 'Sleeveless' : sleeveStyle,
          frockStyle,
          damanStyle,
          stitchMode,
        })
      : {
          neckExtra: 0,
          sleeveExtra: 0,
          frockStyleExtra: 0,
          damanExtra: 0,
          total: 0,
        };
  const pantCoatAddons =
    gender === 'male' && garmentType === 'pant_coat'
      ? calculatePantCoatAddonFee({
          coatStyle: pantCoatStyle,
          coatLapel: pantCoatLapel,
          coatPocket: pantCoatPocket,
          stitchMode,
        })
      : {
          coatStyleExtra: 0,
          coatLapelExtra: 0,
          coatPocketExtra: 0,
          total: 0,
        };
  const waistcoatSherwaniAddons =
    gender === 'male' && garmentType === 'waistcoat'
      ? calculateWaistcoatSherwaniAddonFee({
          waistcoatStyle,
          collarStyle,
          sherwaniStyle,
          stitchMode,
        })
      : {
          collarExtra: 0,
          sherwaniStyleExtra: 0,
          total: 0,
        };
  const womenOnlyShirtAddons =
    gender === 'female' && garmentType === 'kameez_only'
      ? calculateWomenOnlyShirtAddonFee({
          sleeveType: shirtSleeveType,
          sleeveStyle:
            womenSleeveType === 'sleeveless' ? 'Sleeveless' : womenSleeveLength,
          frontOpening: shirtFrontOpening,
          stitchMode,
        })
      : {
          sleeveTypeExtra: 0,
          frontOpeningExtra: 0,
          total: 0,
        };
  const womenSuitAddons =
    gender === 'female' &&
    garmentType !== 'frock_maxi' &&
    garmentType !== 'kameez_only'
      ? calculateWomenSuitAddonFee({
          cuffStyle,
          sleeveStyle:
            womenSleeveType === 'sleeveless' ? 'Sleeveless' : womenSleeveLength,
          trouserStyle,
          hasTrouser,
          stitchMode,
        })
      : {
          sleeveDesignExtra: 0,
          bottomExtra: 0,
          total: 0,
        };
  const menSuitAddons =
    gender === 'male' &&
    garmentType !== 'pant_coat' &&
    garmentType !== 'waistcoat'
      ? calculateMenSuitAddonFee({
          trouserStyle,
          hasTrouser,
          stitchMode,
        })
      : { bottomExtra: 0, total: 0 };
  const designAddonTotal =
    serviceType === 'alteration'
      ? 0
      : frockAddons.total +
        pantCoatAddons.total +
        waistcoatSherwaniAddons.total +
        womenOnlyShirtAddons.total +
        womenSuitAddons.total +
        menSuitAddons.total;
  const designAddonLabel =
    garmentType === 'pant_coat'
      ? 'Pant Coat Design Add-Ons'
      : garmentType === 'waistcoat'
        ? waistcoatStyle === 'sherwani'
          ? 'Sherwani Design Add-Ons'
          : 'Waistcoat Design Add-Ons'
        : garmentType === 'frock_maxi'
          ? 'Frock Design Add-Ons'
          : garmentType === 'kameez_only'
            ? 'Shirt Design Add-Ons'
            : 'Suit Design Add-Ons';
  const grandTotal =
    suitFabricPrice + stitchingFee + designAddonTotal + deliveryFee;

  const hasActiveSuit = Boolean(
    parsedProduct || manualTitle.trim() || productUrl.trim()
  );
  const totalSuitsCount = bagItems.length + (hasActiveSuit ? 1 : 0);
  const bagFabricTotal =
    bagItems.reduce((sum, item) => sum + item.fabricPrice, 0) +
    (hasActiveSuit ? suitFabricPrice : 0);
  const bagStitchingTotal =
    bagItems.reduce((sum, item) => sum + item.stitchingFee, 0) +
    (hasActiveSuit ? stitchingFee : 0);
  const bagAddonTotal =
    bagItems.reduce((sum, item) => sum + item.addonFee, 0) +
    (hasActiveSuit ? designAddonTotal : 0);
  const checkoutGrandTotal =
    bagFabricTotal + bagStitchingTotal + bagAddonTotal + deliveryFee;

  const buildCurrentOrderItemPayload = (uploadedDesignUrls: string[]) => {
    const isSameAsImage = stitchMode === 'same_as_image';
    const garmentsList = gender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS;
    const matchedGarment = garmentsList.find((g) => g.key === garmentType);
    const validPrismaTypes = new Set([
      'kameez',
      'trouser',
      'dupatta',
      'kurta',
      'shalwar',
      'full_suit',
      'kameez_only',
      'trouser_only',
      'other',
    ]);
    const rawPrismaGarmentType =
      matchedGarment?.prismaGarmentType ||
      (garmentType === 'kurta_only'
        ? 'kurta'
        : garmentType === 'waistcoat' ||
            garmentType === 'pant_coat' ||
            garmentType === 'frock_maxi'
          ? 'other'
          : garmentType);
    const prismaGarmentType = validPrismaTypes.has(rawPrismaGarmentType)
      ? rawPrismaGarmentType
      : 'other';

    const itemPayload: Record<string, any> = {
      gender,
      garmentType: prismaGarmentType,
      garmentSubtype: garmentType,
      stitchingTier,
      internalNotes: specialInstructions.trim() || undefined,
    };

    if (parsedProduct?.id) {
      itemPayload.productId = parsedProduct.id;
    }
    const resolvedExtUrl = (
      productUrl.trim() ||
      parsedProduct?.sourceUrl ||
      parsedProduct?.source_url ||
      ''
    ).trim();
    const needsExternalFallback =
      !parsedProduct?.id ||
      (!parsedProduct?.isInHouseStock &&
        !(Number(parsedProduct?.priceOriginal) > 0) &&
        manualPrice !== '' &&
        Number(manualPrice) > 0);
    if (
      needsExternalFallback &&
      /^https?:\/\//i.test(resolvedExtUrl) &&
      (parsedProduct || manualTitle.trim())
    ) {
      itemPayload.externalProduct = {
        sourceUrl: resolvedExtUrl,
        name:
          manualTitle.trim() ||
          parsedProduct?.name ||
          parsedProduct?.title ||
          'Unstitched Suit',
        brand: manualBrand.trim() || parsedProduct?.brand || 'Pakistani Brand',
        description: parsedProduct?.description || undefined,
        priceOriginal:
          manualPrice !== ''
            ? Number(manualPrice)
            : (parsedProduct?.priceOriginal ?? null),
        images: Array.isArray(parsedProduct?.images)
          ? parsedProduct.images
              .filter(
                (img: unknown): img is string =>
                  typeof img === 'string' && /^https?:\/\//i.test(img)
              )
              .slice(0, 12)
          : [],
        fabricMaterial:
          manualFabric.trim() || parsedProduct?.fabricMaterial || null,
        garmentType: prismaGarmentType,
      };
    }

    const isMensShalwarKameez =
      gender === 'male' &&
      garmentType !== 'pant_coat' &&
      garmentType !== 'waistcoat';

    itemPayload.stylePreferences =
      serviceType === 'alteration'
        ? {
            serviceType: 'alteration',
            stitchMode: 'custom',
            gender,
            garmentSubtype: garmentType,
            specialInstructions: specialInstructions.trim() || undefined,
          }
        : isSameAsImage
          ? {
              serviceType: 'stitching',
              stitchMode: 'same_as_image',
              gender,
              garmentSubtype: garmentType,
              neckStyle: 'Same as Product Image',
              collarStyle: 'Same as Product Image',
              sleeveStyle: 'Same as Product Image',
              trouserStyle: hasTrouser ? 'Same as Product Image' : undefined,
              pantCoatPieces:
                garmentType === 'pant_coat' ? pantCoatPieces : undefined,
              waistcoatStyle:
                garmentType === 'waistcoat' ? waistcoatStyle : undefined,
              sherwaniStyle:
                garmentType === 'waistcoat' && waistcoatStyle === 'sherwani'
                  ? sherwaniStyle
                  : undefined,
              fitType: 'Same as Product Image',
              specialInstructions,
              referenceImages:
                uploadedDesignUrls.length > 0 ? uploadedDesignUrls : undefined,
            }
          : {
              serviceType: 'stitching',
              stitchMode: 'custom',
              gender,
              garmentSubtype: garmentType,
              neckStyle:
                garmentType === 'frock_maxi'
                  ? neckStyle
                  : garmentType === 'waistcoat'
                    ? waistcoatStyle === 'sherwani'
                      ? undefined
                      : collarStyle
                    : garmentType === 'pant_coat'
                      ? pantCoatLapel
                      : gender === 'female'
                        ? collarStyle
                        : undefined,
              collarStyle:
                garmentType === 'frock_maxi' ||
                (garmentType === 'waistcoat' && waistcoatStyle === 'sherwani')
                  ? undefined
                  : garmentType === 'pant_coat'
                    ? pantCoatLapel
                    : collarStyle,
              cuffStyle:
                garmentType === 'pant_coat'
                  ? pantCoatCuff
                  : garmentType === 'waistcoat' || garmentType === 'frock_maxi'
                    ? undefined
                    : gender === 'female'
                      ? womenSleeveType === 'with_sleeves'
                        ? garmentType === 'kameez_only'
                          ? shirtSleeveType
                          : cuffStyle
                        : undefined
                      : hasSleeves
                        ? cuffStyle
                        : undefined,
              frontOpening:
                gender === 'female' && garmentType === 'kameez_only'
                  ? shirtFrontOpening || undefined
                  : undefined,
              pocketStyle:
                garmentType === 'pant_coat'
                  ? pantCoatPocket
                  : isMensShalwarKameez
                    ? [
                        mensChestPocket,
                        mensSidePocket,
                        hasTrouser ? mensBottomPocket : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : undefined,
              chestPocket:
                gender === 'male' &&
                garmentType !== 'pant_coat' &&
                garmentType !== 'waistcoat'
                  ? mensChestPocket
                  : undefined,
              sidePocket:
                gender === 'male' &&
                garmentType !== 'pant_coat' &&
                garmentType !== 'waistcoat'
                  ? mensSidePocket
                  : undefined,
              shalwarPocket:
                gender === 'male' &&
                garmentType !== 'pant_coat' &&
                garmentType !== 'waistcoat' &&
                hasTrouser
                  ? mensBottomPocket
                  : undefined,
              sleeveStyle:
                garmentType === 'pant_coat'
                  ? pantCoatCuff
                  : garmentType === 'waistcoat'
                    ? waistcoatSleeveType === 'sleeveless'
                      ? 'Sleeveless'
                      : cuffStyle
                    : garmentType === 'frock_maxi'
                      ? frockSleeveType === 'sleeveless'
                        ? 'Sleeveless'
                        : sleeveStyle
                      : gender === 'female'
                        ? womenSleeveType === 'sleeveless'
                          ? 'Sleeveless'
                          : womenSleeveLength
                        : hasSleeves
                          ? sleeveStyle
                          : undefined,
              frockStyle: garmentType === 'frock_maxi' ? frockStyle : undefined,
              damanStyle:
                garmentType !== 'pant_coat' && garmentType !== 'waistcoat'
                  ? damanStyle
                  : undefined,
              bottomType: hasTrouser ? bottomType : undefined,
              trouserStyle:
                garmentType === 'pant_coat'
                  ? hasTrouser
                    ? pantCoatTrouserFit
                    : undefined
                  : hasTrouser
                    ? trouserStyle
                    : undefined,
              pantCoatPieces:
                garmentType === 'pant_coat' ? pantCoatPieces : undefined,
              waistcoatStyle:
                garmentType === 'waistcoat' ? waistcoatStyle : undefined,
              sherwaniStyle:
                garmentType === 'waistcoat' && waistcoatStyle === 'sherwani'
                  ? sherwaniStyle
                  : undefined,
              pantCoatStyle:
                garmentType === 'pant_coat' ? pantCoatStyle : undefined,
              pantCoatLapel:
                garmentType === 'pant_coat' ? pantCoatLapel : undefined,
              pantCoatPocket:
                garmentType === 'pant_coat' ? pantCoatPocket : undefined,
              pantCoatCuff:
                garmentType === 'pant_coat' ? pantCoatCuff : undefined,
              pantCoatVent:
                garmentType === 'pant_coat' ? pantCoatVent : undefined,
              pantCoatTrouserFit:
                garmentType === 'pant_coat' && hasTrouser
                  ? pantCoatTrouserFit
                  : undefined,
              pantCoatTrouserWaist:
                garmentType === 'pant_coat' && hasTrouser
                  ? pantCoatTrouserWaist
                  : undefined,
              pantCoatTrouserPocket:
                garmentType === 'pant_coat' && hasTrouser
                  ? pantCoatTrouserPocket
                  : undefined,
              pantCoatTrouserBottom:
                garmentType === 'pant_coat' && hasTrouser
                  ? pantCoatTrouserBottom
                  : undefined,
              fitType,
              specialInstructions,
              referenceImages:
                [...existingReferenceUrls, ...uploadedDesignUrls].length > 0
                  ? [...existingReferenceUrls, ...uploadedDesignUrls]
                  : undefined,
            };

    if (
      selectedProfileId &&
      selectedProfileId !== 'custom' &&
      selectedProfileId !== 'none'
    ) {
      itemPayload.measurementProfileId = selectedProfileId;
    } else {
      const { upper, lower } = getActiveCustomFields();
      const filteredCustom: Record<string, string> = { unit };
      [...upper, ...lower].forEach((field) => {
        const val = measurements[field.id];
        if (val !== undefined && val !== '') {
          filteredCustom[field.id] = val;
        } else {
          filteredCustom[field.id] =
            unit === 'cm'
              ? (parseFloat(field.defaultVal) * 2.54).toFixed(1)
              : field.defaultVal;
        }
      });
      itemPayload.customMeasurements = filteredCustom;
    }

    return itemPayload;
  };

  const handleRemoveExistingReferenceUrl = (url: string) => {
    setExistingReferenceUrls((prev) => prev.filter((u) => u !== url));
    fetch('/api/upload/design-reference', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: [url] }),
    }).catch(() => {});
  };

  const captureCurrentSuitAsBagEntry = async () => {
    const uploadedUrls: string[] = [];
    try {
      if (stagedDesignPhotos.length > 0) {
        for (let idx = 0; idx < stagedDesignPhotos.length; idx++) {
          const formData = new FormData();
          formData.append('file', stagedDesignPhotos[idx].file);
          const uploadRes = await fetch('/api/upload/design-reference', {
            method: 'POST',
            body: formData,
          });
          if (!uploadRes.ok) {
            throw new Error('Could not upload design photo.');
          }
          const uploadJson = await uploadRes.json();
          const u = (uploadJson.data?.urls || uploadJson.urls)?.[0];
          if (typeof u === 'string') uploadedUrls.push(u);
        }
      }

      const allRefUrls = [...existingReferenceUrls, ...uploadedUrls];
      const itemPayload = buildCurrentOrderItemPayload(uploadedUrls);
      const garmentLabel =
        garmentType === 'waistcoat'
          ? waistcoatStyle === 'sherwani'
            ? "Men's Sherwani"
            : "Men's Waistcoat"
          : garmentType === 'pant_coat'
            ? `Men's Pent Coat (${pantCoatPieces === 'only_coat' ? 'Only Coat' : pantCoatPieces === '3_piece' ? '3-Piece' : '2-Piece'})`
            : garmentType === 'frock_maxi'
              ? "Women's Frock / Maxi"
              : garmentType === 'kameez_only'
                ? "Women's Only Shirt"
                : gender === 'male'
                  ? "Men's Shalwar Kameez"
                  : "Women's Shalwar Kameez";

      const measurementLabel =
        selectedProfileId && selectedProfileId !== 'custom'
          ? savedProfiles.find((p) => p.id === selectedProfileId)?.label ||
            'Saved Profile'
          : `Custom Studio (${unit === 'inches' ? 'Inches' : 'Centimeters'})`;

      return {
        bagItemId: createBagItemId(),
        serviceType,
        title:
          manualTitle.trim() ||
          parsedProduct?.name ||
          parsedProduct?.title ||
          garmentLabel,
        brand: manualBrand.trim() || parsedProduct?.brand || 'Custom Tailoring',
        image:
          Array.isArray(parsedProduct?.images) && parsedProduct.images[0]
            ? String(parsedProduct.images[0])
            : null,
        garmentLabel,
        tierLabel: currentTierObj.name,
        measurementLabel,
        isInHouseStock: Boolean(parsedProduct?.isInHouseStock),
        productId: parsedProduct?.id ? String(parsedProduct.id) : undefined,
        fabricPrice: suitFabricPrice,
        stitchingFee,
        addonFee: designAddonTotal,
        subtotal: suitFabricPrice + stitchingFee + designAddonTotal,
        orderItemPayload: itemPayload,
        referenceImageUrls: allRefUrls,
        formSnapshot: {
          serviceType,
          gender,
          garmentType,
          stitchingTier,
          parsedProduct,
          productUrl,
          manualTitle,
          manualBrand,
          manualPrice,
          manualFabric,
          neckStyle,
          collarStyle,
          sleeveStyle,
          cuffStyle,
          damanStyle,
          frockStyle,
          bottomType,
          trouserStyle,
          fitType,
          specialInstructions,
          frockSleeveType,
          womenSleeveType,
          womenSleeveLength,
          shirtFrontOpening,
          shirtSleeveType,
          waistcoatStyle,
          sherwaniStyle,
          waistcoatSleeveType,
          mensChestPocket,
          mensSidePocket,
          mensBottomPocket,
          pantCoatPieces,
          pantCoatStyle,
          pantCoatLapel,
          pantCoatPocket,
          pantCoatCuff,
          pantCoatVent,
          pantCoatTrouserFit,
          pantCoatTrouserWaist,
          pantCoatTrouserPocket,
          pantCoatTrouserBottom,
          selectedProfileId,
          unit,
          measurements: { ...measurements },
        },
      };
    } catch (err) {
      if (uploadedUrls.length > 0) {
        fetch('/api/upload/design-reference', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urls: uploadedUrls }),
        }).catch(() => {});
      }
      throw err;
    }
  };

  const handleAddAnotherSuit = async (mode: 'link' | 'stock') => {
    if (addingToBag) return;
    if (bagItems.length >= 9) {
      toast({
        title: 'Bag Limit Reached',
        description: 'You can place up to 10 suits in a single order.',
        variant: 'destructive',
      });
      return;
    }

    if (hasActiveSuit) {
      if (parsedProduct?.isInHouseStock && parsedProduct?.id) {
        const meta = (parsedProduct.parseMetadata || {}) as Record<string, any>;
        const maxQty = Number(
          meta.stockQuantity ?? parsedProduct.stockQuantity ?? 1
        );
        const alreadyInBag = bagItems.filter(
          (b) => b.productId === parsedProduct.id
        ).length;
        if (Number.isFinite(maxQty) && alreadyInBag + 1 > maxQty) {
          toast({
            title: 'Stock Limit Reached',
            description: `Only ${maxQty} piece(s) available for this fabric article.`,
            variant: 'destructive',
          });
          return;
        }
      }

      setAddingToBag(true);
      try {
        const bagEntry = await captureCurrentSuitAsBagEntry();
        persistBag([...bagItems, bagEntry]);

        // Preserve delivery address chosen on Suit #1 so subsequent suits skip Step 5
        try {
          sessionStorage.setItem(
            ORDER_BAG_ADDRESS_STORAGE_KEY,
            JSON.stringify({
              selectedAddressId,
              customFullName,
              customPhone,
              customAddressLine1,
              customCity,
              customProvince,
              customLandmark,
            })
          );
        } catch {
          // Ignore storage quota errors
        }

        setParsedProduct(null);
        setServiceType('stitching');
        setProductUrl('');
        setManualTitle('');
        setManualBrand('');
        setManualPrice('');
        setManualFabric('');
        setSpecialInstructions('');
        setStitchMode('custom');
        setStagedDesignPhotos([]);
        setExistingReferenceUrls([]);
        setShowAddSuitChoices(false);
        setExpandedBagId(null);
        setActiveTab('shirt');
        setReviewedLowerTab(false);
      } catch (err: any) {
        toast({
          title: 'Could Not Save Suit to Bag',
          description: err?.message || 'Please try again.',
          variant: 'destructive',
        });
        setAddingToBag(false);
        return;
      } finally {
        setAddingToBag(false);
      }
    }

    if (mode === 'stock') {
      try {
        sessionStorage.setItem(ORDER_BAG_RETURN_STEP_KEY, '6');
        // Strip any ?productId=... from current history entry so browser Back
        // returns to clean /new-order on Step 6 instead of re-attaching an old suit.
        if (typeof window !== 'undefined' && window.location.search) {
          window.history.replaceState(null, '', '/new-order');
        }
      } catch {
        // Ignore storage / history errors
      }
      router.push('/stock');
    } else {
      setCurrentStep(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast({
        title: 'Suit Saved to Order Bag',
        description: 'Now paste your next brand link or select a garment.',
      });
    }
  };

  const handleEditBagItem = async (bagItemId: string) => {
    if (addingToBag) return;
    const target = bagItems.find((b) => b.bagItemId === bagItemId);
    if (!target?.formSnapshot) return;

    setAddingToBag(true);
    try {
      const remaining = bagItems.filter((b) => b.bagItemId !== bagItemId);
      const nextBag = [...remaining];

      // Preserve currently active suit in the bag before loading the target suit for editing
      if (hasActiveSuit) {
        const currentEntry = await captureCurrentSuitAsBagEntry();
        nextBag.push(currentEntry);
      }

      persistBag(nextBag);

      // Keep delivery address saved
      try {
        sessionStorage.setItem(
          ORDER_BAG_ADDRESS_STORAGE_KEY,
          JSON.stringify({
            selectedAddressId,
            customFullName,
            customPhone,
            customAddressLine1,
            customCity,
            customProvince,
            customLandmark,
          })
        );
      } catch {
        // Ignore storage errors
      }

      const snap = target.formSnapshot;
      const restoredService: ServiceType =
        snap.serviceType === 'alteration' ? 'alteration' : 'stitching';
      setServiceType(restoredService);
      if (snap.gender === 'male' || snap.gender === 'female') {
        setGender(snap.gender);
      }
      if (snap.garmentType) setGarmentType(snap.garmentType);
      if (snap.stitchingTier) setStitchingTier(snap.stitchingTier);
      setParsedProduct(snap.parsedProduct ?? null);
      setProductUrl(snap.productUrl ?? '');
      setManualTitle(snap.manualTitle ?? '');
      setManualBrand(snap.manualBrand ?? '');
      setManualPrice(snap.manualPrice ?? '');
      setManualFabric(snap.manualFabric ?? '');
      if (snap.neckStyle) setNeckStyle(snap.neckStyle);
      if (snap.collarStyle) setCollarStyle(snap.collarStyle);
      if (snap.sleeveStyle) setSleeveStyle(snap.sleeveStyle);
      if (snap.cuffStyle) setCuffStyle(snap.cuffStyle);
      if (snap.damanStyle) setDamanStyle(snap.damanStyle);
      if (snap.frockStyle) setFrockStyle(snap.frockStyle);
      if (snap.bottomType) setBottomType(snap.bottomType);
      if (snap.trouserStyle) setTrouserStyle(snap.trouserStyle);
      if (snap.fitType) setFitType(snap.fitType);
      setSpecialInstructions(snap.specialInstructions ?? '');
      if (snap.frockSleeveType) setFrockSleeveType(snap.frockSleeveType);
      if (snap.womenSleeveType) setWomenSleeveType(snap.womenSleeveType);
      if (snap.womenSleeveLength) setWomenSleeveLength(snap.womenSleeveLength);
      if (snap.shirtFrontOpening !== undefined)
        setShirtFrontOpening(snap.shirtFrontOpening);
      if (snap.shirtSleeveType) setShirtSleeveType(snap.shirtSleeveType);
      if (snap.waistcoatStyle) setWaistcoatStyle(snap.waistcoatStyle);
      if (snap.sherwaniStyle) setSherwaniStyle(snap.sherwaniStyle);
      if (snap.waistcoatSleeveType)
        setWaistcoatSleeveType(snap.waistcoatSleeveType);
      if (snap.mensChestPocket) setMensChestPocket(snap.mensChestPocket);
      if (snap.mensSidePocket) setMensSidePocket(snap.mensSidePocket);
      if (snap.mensBottomPocket) setMensBottomPocket(snap.mensBottomPocket);
      if (snap.pantCoatPieces) setPantCoatPieces(snap.pantCoatPieces);
      if (snap.pantCoatStyle) setPantCoatStyle(snap.pantCoatStyle);
      if (snap.pantCoatLapel) setPantCoatLapel(snap.pantCoatLapel);
      if (snap.pantCoatPocket) setPantCoatPocket(snap.pantCoatPocket);
      if (snap.pantCoatCuff) setPantCoatCuff(snap.pantCoatCuff);
      if (snap.pantCoatVent) setPantCoatVent(snap.pantCoatVent);
      if (snap.pantCoatTrouserFit)
        setPantCoatTrouserFit(snap.pantCoatTrouserFit);
      if (snap.pantCoatTrouserWaist)
        setPantCoatTrouserWaist(snap.pantCoatTrouserWaist);
      if (snap.pantCoatTrouserPocket)
        setPantCoatTrouserPocket(snap.pantCoatTrouserPocket);
      if (snap.pantCoatTrouserBottom)
        setPantCoatTrouserBottom(snap.pantCoatTrouserBottom);
      skipLowerTabResetRef.current = true;
      setReviewedLowerTab(true);
      setSelectedProfileId(snap.selectedProfileId ?? 'custom');
      if (snap.unit && snap.unit !== unit) {
        toggleUnit(snap.unit);
      }
      if (snap.measurements && typeof snap.measurements === 'object') {
        Object.entries(snap.measurements).forEach(([k, v]) => {
          if (typeof v === 'string') updateMeasurement(k, v);
        });
      }

      setExistingReferenceUrls(target.referenceImageUrls || []);
      setStagedDesignPhotos([]);
      setExpandedBagId(null);
      setShowAddSuitChoices(false);
      setCurrentStep(restoredService === 'alteration' ? 2 : 3);
      window.scrollTo(0, 0);
      toast({
        title: `Editing "${target.title}"`,
        description:
          'Update any design option and continue to return to checkout.',
      });
    } catch (err: any) {
      toast({
        title: 'Could Not Open Suit for Editing',
        description: err?.message || 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setAddingToBag(false);
    }
  };

  const handleRemoveBagItem = (bagItemId: string) => {
    const target = bagItems.find((b) => b.bagItemId === bagItemId);
    if (target?.referenceImageUrls?.length) {
      fetch('/api/upload/design-reference', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: target.referenceImageUrls }),
      }).catch(() => {});
    }
    const next = bagItems.filter((b) => b.bagItemId !== bagItemId);
    persistBag(next);
    if (next.length === 0 && !hasActiveSuit) {
      setCurrentStep(1);
    }
  };

  const handleUploadPaymentProof = async (file: File) => {
    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload/payment-proof', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          json.error?.message || 'Could not upload payment receipt.'
        );
      }
      const url = json.data?.url || json.url;
      setPaymentProofUrl(url);
      toast({
        title: 'Receipt Uploaded',
        description: 'Your bank transfer proof has been attached.',
      });
    } catch (err: any) {
      toast({
        title: 'Upload Failed',
        description: err?.message || 'Failed to upload payment receipt.',
        variant: 'destructive',
      });
    } finally {
      setUploadingProof(false);
    }
  };

  // Place Order Handler with full validation
  const handlePlaceOrder = async () => {
    // Only validate Steps 1-4 when configuring an active suit (or when bag is empty)
    if (hasActiveSuit || bagItems.length === 0) {
      if (!validateStep1()) {
        setCurrentStep(1);
        return;
      }
      if (!validateStep2()) {
        setCurrentStep(2);
        return;
      }
      if (!validateStep3()) {
        setCurrentStep(3);
        return;
      }
      if (!validateStep4()) {
        setCurrentStep(4);
        return;
      }
    }
    if (!validateStep5()) {
      setCurrentStep(5);
      return;
    }
    if (paymentMethod === 'bank_transfer' && !paymentProofUrl) {
      toast({
        title: 'Payment Receipt Required',
        description: 'Please upload your payment receipt first.',
        variant: 'destructive',
      });
      return;
    }

    const confirmed = await confirmDialog({
      title:
        paymentMethod === 'safepay'
          ? 'Proceed to Online Payment?'
          : totalSuitsCount > 1
            ? `Confirm & Place ${totalSuitsCount}-Suit Order?`
            : 'Confirm & Place Order?',
      message:
        paymentMethod === 'safepay'
          ? `Total payable: PKR ${checkoutGrandTotal.toLocaleString()}${totalSuitsCount > 1 ? ` for ${totalSuitsCount} suits (includes flat PKR 150 delivery)` : ''}. You will be redirected to complete your payment online.`
          : `Total payable: PKR ${checkoutGrandTotal.toLocaleString()}${totalSuitsCount > 1 ? ` for ${totalSuitsCount} suits (includes flat PKR 150 delivery)` : ''}. Your order will be sent to our workshop for master tailor allocation.`,
      confirmText:
        paymentMethod === 'safepay' ? 'Continue to Payment' : 'Place Order',
      cancelText: 'Review Again',
      icon: 'help',
    });
    if (!confirmed) return;

    setSubmittingOrder(true);
    const uploadedDesignUrls: string[] = [];

    const rollbackUploadedDesigns = async (urls: string[]) => {
      inFlightUploadedUrlsRef.current = [];
      if (urls.length === 0) return;
      await fetch('/api/upload/design-reference', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
        keepalive: true,
      }).catch(() => {});
    };

    try {
      // Deferred upload: upload staged reference photos to Cloudflare R2 ONLY at final order submission
      if (hasActiveSuit && stagedDesignPhotos.length > 0) {
        for (let idx = 0; idx < stagedDesignPhotos.length; idx++) {
          setUploadProgressText(
            `Uploading Design Photo (${idx + 1}/${stagedDesignPhotos.length})...`
          );
          const formData = new FormData();
          formData.append('file', stagedDesignPhotos[idx].file);

          const uploadRes = await fetch('/api/upload/design-reference', {
            method: 'POST',
            body: formData,
          });

          if (!uploadRes.ok) {
            let errMsg = 'Could not upload design photo. Order was not placed.';
            try {
              const errJson = await uploadRes.json();
              errMsg = errJson.error?.message || errMsg;
            } catch {}
            await rollbackUploadedDesigns(uploadedDesignUrls);
            toast({
              title: 'Photo Upload Failed',
              description: errMsg,
              variant: 'destructive',
            });
            return;
          }

          const uploadJson = await uploadRes.json();
          const uploadedUrl = (uploadJson.data?.urls || uploadJson.urls)?.[0];
          if (!uploadedUrl || typeof uploadedUrl !== 'string') {
            await rollbackUploadedDesigns(uploadedDesignUrls);
            toast({
              title: 'Photo Upload Failed',
              description:
                'Invalid storage response while uploading design photo.',
              variant: 'destructive',
            });
            return;
          }

          uploadedDesignUrls.push(uploadedUrl);
          inFlightUploadedUrlsRef.current = [...uploadedDesignUrls];
        }
        setUploadProgressText(null);
      }

      const allItems = [
        ...bagItems.map((b) => b.orderItemPayload),
        ...(hasActiveSuit
          ? [buildCurrentOrderItemPayload(uploadedDesignUrls)]
          : []),
      ];

      if (allItems.length === 0) {
        toast({
          title: 'No Suit Selected',
          description:
            'Please configure at least one suit before placing order.',
          variant: 'destructive',
        });
        return;
      }

      const addressPayload: Record<string, any> =
        selectedAddressId && selectedAddressId !== 'custom'
          ? { deliveryAddressId: selectedAddressId }
          : {
              customAddress: {
                fullName: customFullName.trim(),
                phone: customPhone.trim(),
                addressLine1: customAddressLine1.trim(),
                city: customCity.trim(),
                province: customProvince.trim(),
                landmark: customLandmark.trim() || undefined,
              },
            };

      const isMultiSuit = allItems.length > 1;
      const endpoint = isMultiSuit ? '/api/orders/batch' : '/api/orders';
      const requestBody = isMultiSuit
        ? {
            items: allItems,
            ...addressPayload,
            paymentMethod,
            paymentProofUrl:
              paymentMethod === 'bank_transfer'
                ? paymentProofUrl || undefined
                : undefined,
          }
        : {
            ...allItems[0],
            ...addressPayload,
            paymentMethod,
            paymentProofUrl:
              paymentMethod === 'bank_transfer'
                ? paymentProofUrl || undefined
                : undefined,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (res.ok) {
        // Order succeeded: commit uploaded design URLs & clear order bag
        inFlightUploadedUrlsRef.current = [];
        setExistingReferenceUrls([]);
        persistBag([]);
        const json = await res.json();
        const data = json.data || json;

        if (paymentMethod === 'safepay' && data.id) {
          setUploadProgressText('Redirecting to Online Checkout...');
          try {
            const spRes = await fetch('/api/payments/safepay/create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orderId: data.id }),
            });
            const spJson = await spRes.json().catch(() => ({}));
            const checkoutUrl = spJson?.data?.checkoutUrl;
            if (spRes.ok && checkoutUrl) {
              window.location.assign(checkoutUrl);
              return;
            }
            toast({
              title: 'Order Saved — Payment Pending',
              description:
                spJson?.error?.message ||
                'Could not open online checkout right now. Click "Pay Now Online" on your order page to retry.',
              variant: 'destructive',
            });
          } catch {
            toast({
              title: 'Order Saved — Payment Pending',
              description:
                'Network issue opening online checkout. Click "Pay Now Online" on your order page to retry.',
              variant: 'destructive',
            });
          }
          router.push(`/orders/${data.id}`);
          return;
        }

        if (isMultiSuit) {
          toast({
            title: `${allItems.length}-Suit Order Placed!`,
            description: `Order #${data.orderNumber || ''} (${allItems.length} suits) submitted for payment verification.`,
          });
          if (data.id) {
            router.push(`/orders/${data.id}`);
          } else {
            router.push('/orders');
          }
        } else {
          toast({
            title: 'Order Placed Successfully',
            description: `Order #${data.orderNumber || ''} allocated to production.`,
          });
          if (data.id) {
            router.push(`/orders/${data.id}`);
          } else {
            router.push('/orders');
          }
        }
      } else {
        await rollbackUploadedDesigns(uploadedDesignUrls);
        let errMsg = 'Could not place order. Please review your details.';
        try {
          const json = await res.json();
          errMsg = json.error?.message || errMsg;
        } catch {}
        toast({
          title: 'Order Placement Failed',
          description: errMsg,
          variant: 'destructive',
        });
      }
    } catch (err) {
      await rollbackUploadedDesigns(uploadedDesignUrls);
      toast({
        title: 'Error',
        description: 'Failed to place tailoring order. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setUploadProgressText(null);
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 py-2 font-sans">
      {/* ── Top Header & Wizard Stepper ── */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
            Create Tailoring Order
          </h1>
          <div className="flex items-center gap-2">
            {bagItems.length > 0 && currentStep < 6 && (
              <button
                type="button"
                onClick={() => setCurrentStep(6)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2F4] border border-[#7E153A]/25 px-3 py-1.5 text-[11px] font-bold text-[#7E153A] hover:bg-[#7E153A] hover:text-white transition-colors cursor-pointer"
              >
                <ShoppingBag size={13} />
                <span>
                  {bagItems.length} {bagItems.length === 1 ? 'Suit' : 'Suits'}{' '}
                  in Bag · Checkout
                </span>
              </button>
            )}
            <span className="sm:hidden text-[11px] font-bold text-gray-400">
              Step{' '}
              {serviceType === 'alteration'
                ? currentStep >= 4
                  ? currentStep - 1
                  : currentStep
                : currentStep}{' '}
              of {serviceType === 'alteration' ? 5 : 6}
            </span>
          </div>
        </div>

        {/* Wizard Steps Navigation Bar (Active label expands smoothly; inactive steps stay compact) */}
        <div className="flex items-center w-full pt-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(serviceType === 'alteration'
            ? [
                { step: 1, displayNum: 1, label: 'Ready-Made Suit' },
                { step: 2, displayNum: 2, label: 'Alteration Tier' },
                { step: 4, displayNum: 3, label: 'Fit & Sizing' },
                { step: 5, displayNum: 4, label: 'Delivery Address' },
                { step: 6, displayNum: 5, label: 'Review & Place' },
              ]
            : [
                { step: 1, displayNum: 1, label: 'Suit Fabric' },
                { step: 2, displayNum: 2, label: 'Stitching Tier' },
                { step: 3, displayNum: 3, label: 'Style & Design' },
                { step: 4, displayNum: 4, label: 'Fit & Sizing' },
                { step: 5, displayNum: 5, label: 'Delivery Address' },
                { step: 6, displayNum: 6, label: 'Review & Place' },
              ]
          ).map((s, idx, arr) => {
            const isActive = currentStep === s.step;
            const isCompleted = currentStep > s.step;

            return (
              <React.Fragment key={s.step}>
                <button
                  type="button"
                  onClick={() => handleGoToStep(s.step)}
                  title={`Step ${s.displayNum}: ${s.label}`}
                  aria-label={`Step ${s.displayNum}: ${s.label}`}
                  aria-current={isActive ? 'step' : undefined}
                  className={`shrink-0 rounded-full border transition-all duration-300 ease-out cursor-pointer flex items-center justify-center outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7E153A]/30 ${
                    isActive
                      ? 'h-7 px-2 sm:h-9 sm:px-3.5 border-[#7E153A] bg-red-50/60 text-[#7E153A] ring-2 ring-[#7E153A]/10 font-bold shadow-2xs'
                      : isCompleted
                        ? 'h-6 min-w-6 px-0.5 sm:h-9 sm:min-w-9 sm:px-1.5 border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:border-emerald-300'
                        : 'h-6 min-w-6 px-0.5 sm:h-9 sm:min-w-9 sm:px-1.5 border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:text-gray-600'
                  }`}
                >
                  <div
                    className={`rounded-full flex items-center justify-center font-bold shrink-0 transition-all duration-300 ${
                      isActive
                        ? 'w-5 h-5 sm:w-6 sm:h-6 text-[10px] sm:text-xs bg-[#7E153A] text-white'
                        : isCompleted
                          ? 'w-4 h-4 sm:w-6 sm:h-6 text-[9px] sm:text-xs bg-emerald-600 text-white'
                          : 'w-4 h-4 sm:w-6 sm:h-6 text-[10px] sm:text-xs'
                    }`}
                  >
                    {isCompleted ? (
                      <Check size={10} strokeWidth={3} />
                    ) : (
                      s.displayNum
                    )}
                  </div>
                  <div
                    className={`grid transition-[grid-template-columns,opacity,margin] duration-300 ease-out ${
                      isActive
                        ? 'grid-cols-[1fr] opacity-100 ml-1.5 sm:ml-2'
                        : 'grid-cols-[0fr] opacity-0 ml-0'
                    }`}
                  >
                    <span className="overflow-hidden whitespace-nowrap text-[11px] sm:text-xs font-bold">
                      {s.label}
                    </span>
                  </div>
                </button>

                {idx < arr.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="flex-1 h-[2px] mx-0.5 sm:mx-2.5 bg-gray-200 rounded-full overflow-hidden min-w-[2px]"
                  >
                    <div
                      className={`h-full bg-emerald-400 rounded-full transition-all duration-500 ease-out ${
                        currentStep > s.step ? 'w-full' : 'w-0'
                      }`}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ── Animated Step Panel Transition Container ── */}
      <div
        key={currentStep}
        className={
          stepDirection === 'forward'
            ? 'animate-step-forward'
            : 'animate-step-back'
        }
      >
        {/* ── STEP 1: Service, Brand Link Parser & Garment ── */}
        {currentStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
              {/* 1. Select Your Service */}
              <div className="space-y-3">
                <div className="space-y-0.5">
                  <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-tight">
                    Select Your Service
                  </h2>
                  <p className="text-xs text-gray-500">
                    Choose what you would like to do today.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {/* Stitch New Outfit */}
                  <button
                    type="button"
                    onClick={() => setServiceType('stitching')}
                    className={`relative rounded-xl sm:rounded-2xl border-2 text-left transition-all cursor-pointer overflow-hidden flex items-stretch justify-between min-h-[76px] sm:min-h-[96px] ${
                      serviceType === 'stitching'
                        ? 'border-[#7E153A] bg-gradient-to-r from-[#FFF6F8] via-[#FFF9FA] to-[#F7ECEB] ring-2 ring-[#7E153A]/15 shadow-xs'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="p-2.5 sm:p-4 flex flex-col justify-center gap-1 sm:gap-1.5 min-w-0 flex-1 z-10">
                      <span className="inline-flex w-fit items-center rounded-full bg-red-50 text-[#7E153A] border border-red-100 text-[9px] sm:text-[10px] font-bold px-2 py-0.5 whitespace-nowrap">
                        From PKR 2,500
                      </span>
                      <h3 className="text-[11.5px] sm:text-sm font-extrabold text-gray-900 leading-tight">
                        Stitch New Outfit
                      </h3>
                    </div>
                    <div className="relative w-14 sm:w-24 shrink-0 overflow-hidden bg-[#F5ECEA]">
                      <img
                        src="/images/tailor/service_stitch.png"
                        alt="Stitch New Outfit"
                        className="w-full h-full object-cover object-top"
                      />
                      <span
                        className={`absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border shadow-xs transition-colors ${
                          serviceType === 'stitching'
                            ? 'border-[#7E153A] bg-[#7E153A] text-white'
                            : 'border-gray-300 bg-white/95'
                        }`}
                      >
                        {serviceType === 'stitching' && (
                          <Check size={10} strokeWidth={3.5} />
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Alter Existing Outfit */}
                  <button
                    type="button"
                    onClick={() => {
                      setServiceType('alteration');
                      setStagedDesignPhotos([]);
                      setExistingReferenceUrls([]);
                      if (parsedProduct?.isInHouseStock) {
                        setParsedProduct(null);
                        setProductUrl('');
                        setManualTitle('');
                        setManualBrand('');
                        setManualPrice('');
                        setManualFabric('');
                      }
                    }}
                    className={`relative rounded-xl sm:rounded-2xl border-2 text-left transition-all cursor-pointer overflow-hidden flex items-stretch justify-between min-h-[76px] sm:min-h-[96px] ${
                      serviceType === 'alteration'
                        ? 'border-[#7E153A] bg-gradient-to-r from-[#FFF6F8] via-[#FFF9FA] to-[#F7ECEB] ring-2 ring-[#7E153A]/15 shadow-xs'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="p-2.5 sm:p-4 flex flex-col justify-center gap-1 sm:gap-1.5 min-w-0 flex-1 z-10">
                      <span className="inline-flex w-fit items-center rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[9px] sm:text-[10px] font-bold px-2 py-0.5 whitespace-nowrap">
                        From PKR 1,200
                      </span>
                      <h3 className="text-[11.5px] sm:text-sm font-extrabold text-gray-900 leading-tight">
                        Alter Existing Outfit
                      </h3>
                    </div>
                    <div className="relative w-14 sm:w-24 shrink-0 overflow-hidden bg-[#F5ECEA]">
                      <img
                        src="/images/tailor/service_alter.png"
                        alt="Alter Existing Outfit"
                        className="w-full h-full object-cover object-center"
                      />
                      <span
                        className={`absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border shadow-xs transition-colors ${
                          serviceType === 'alteration'
                            ? 'border-[#7E153A] bg-[#7E153A] text-white'
                            : 'border-gray-300 bg-white/95'
                        }`}
                      >
                        {serviceType === 'alteration' && (
                          <Check size={10} strokeWidth={3.5} />
                        )}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. Featured In-House Stock Banner (Stitching only — placed first to grab attention) */}
              {serviceType === 'stitching' && (
                <div className="space-y-3">
                  <Link
                    href="/stock"
                    className="group relative block rounded-2xl overflow-hidden bg-gradient-to-r from-[#7E153A] via-[#8F1B44] to-[#5F0E2B] px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-md shadow-[#7E153A]/20 hover:shadow-lg hover:shadow-[#7E153A]/25 transition-all"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -top-10 w-32 h-32 rounded-full bg-amber-300/15 blur-2xl group-hover:bg-amber-300/20 transition-colors"
                    />
                    <div className="relative flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/20 text-amber-200 flex items-center justify-center shrink-0">
                          <Boxes size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
                            Shop Our Stock
                          </p>
                          <p className="text-[10.5px] sm:text-xs text-rose-100/85 mt-0.5 leading-tight truncate">
                            Ready-to-stitch fabrics
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center justify-center gap-1 rounded-xl bg-white text-[#7E153A] group-hover:bg-amber-50 px-3 sm:px-4 h-8 sm:h-9 text-[11px] sm:text-xs font-extrabold shadow-xs shrink-0 whitespace-nowrap transition-colors">
                        Browse
                        <ArrowRight
                          size={13}
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </Link>

                  <div className="flex items-center gap-3 px-1">
                    <div className="h-px flex-1 bg-gray-200/80" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                      Or paste a brand link
                    </span>
                    <div className="h-px flex-1 bg-gray-200/80" />
                  </div>
                </div>
              )}

              {/* 3. Brand Link Parser Card */}
              <div className="rounded-2xl border-2 border-[#7E153A]/20 bg-gradient-to-br from-[#FFF7F9] via-white to-[#FFF9FB] p-4 sm:p-5 shadow-xs space-y-3.5">
                <div className="space-y-0.5">
                  <h3 className="text-sm sm:text-base font-extrabold text-gray-900">
                    {serviceType === 'alteration'
                      ? 'Paste Ready-Made Suit Link'
                      : 'Paste Brand Suit Link'}
                    <span className="text-[#7E153A]"> *</span>
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    We auto-fill title, price, photos &amp; garment type.
                  </p>
                </div>

                {/* Prominent URL Input + Fetch CTA */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Link2
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7E153A]/70 pointer-events-none"
                    />
                    <Input
                      type="url"
                      placeholder={
                        serviceType === 'alteration'
                          ? 'Paste ready-made suit link (e.g. khaadi.com, sapphireonline.pk...)'
                          : gender === 'male'
                            ? 'https://www.junaidjamshed.com/products/jj-unstitched-latha...'
                            : 'https://www.sanasafinaz.com/pk/mahay-lawn-3-piece...'
                      }
                      value={productUrl}
                      onChange={(e) => setProductUrl(e.target.value)}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text').trim();
                        if (/^https?:\/\/\S+/i.test(pasted)) {
                          e.preventDefault();
                          setProductUrl(pasted);
                          void handleParseUrl(pasted);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleParseUrl();
                        }
                      }}
                      className="h-12 text-xs bg-white rounded-xl pl-10 pr-4 border-2 border-[#7E153A]/25 focus:border-[#7E153A] shadow-2xs"
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={() => void handleParseUrl()}
                    disabled={parsing}
                    className="h-12 px-6 text-xs font-extrabold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0 w-full sm:w-auto"
                  >
                    {parsing ? (
                      <>
                        <Loader2 size={15} className="animate-spin mr-1.5" />
                        Fetching...
                      </>
                    ) : (
                      'Fetch Suit Details'
                    )}
                  </Button>
                </div>

                {/* Auto-filled Product Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-700">
                      Suit / Dress Title{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="Auto-filled after fetching link"
                      value={manualTitle}
                      readOnly
                      tabIndex={-1}
                      aria-readonly="true"
                      className="h-10 text-xs rounded-xl border-gray-200 bg-white/80 text-gray-800 font-medium cursor-not-allowed pointer-events-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-700">
                      Brand Name <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="Auto-filled after fetching link"
                      value={manualBrand}
                      readOnly
                      tabIndex={-1}
                      aria-readonly="true"
                      className="h-10 text-xs rounded-xl border-gray-200 bg-white/80 text-gray-800 font-medium cursor-not-allowed pointer-events-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-700">
                      {serviceType === 'alteration'
                        ? 'Suit Retail Price (PKR)'
                        : 'Fabric Retail Price (PKR)'}{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="Auto-filled after fetching link"
                      value={manualPrice === '' ? '' : String(manualPrice)}
                      readOnly
                      tabIndex={-1}
                      aria-readonly="true"
                      className="h-10 text-xs rounded-xl border-gray-200 font-mono bg-white/80 text-gray-800 font-semibold cursor-not-allowed pointer-events-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-700">
                      Fabric Material
                    </label>
                    <Input
                      type="text"
                      placeholder="Auto-filled after fetching link"
                      value={manualFabric}
                      readOnly
                      tabIndex={-1}
                      aria-readonly="true"
                      className="h-10 text-xs rounded-xl border-gray-200 bg-white/80 text-gray-800 cursor-not-allowed pointer-events-none"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Gender & Garment Type (Auto-selected from link/stock, editable below) */}
              <div className="space-y-4 pt-2 border-t border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-extrabold text-gray-900">
                      Confirm Gender &amp; Garment Type
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      Auto-selected when you fetch a link — adjust anytime if
                      needed.
                    </p>
                  </div>
                  {parsedProduct && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-0.5">
                      <Check size={10} strokeWidth={3} /> Auto-Detected
                    </span>
                  )}
                </div>

                {/* Gender Selection Cards */}
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-gray-900 block">
                    Tailoring Category <span className="text-[#7E153A]">*</span>
                  </label>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                    {/* Women's Card */}
                    <div
                      onClick={() => handleGenderChange('female')}
                      className={`relative p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-2 sm:gap-3 ${
                        gender === 'female'
                          ? 'border-[#7E153A] bg-red-50/30 ring-2 ring-[#7E153A]/10 shadow-xs'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 pr-3.5 sm:pr-0">
                        <div className="w-10 h-12 sm:w-16 sm:h-20 rounded-lg sm:rounded-xl bg-[#EDE4DB] border border-[#E2D6CB] shrink-0 overflow-hidden relative shadow-xs">
                          <img
                            src="/images/tailor/gender_women_v2.png"
                            alt="Women's Tailoring"
                            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[11.5px] sm:text-xs font-extrabold text-gray-900 leading-tight">
                            Women&apos;s Tailoring
                          </h3>
                          <p className="hidden sm:block text-[11px] text-gray-500 mt-1 leading-snug line-clamp-2">
                            Elegant styles for every occasion, crafted just for
                            you.
                          </p>
                        </div>
                      </div>

                      <div
                        className={`absolute top-2 right-2 sm:static w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          gender === 'female'
                            ? 'border-[#7E153A] bg-[#7E153A] text-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {gender === 'female' && (
                          <Check
                            size={10}
                            strokeWidth={3}
                            className="sm:w-3 sm:h-3"
                          />
                        )}
                      </div>
                    </div>

                    {/* Men's Card */}
                    <div
                      onClick={() => handleGenderChange('male')}
                      className={`relative p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-2 sm:gap-3 ${
                        gender === 'male'
                          ? 'border-[#7E153A] bg-red-50/30 ring-2 ring-[#7E153A]/10 shadow-xs'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 pr-3.5 sm:pr-0">
                        <div className="w-10 h-12 sm:w-16 sm:h-20 rounded-lg sm:rounded-xl bg-[#EDE4DB] border border-[#E2D6CB] shrink-0 overflow-hidden relative shadow-xs">
                          <img
                            src="/images/tailor/gender_men_v2.png"
                            alt="Men's Tailoring"
                            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[11.5px] sm:text-xs font-extrabold text-gray-900 leading-tight">
                            Men&apos;s Tailoring
                          </h3>
                          <p className="hidden sm:block text-[11px] text-gray-500 mt-1 leading-snug line-clamp-2">
                            Classic fits, modern styles, made to measure.
                          </p>
                        </div>
                      </div>

                      <div
                        className={`absolute top-2 right-2 sm:static w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          gender === 'male'
                            ? 'border-[#7E153A] bg-[#7E153A] text-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {gender === 'male' && (
                          <Check
                            size={10}
                            strokeWidth={3}
                            className="sm:w-3 sm:h-3"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Garment Type Selector */}
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-gray-700 block">
                    Garment Type ({gender === 'female' ? 'Women' : 'Men'}){' '}
                    <span className="text-[#7E153A]">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {(gender === 'male' ? MENS_GARMENTS : FEMALE_GARMENTS).map(
                      (g) => {
                        const isSelected = garmentType === g.key;
                        const isLongWomenSuitLabel =
                          g.label === 'Shalwar Kameez / Pajama';
                        return (
                          <div
                            key={g.key}
                            onClick={() => {
                              setGarmentType(g.key);
                              if (g.key === 'waistcoat') {
                                if (
                                  !WAISTCOAT_COLLARS.some(
                                    (c) => c.name === collarStyle
                                  )
                                ) {
                                  setCollarStyle('Band Collar');
                                }
                                if (
                                  !WAISTCOAT_SLEEVES.some(
                                    (s) => s.name === cuffStyle
                                  )
                                ) {
                                  setCuffStyle('Plain Sleeve');
                                }
                              } else if (
                                g.key === 'full_suit' &&
                                gender === 'male'
                              ) {
                                if (
                                  !MEN_COLLARS.some(
                                    (c) => c.name === collarStyle
                                  )
                                ) {
                                  setCollarStyle('Plain Collar');
                                }
                                if (
                                  !MEN_CUFFS.some((c) => c.name === cuffStyle)
                                ) {
                                  setCuffStyle('Plain Sleeve');
                                }
                              } else if (g.key === 'pant_coat') {
                                setBottomType('trouser');
                              }
                            }}
                            className={`relative rounded-xl sm:rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between overflow-hidden group ${
                              isSelected
                                ? 'border-[#7E153A] bg-white ring-2 ring-[#7E153A]/15 shadow-sm'
                                : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                            }`}
                          >
                            <div className="relative w-full aspect-[3/4.3] sm:aspect-[3/4] overflow-hidden bg-[#EDE4DB]">
                              {g.image ? (
                                <img
                                  src={g.image}
                                  alt={g.label}
                                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                  <Scissors size={22} />
                                </div>
                              )}
                              <div
                                className={`absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shrink-0 border shadow-sm sm:shadow-md transition-all ${
                                  isSelected
                                    ? 'border-[#7E153A] bg-[#7E153A] text-white'
                                    : 'border-white/80 bg-white/85 backdrop-blur-xs text-transparent'
                                }`}
                              >
                                {isSelected && (
                                  <Check
                                    size={11}
                                    strokeWidth={3.5}
                                    className="sm:w-3 sm:h-3"
                                  />
                                )}
                              </div>
                            </div>

                            <div className="p-2 sm:p-3.5 flex-1 flex flex-col justify-center sm:justify-start text-center sm:text-left">
                              <p
                                className={`text-[11px] sm:text-xs font-extrabold leading-tight ${
                                  isSelected
                                    ? 'text-[#7E153A]'
                                    : 'text-gray-900'
                                }`}
                              >
                                {isLongWomenSuitLabel ? (
                                  <>
                                    <span className="sm:hidden">
                                      Shalwar Kameez
                                    </span>
                                    <span className="hidden sm:inline">
                                      {g.label}
                                    </span>
                                  </>
                                ) : (
                                  g.label
                                )}
                              </p>
                              <p className="hidden sm:block text-[11px] text-gray-500 mt-1 leading-snug line-clamp-2">
                                {g.sublabel || 'Custom master tailoring'}
                              </p>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end mt-auto">
                <Button
                  onClick={() => handleGoToStep(2)}
                  className="h-10 sm:h-11 w-full sm:w-auto px-5 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer"
                >
                  {serviceType === 'alteration'
                    ? 'Continue to Alteration Tier'
                    : 'Continue to Stitching Tier'}{' '}
                  <ArrowRight size={14} className="ml-1.5" />
                </Button>
              </div>
            </div>

            {/* Right Product Preview Card - Adjusted to match Continue Button alignment */}
            <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs flex flex-col justify-between h-full min-w-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-400">
                    Selected Garment Preview
                  </span>
                  {parsedProduct && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-[#7E153A] border border-red-100">
                      {gender === 'female' ? "Women's Suit" : "Men's Suit"}
                    </span>
                  )}
                </div>

                {/* Garment Image Card - Balanced height matching left form fields */}
                <div className="w-full h-[230px] sm:h-[250px] lg:h-[265px] rounded-2xl bg-gray-50 overflow-hidden relative border border-gray-100 flex items-center justify-center group shadow-xs shrink-0">
                  {parsing ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 space-y-2.5 p-4 text-center animate-pulse">
                      <div className="w-12 h-12 rounded-2xl bg-red-100/70 text-[#7E153A] flex items-center justify-center shadow-xs">
                        <Loader2
                          size={24}
                          className="animate-spin text-[#7E153A]"
                        />
                      </div>
                      <span className="text-xs font-bold text-gray-700">
                        Fetching Fabric Details...
                      </span>
                      <span className="text-[11px] text-gray-400 leading-relaxed max-w-[200px]">
                        Extracting high-resolution photos and specifications.
                      </span>
                    </div>
                  ) : parsedProduct?.images?.[selectedImageIndex] ||
                    parsedProduct?.images?.[0] ? (
                    <>
                      <img
                        key={
                          parsedProduct?.images?.[selectedImageIndex] ||
                          parsedProduct?.images?.[0]
                        }
                        src={
                          parsedProduct?.images?.[selectedImageIndex] ||
                          parsedProduct.images[0]
                        }
                        alt={manualTitle || 'Product Preview'}
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                      {/* Photo Counter Badge */}
                      {Array.isArray(parsedProduct?.images) &&
                        parsedProduct.images.length > 1 && (
                          <div className="absolute top-2.5 right-2.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md">
                            {selectedImageIndex + 1} /{' '}
                            {parsedProduct.images.length}
                          </div>
                        )}
                      {/* Brand Pill */}
                      {manualBrand && (
                        <div className="absolute bottom-2.5 left-2.5 bg-white/95 backdrop-blur-md text-gray-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-lg shadow-md border border-white/60">
                          {manualBrand}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 space-y-2 p-4 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#7E153A] flex items-center justify-center shadow-xs">
                        <Scissors size={22} />
                      </div>
                      <span className="text-xs font-bold text-gray-700">
                        {manualTitle ? manualTitle : 'No Suit Linked Yet'}
                      </span>
                      <span className="text-[11px] text-gray-400 leading-relaxed max-w-[200px]">
                        Paste a store link or enter fabric details on the left
                        to see live preview.
                      </span>
                    </div>
                  )}
                </div>

                {/* Gallery Thumbnails */}
                {!parsing &&
                  Array.isArray(parsedProduct?.images) &&
                  parsedProduct.images.length > 1 && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-medium text-gray-400 px-0.5">
                        <span>
                          Available Views ({parsedProduct.images.length})
                        </span>
                        <span>Click to switch photo</span>
                      </div>
                      <div className="flex items-center gap-2 overflow-x-auto py-1 px-1 -mx-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        {parsedProduct.images
                          .slice(0, 8)
                          .map((imgUrl: string, idx: number) => (
                            <button
                              key={`${imgUrl}-${idx}`}
                              type="button"
                              onClick={() => setSelectedImageIndex(idx)}
                              className={`w-11 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer relative ${
                                selectedImageIndex === idx
                                  ? 'border-[#7E153A] ring-2 ring-[#7E153A]/20 shadow-xs'
                                  : 'border-gray-200 hover:border-gray-300 opacity-65 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={imgUrl}
                                alt={`Thumbnail ${idx + 1}`}
                                className="w-full h-full object-cover object-top"
                              />
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                {/* Product Specifications & Details */}
                <div className="pt-1.5 border-t border-gray-100 space-y-2">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-400 block">
                    Fabric Details
                  </span>
                  {parsing ? (
                    <div className="space-y-2 animate-pulse pt-1">
                      <div className="h-2.5 bg-gray-200 rounded-md w-20" />
                      <div className="h-3.5 bg-gray-200 rounded-md w-44" />
                      <div className="h-2.5 bg-gray-100 rounded-md w-28" />
                    </div>
                  ) : manualTitle || manualBrand || parsedProduct ? (
                    <div className="space-y-1">
                      <div>
                        <span className="text-[10px] uppercase font-extrabold text-[#7E153A] tracking-wider block truncate">
                          {manualBrand || 'Pakistani Brand'}
                        </span>
                        <h3 className="font-extrabold text-xs sm:text-sm text-gray-900 mt-0.5 leading-snug line-clamp-2">
                          {manualTitle || 'Unstitched Suit'}
                        </h3>
                      </div>

                      {/* Dynamic Tags */}
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {parsedProduct?.parseSource === 'in_house' && (
                          <span className="inline-flex items-center text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                            ★ In-House Stock Fabric
                          </span>
                        )}
                        {manualFabric && (
                          <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                            {manualFabric}
                          </span>
                        )}
                        <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-50 text-[#7E153A] border border-red-100">
                          {gender === 'female'
                            ? "Women's Collection"
                            : "Men's Collection"}
                        </span>
                        {parsedProduct?.garmentType && (
                          <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 capitalize">
                            {parsedProduct.garmentType.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {[
                        'Brand & Product Name',
                        'Fabric Type',
                        'Design / Pattern',
                        'Color',
                        'Material',
                        'Other Details',
                      ].map((label, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-gray-400"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-300 shrink-0" />
                          <span className="text-[10px] text-gray-400">
                            {label}
                          </span>
                        </div>
                      ))}
                      <p className="text-[10px] text-gray-400 italic pt-0.5">
                        Will appear after fetching from brand link
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: Dedicated Stitching Tier & Speed ── */}
        {currentStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start font-sans">
            {/* Main Tier Selection (2 Columns) */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                <div className="space-y-0.5">
                  <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">
                    {serviceType === 'alteration'
                      ? '2. Alteration Tier'
                      : '2. Stitching Tier'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {serviceType === 'alteration'
                      ? 'Choose alteration turnaround speed and finishing level.'
                      : 'Choose craftsmanship speed and finishing level.'}
                  </p>
                </div>

                {/* Gender Indicator & Selected Garment Badge */}
                <div className="self-start sm:self-auto flex flex-wrap items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-[#7E153A] bg-red-50 border border-red-100 whitespace-nowrap">
                    {gender === 'female' ? "Women's Outfit" : "Men's Outfit"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 whitespace-nowrap">
                    <Scissors size={12} className="text-[#7E153A]" />
                    {garmentType === 'pant_coat'
                      ? pantCoatPieces === 'only_coat'
                        ? 'Pent Coat (Only Coat)'
                        : pantCoatPieces === '3_piece'
                          ? 'Pent Coat (3-Piece)'
                          : 'Pent Coat (2-Piece)'
                      : garmentType === 'waistcoat'
                        ? waistcoatStyle === 'sherwani'
                          ? 'Sherwani'
                          : 'Waistcoat'
                        : (gender === 'male'
                            ? MENS_GARMENTS
                            : FEMALE_GARMENTS
                          ).find((g) => g.key === garmentType)?.label ||
                          'Custom Garment'}
                  </span>
                </div>
              </div>

              {serviceType === 'stitching' &&
                gender === 'male' &&
                garmentType === 'waistcoat' && (
                  <div className="space-y-2 bg-gray-50/70 border border-gray-100 rounded-2xl p-2.5 sm:p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-1 px-0.5">
                      <span className="text-[11px] sm:text-xs font-extrabold text-gray-900">
                        Select Garment Style
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-semibold text-[#7E153A]">
                        {waistcoatStyle === 'sherwani'
                          ? 'Traditional Formal Sherwani'
                          : 'Classic Formal Sadri / Waistcoat'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                      {(
                        [
                          {
                            key: 'waistcoat' as const,
                            title: 'Waistcoat',
                            desc: 'Classic formal sadri',
                            minPrice: WAISTCOAT_STYLE_TIERS.waistcoat.basic,
                          },
                          {
                            key: 'sherwani' as const,
                            title: 'Sherwani',
                            desc: 'Formal tailored sherwani',
                            minPrice: WAISTCOAT_STYLE_TIERS.sherwani.basic,
                          },
                        ] as const
                      ).map((opt) => {
                        const active = waistcoatStyle === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setWaistcoatStyle(opt.key);
                              if (opt.key === 'sherwani') {
                                setWaistcoatSleeveType('full_sleeves');
                                if (
                                  !WAISTCOAT_SLEEVES.some(
                                    (s) => s.name === cuffStyle
                                  )
                                ) {
                                  setCuffStyle('Plain Sleeve');
                                }
                              } else {
                                setWaistcoatSleeveType('sleeveless');
                              }
                            }}
                            className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              active
                                ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-xs'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-extrabold leading-tight ${
                                  active ? 'text-[#7E153A]' : 'text-gray-900'
                                }`}
                              >
                                {opt.title}
                              </p>
                              <p className="text-[10px] sm:text-[11px] text-gray-500 mt-0.5 leading-tight truncate">
                                From PKR {opt.minPrice.toLocaleString()}
                              </p>
                            </div>
                            <span
                              className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                                active
                                  ? 'border-[#7E153A] bg-[#7E153A] text-white'
                                  : 'border-gray-300 bg-white'
                              }`}
                            >
                              {active && <Check size={10} strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {serviceType === 'stitching' &&
                gender === 'male' &&
                garmentType === 'pant_coat' && (
                  <div className="space-y-2 bg-gray-50/70 border border-gray-100 rounded-2xl p-2.5 sm:p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-1 px-0.5">
                      <span className="text-[11px] sm:text-xs font-extrabold text-gray-900">
                        Select Suit Type
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-semibold text-[#7E153A]">
                        {pantCoatPieces === 'only_coat'
                          ? 'Coat Only'
                          : pantCoatPieces === '3_piece'
                            ? 'Coat + Waistcoat + Pant'
                            : 'Coat + Pant'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                      {(
                        [
                          {
                            key: 'only_coat' as const,
                            title: 'Only Coat',
                            shortTitle: 'Only Coat',
                            desc: 'Coat Only',
                            minPrice: PANT_COAT_PIECE_TIERS.only_coat.basic,
                          },
                          {
                            key: '2_piece' as const,
                            title: '2-Piece Suit',
                            shortTitle: '2-Piece',
                            desc: 'Coat + Pant',
                            minPrice: PANT_COAT_PIECE_TIERS['2_piece'].basic,
                          },
                          {
                            key: '3_piece' as const,
                            title: '3-Piece Suit',
                            shortTitle: '3-Piece',
                            desc: 'Coat + Waistcoat + Pant',
                            minPrice: PANT_COAT_PIECE_TIERS['3_piece'].basic,
                          },
                        ] as const
                      ).map((opt) => {
                        const active = pantCoatPieces === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setPantCoatPieces(opt.key);
                              if (opt.key === 'only_coat') {
                                setPantCoatActiveTab('coat');
                              }
                            }}
                            className={`relative p-2 sm:p-3 rounded-xl border text-center sm:text-left transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 ${
                              active
                                ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-xs'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-[11px] sm:text-xs font-extrabold leading-tight truncate ${
                                  active ? 'text-[#7E153A]' : 'text-gray-900'
                                }`}
                              >
                                <span className="sm:hidden">
                                  {opt.shortTitle}
                                </span>
                                <span className="hidden sm:inline">
                                  {opt.title}
                                </span>
                              </p>
                              <p className="text-[9.5px] sm:text-[11px] text-gray-500 mt-0.5 leading-tight truncate">
                                <span className="sm:hidden">
                                  Rs {opt.minPrice.toLocaleString()}+
                                </span>
                                <span className="hidden sm:inline">
                                  From PKR {opt.minPrice.toLocaleString()}
                                </span>
                              </p>
                            </div>
                            {active && (
                              <span className="sm:hidden absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-xs">
                                <Check size={9} strokeWidth={3} />
                              </span>
                            )}
                            <span
                              className={`hidden sm:flex w-5 h-5 rounded-full items-center justify-center border shrink-0 transition-colors ${
                                active
                                  ? 'border-[#7E153A] bg-[#7E153A] text-white'
                                  : 'border-gray-300 bg-white'
                              }`}
                            >
                              {active && <Check size={10} strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Stitching Tier Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 items-stretch">
                {currentTiers.map((tier) => {
                  const isSelected = stitchingTier === tier.key;

                  return (
                    <button
                      key={tier.key}
                      type="button"
                      onClick={() => setStitchingTier(tier.key)}
                      className={`h-full p-3 sm:p-4 rounded-xl sm:rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 sm:gap-3 ${
                        isSelected
                          ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                      }`}
                    >
                      <div className="space-y-2 sm:space-y-2.5 w-full">
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="min-w-0 flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-start sm:gap-1">
                            <h4
                              className={`font-extrabold text-[13px] sm:text-sm leading-tight ${
                                isSelected ? 'text-[#7E153A]' : 'text-gray-900'
                              }`}
                            >
                              {tier.name}
                            </h4>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                isSelected
                                  ? 'bg-[#7E153A]/10 text-[#7E153A]'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              <Clock size={10} className="shrink-0" />
                              {tier.days}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="sm:hidden text-[13px] font-extrabold text-[#7E153A] font-mono whitespace-nowrap">
                              PKR {tier.price.toLocaleString()}
                            </span>
                            <div
                              className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'border-[#7E153A] bg-[#7E153A] text-white'
                                  : 'border-gray-300 bg-white'
                              }`}
                            >
                              {isSelected && (
                                <Check size={10} strokeWidth={3} />
                              )}
                            </div>
                          </div>
                        </div>

                        <ul className="space-y-1 sm:space-y-1.5">
                          {tier.highlights.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-1.5 text-[11px] sm:text-xs text-gray-600 leading-snug"
                            >
                              <span
                                className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                                  isSelected
                                    ? 'bg-[#7E153A]/12 text-[#7E153A]'
                                    : 'bg-gray-100 text-gray-500'
                                }`}
                              >
                                <Check size={9} strokeWidth={2.8} />
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="hidden sm:flex border-t border-gray-100 pt-2.5 w-full items-baseline justify-between">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                          {serviceType === 'alteration'
                            ? 'Alteration Fee'
                            : 'Stitching Fee'}
                        </span>
                        <span className="text-[15px] font-extrabold text-[#7E153A] font-mono">
                          PKR {tier.price.toLocaleString()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {serviceType === 'alteration' && (
                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-bold text-gray-800 block">
                    Alteration Instructions{' '}
                    <span className="text-gray-400 font-normal">
                      (Optional)
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="e.g. Shorten kameez length by 1.5 inches, tighten waist, taper sleeves..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3 py-2 text-xs text-gray-800 focus:border-[#7E153A] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {/* Navigation Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(1)}
                  className="h-10 sm:h-11 px-4 sm:px-6 text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                >
                  <ArrowLeft size={14} className="mr-1.5" /> Back
                </Button>

                <Button
                  onClick={() =>
                    handleGoToStep(serviceType === 'alteration' ? 4 : 3)
                  }
                  className="h-10 sm:h-11 px-4 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0"
                >
                  <span className="sm:hidden">Continue</span>
                  <span className="hidden sm:inline">
                    {serviceType === 'alteration'
                      ? 'Continue to Measurements'
                      : 'Save & Continue'}
                  </span>{' '}
                  <ArrowRight size={14} className="ml-1.5" />
                </Button>
              </div>
            </div>

            {/* Right Sidebar - Order Summary */}
            <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs space-y-5">
              <div className="space-y-3">
                <span className="text-[11px] font-extrabold text-gray-900 uppercase tracking-wider block">
                  Order Summary
                </span>

                {/* Main Garment Image & Meta */}
                <div className="flex items-start gap-3 p-3 rounded-2xl bg-gray-50/70 border border-gray-100">
                  <div className="w-16 h-20 rounded-xl bg-white border border-gray-200 flex items-center justify-center p-1 overflow-hidden shrink-0 shadow-2xs">
                    <img
                      src={
                        parsedProduct?.images?.[selectedImageIndex] ||
                        parsedProduct?.images?.[0] ||
                        (garmentType === 'frock_maxi'
                          ? '/images/tailor/preview_w_frock.png'
                          : gender === 'female'
                            ? '/images/tailor/preview_w_shalwarkameez.png'
                            : '/images/tailor/preview_m_shalwarkameez.png')
                      }
                      alt="Garment Preview"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h4 className="text-xs font-extrabold text-gray-900 leading-tight">
                      {manualTitle ||
                        (gender === 'male'
                          ? MENS_GARMENTS
                          : FEMALE_GARMENTS
                        ).find((g) => g.key === garmentType)?.label ||
                        'Custom Tailoring'}
                    </h4>
                    <p className="text-[10px] text-gray-400">
                      {manualBrand || 'Unstitched Fabric'}
                    </p>
                    <div className="pt-1 space-y-0.5 text-[10px] text-gray-500">
                      <p>
                        <span className="text-gray-400">Fabric: </span>
                        <span className="font-semibold text-gray-700">
                          {manualFabric ||
                            (gender === 'female'
                              ? 'Lawn Cotton'
                              : 'Cotton Mix')}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-400">Category: </span>
                        <span className="font-semibold text-gray-700">
                          {garmentDisplayName}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Estimated Delivery & Stitching Fee */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                  <Truck size={14} className="text-[#7E153A] shrink-0" />
                  <span className="text-[11px] font-semibold text-gray-700">
                    Estimated Delivery:{' '}
                    <span className="font-extrabold text-gray-900">
                      {currentTierObj.days}
                    </span>
                  </span>
                </div>

                {designAddonTotal > 0 && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/60">
                    <span className="text-xs font-bold text-gray-700">
                      {designAddonLabel}
                    </span>
                    <span className="text-xs font-extrabold text-[#7E153A] font-mono">
                      + PKR {designAddonTotal.toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 rounded-xl bg-red-50/50 border border-red-100">
                  <span className="text-xs font-bold text-gray-700">
                    {designAddonTotal > 0
                      ? 'Total Stitching Price'
                      : `Stitching Fee (${currentTierObj.name})`}
                  </span>
                  <span className="text-sm font-extrabold text-[#7E153A] font-mono">
                    PKR {(stitchingFee + designAddonTotal).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 3: Style Mode Selection & Customization ── */}
        {currentStep === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start font-sans">
            {/* Main Styling Section (2 Columns) */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs space-y-5 sm:space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-gray-100">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                      {garmentType === 'frock_maxi'
                        ? '3. Choose Your Frock Style'
                        : '3. Customize Your Garment'}
                    </h2>
                  </div>
                  <p className="text-xs text-gray-500">
                    Select your preferred style options and optionally attach
                    reference photos at the bottom.
                  </p>
                </div>

                {/* Gender Indicator & Selected Garment Badge */}
                <div className="self-start sm:self-auto flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold text-[#7E153A] bg-red-50 border border-red-100 whitespace-nowrap">
                    {gender === 'female' ? "Women's Outfit" : "Men's Outfit"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 whitespace-nowrap">
                    <Scissors size={12} className="text-[#7E153A]" />
                    {garmentType === 'pant_coat'
                      ? pantCoatPieces === 'only_coat'
                        ? 'Pent Coat (Only Coat)'
                        : pantCoatPieces === '3_piece'
                          ? 'Pent Coat (3-Piece)'
                          : 'Pent Coat (2-Piece)'
                      : garmentType === 'waistcoat'
                        ? waistcoatStyle === 'sherwani'
                          ? 'Sherwani'
                          : 'Waistcoat'
                        : (gender === 'male'
                            ? MENS_GARMENTS
                            : FEMALE_GARMENTS
                          ).find((g) => g.key === garmentType)?.label ||
                          'Custom Garment'}
                  </span>
                </div>
              </div>

              {/* Full Customization Studio (direct, no mode bypass) */}
              <div className="space-y-7 animate-step-forward">
                {/* ── FROCK CUSTOMIZATION STUDIO ── */}
                {garmentType === 'frock_maxi' ? (
                  <div className="space-y-7">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
                        <span>Female Frock Design Selection</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Customize your frock neck design, sleeve style, frock
                        flare, and daman hemline.
                      </p>
                    </div>

                    {/* 1. Neck Design */}
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between pb-1">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-gray-800">
                              1. Neck Design
                            </span>
                            <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 300
                            </span>
                            <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                              {neckStyle}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Select your preferred neck design for the front cut.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5">
                        {FROCK_NECKLINES.map((item) => {
                          const isSelected = neckStyle === item.name;
                          const extra = item.extraPrice ?? 0;
                          return (
                            <div
                              key={item.name}
                              onClick={() => setNeckStyle(item.name)}
                              className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                isSelected
                                  ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                  : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                              }`}
                            >
                              <div className="w-full aspect-[2.2/1] sm:aspect-[2.1/1] overflow-hidden relative bg-[#c8b4a5]">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                />
                                {isSelected && (
                                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                    <Check size={11} strokeWidth={3.5} />
                                  </div>
                                )}
                              </div>
                              <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                <p
                                  className={`text-xs font-bold leading-tight ${
                                    isSelected
                                      ? 'text-[#7E153A]'
                                      : 'text-gray-800'
                                  }`}
                                >
                                  {item.name}
                                </p>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                    extra === 0
                                      ? isSelected
                                        ? 'bg-[#7E153A] text-white'
                                        : 'bg-gray-100 text-gray-600'
                                      : isSelected
                                        ? 'bg-[#7E153A] text-white'
                                        : 'bg-red-50 text-[#7E153A]'
                                  }`}
                                >
                                  {extra === 0
                                    ? 'Included'
                                    : `+ Rs. ${extra.toLocaleString()}`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Sleeve Style */}
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-gray-800">
                              2. Sleeve Style
                            </span>
                            <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 500
                            </span>
                            <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                              {frockSleeveType === 'sleeveless'
                                ? 'Sleeveless'
                                : sleeveStyle}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose whether you prefer sleeves or a sleeveless
                            design.
                          </p>
                        </div>

                        {/* Sleeve or Sleeveless Toggle */}
                        <div className="flex bg-gray-100 p-1 rounded-xl self-start sm:self-auto border border-gray-200/50">
                          <button
                            type="button"
                            onClick={() => {
                              setFrockSleeveType('with_sleeves');
                              if (sleeveStyle === 'Sleeveless')
                                setSleeveStyle('Full');
                            }}
                            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                              frockSleeveType === 'with_sleeves'
                                ? 'bg-white text-[#7E153A] shadow-xs'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            With Sleeves
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFrockSleeveType('sleeveless');
                              setSleeveStyle('Sleeveless');
                            }}
                            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                              frockSleeveType === 'sleeveless'
                                ? 'bg-white text-[#7E153A] shadow-xs'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            <span>Sleeveless</span>
                            <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                              No extra
                            </span>
                          </button>
                        </div>
                      </div>

                      {frockSleeveType === 'with_sleeves' ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5 animate-in fade-in-50 duration-200">
                          {FROCK_SLEEVES.map((item) => {
                            const isSelected = sleeveStyle === item.name;
                            const extra = item.extraPrice ?? 0;
                            return (
                              <div
                                key={item.name}
                                onClick={() => setSleeveStyle(item.name)}
                                className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                  isSelected
                                    ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                    : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                }`}
                              >
                                <div className="w-full aspect-[2.2/1] sm:aspect-[2.1/1] overflow-hidden relative bg-[#c8b4a5]">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                  />
                                  {isSelected && (
                                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                      <Check size={11} strokeWidth={3.5} />
                                    </div>
                                  )}
                                </div>
                                <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                  <p
                                    className={`text-xs font-bold leading-tight ${
                                      isSelected
                                        ? 'text-[#7E153A]'
                                        : 'text-gray-800'
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                      extra === 0
                                        ? isSelected
                                          ? 'bg-[#7E153A] text-white'
                                          : 'bg-gray-100 text-gray-600'
                                        : isSelected
                                          ? 'bg-[#7E153A] text-white'
                                          : 'bg-red-50 text-[#7E153A]'
                                    }`}
                                  >
                                    {extra === 0
                                      ? 'Included'
                                      : `+ Rs. ${extra.toLocaleString()}`}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-2xl border-2 border-dashed border-[#7E153A]/30 bg-red-50/20 p-5 flex flex-col sm:flex-row items-center gap-3.5 text-center sm:text-left animate-in fade-in-50 duration-200">
                          <div className="w-11 h-11 rounded-2xl bg-[#7E153A]/10 text-[#7E153A] flex items-center justify-center shrink-0">
                            <Scissors size={20} />
                          </div>
                          <div>
                            <div className="flex items-center justify-center sm:justify-start gap-2">
                              <h4 className="text-xs font-extrabold text-gray-900">
                                Sleeveless Frock Selected
                              </h4>
                              <span className="text-[9px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                                No extra
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              No sleeves will be stitched. Armhole opening will
                              be tailored to perfection.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3. Frock Style */}
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between pb-1">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-gray-800">
                              3. Frock Style
                            </span>
                            <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 1,500
                            </span>
                            <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                              {frockStyle}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Select the body cut and flare silhouette for your
                            frock.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5">
                        {FROCK_STYLES.map((item) => {
                          const isSelected = frockStyle === item.name;
                          const extra = item.extraPrice ?? 0;
                          return (
                            <div
                              key={item.name}
                              onClick={() => setFrockStyle(item.name)}
                              className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                isSelected
                                  ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                  : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                              }`}
                            >
                              <div className="w-full aspect-[2.2/1] sm:aspect-[2.1/1] overflow-hidden relative bg-[#c8b4a5]">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                />
                                {isSelected && (
                                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                    <Check size={11} strokeWidth={3.5} />
                                  </div>
                                )}
                              </div>
                              <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                <p
                                  className={`text-xs font-bold leading-tight ${
                                    isSelected
                                      ? 'text-[#7E153A]'
                                      : 'text-gray-800'
                                  }`}
                                >
                                  {item.name}
                                </p>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                    extra === 0
                                      ? isSelected
                                        ? 'bg-[#7E153A] text-white'
                                        : 'bg-gray-100 text-gray-600'
                                      : isSelected
                                        ? 'bg-[#7E153A] text-white'
                                        : 'bg-red-50 text-[#7E153A]'
                                  }`}
                                >
                                  {extra === 0
                                    ? 'Included'
                                    : `+ Rs. ${extra.toLocaleString()}`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 4. Daman Style */}
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between pb-1">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-gray-800">
                              4. Daman Style
                            </span>
                            <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 500
                            </span>
                            <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                              {damanStyle}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Select the bottom daman hemline finish.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-3.5">
                        {FROCK_DAMANS.map((item) => {
                          const isSelected = damanStyle === item.name;
                          const extra = item.extraPrice ?? 0;
                          return (
                            <div
                              key={item.name}
                              onClick={() => setDamanStyle(item.name)}
                              className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                isSelected
                                  ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                  : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                              }`}
                            >
                              <div className="w-full aspect-[2.2/1] sm:aspect-[2.1/1] overflow-hidden relative bg-[#c8b4a5]">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                />
                                {isSelected && (
                                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                    <Check size={11} strokeWidth={3.5} />
                                  </div>
                                )}
                              </div>
                              <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                <p
                                  className={`text-xs font-bold leading-tight ${
                                    isSelected
                                      ? 'text-[#7E153A]'
                                      : 'text-gray-800'
                                  }`}
                                >
                                  {item.name}
                                </p>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                    extra === 0
                                      ? isSelected
                                        ? 'bg-[#7E153A] text-white'
                                        : 'bg-gray-100 text-gray-600'
                                      : isSelected
                                        ? 'bg-[#7E153A] text-white'
                                        : 'bg-red-50 text-[#7E153A]'
                                  }`}
                                >
                                  {extra === 0
                                    ? 'Included'
                                    : `+ Rs. ${extra.toLocaleString()}`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : garmentType === 'waistcoat' ? (
                  /* ── MEN'S WAISTCOAT / SHERWANI CUSTOMIZATION STUDIO ── */
                  <div className="space-y-6 pt-5 border-t border-gray-100">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
                        <span>
                          Men’s{' '}
                          {waistcoatStyle === 'sherwani'
                            ? 'Sherwani'
                            : 'Waistcoat'}{' '}
                          Design Selection
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {waistcoatStyle === 'sherwani'
                          ? 'Choose your sherwani style and sleeve options.'
                          : 'Customize your waistcoat collar style and sleeve options.'}
                      </p>
                    </div>

                    {waistcoatStyle === 'sherwani' ? (
                      /* ── 1. Sherwani / Long Coat Style ── */
                      <div className="space-y-2.5 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>1. Sherwani Style</span>
                            <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 1,500
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-[#7E153A]">
                            {sherwaniStyle}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          Choose the style of your sherwani / long coat.
                        </p>

                        <div className="grid grid-cols-3 gap-2 sm:gap-3.5 max-w-xl">
                          {SHERWANI_STYLES.map((item) => {
                            const isSelected = sherwaniStyle === item.name;
                            const extra = item.extraPrice ?? 0;
                            return (
                              <div
                                key={item.name}
                                onClick={() => setSherwaniStyle(item.name)}
                                className={`rounded-xl sm:rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                  isSelected
                                    ? 'border-[#7E153A] bg-[#FFF8FA] shadow-sm ring-1 ring-[#7E153A]/30'
                                    : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                }`}
                              >
                                <div className="w-full aspect-[1.1/1] sm:aspect-[1.2/1] overflow-hidden relative bg-[#efe9e2]">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                  />
                                  {isSelected && (
                                    <div className="absolute top-1.5 right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                      <Check size={10} strokeWidth={3.5} />
                                    </div>
                                  )}
                                </div>
                                <div className="py-2 px-1.5 sm:py-2.5 sm:px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px] sm:min-h-[60px]">
                                  <p
                                    className={`text-[11px] sm:text-xs font-bold leading-tight ${
                                      isSelected
                                        ? 'text-[#7E153A]'
                                        : 'text-gray-900'
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                  <span
                                    className={`text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                      isSelected && extra === 0
                                        ? 'bg-[#7E153A] text-white'
                                        : extra === 0
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-red-50 text-[#7E153A]'
                                    }`}
                                  >
                                    {extra === 0
                                      ? 'Included'
                                      : `+ Rs. ${extra.toLocaleString()}`}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      /* ── 1. Waistcoat Collar Style ── */
                      <div className="space-y-2.5 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>1. Collar Style</span>
                            <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 500
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-[#7E153A]">
                            {collarStyle}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          Choose your preferred collar style for your waistcoat.
                        </p>

                        <div className="grid grid-cols-3 gap-2 sm:gap-3.5 max-w-xl">
                          {WAISTCOAT_COLLARS.map((item) => {
                            const isSelected = collarStyle === item.name;
                            const extra = item.extraPrice ?? 0;
                            return (
                              <div
                                key={item.name}
                                onClick={() => setCollarStyle(item.name)}
                                className={`rounded-xl sm:rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                  isSelected
                                    ? 'border-[#7E153A] bg-[#FFF8FA] shadow-sm ring-1 ring-[#7E153A]/30'
                                    : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                }`}
                              >
                                <div className="w-full aspect-[1.1/1] sm:aspect-[1.15/1] overflow-hidden relative bg-[#e6dfd7]">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                  />
                                  {isSelected && (
                                    <div className="absolute top-1.5 right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                      <Check size={10} strokeWidth={3.5} />
                                    </div>
                                  )}
                                </div>
                                <div className="py-2 px-1.5 sm:py-2.5 sm:px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px] sm:min-h-[60px]">
                                  <p
                                    className={`text-[11px] sm:text-xs font-bold leading-tight ${
                                      isSelected
                                        ? 'text-[#7E153A]'
                                        : 'text-gray-900'
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                  <span
                                    className={`text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                      isSelected && extra === 0
                                        ? 'bg-[#7E153A] text-white'
                                        : extra === 0
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-red-50 text-[#7E153A]'
                                    }`}
                                  >
                                    {extra === 0
                                      ? 'Included'
                                      : `+ Rs. ${extra.toLocaleString()}`}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. Sleeve Option (Sleeveless vs Full Sleeves) */}
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>2. Sleeve Option</span>
                            <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              {waistcoatSleeveType === 'sleeveless'
                                ? 'Sleeveless'
                                : 'Full Sleeves'}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose whether your{' '}
                            {waistcoatStyle === 'sherwani'
                              ? 'sherwani'
                              : 'waistcoat'}{' '}
                            is sleeveless or has full sleeves.
                          </p>
                        </div>

                        {/* Sleeves Toggle */}
                        <div className="flex bg-gray-100 p-1 rounded-xl self-start sm:self-auto border border-gray-200/50">
                          <button
                            type="button"
                            onClick={() => {
                              setWaistcoatSleeveType('sleeveless');
                            }}
                            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                              waistcoatSleeveType === 'sleeveless'
                                ? 'bg-white text-[#7E153A] shadow-xs'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            Sleeveless
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setWaistcoatSleeveType('full_sleeves');
                              if (
                                !WAISTCOAT_SLEEVES.some(
                                  (s) => s.name === cuffStyle
                                )
                              ) {
                                setCuffStyle('Plain Sleeve');
                              }
                            }}
                            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                              waistcoatSleeveType === 'full_sleeves'
                                ? 'bg-white text-[#7E153A] shadow-xs'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            Full Sleeves
                          </button>
                        </div>
                      </div>

                      {/* If Full Sleeves is selected, show Full Sleeve Designs */}
                      {waistcoatSleeveType === 'full_sleeves' && (
                        <div className="space-y-2 pt-2 animate-in fade-in-50 duration-200">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>Full Sleeve Designs</span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose your full sleeve cuff design.
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {WAISTCOAT_SLEEVES.map((item) => {
                              const isSelected = cuffStyle === item.name;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setCuffStyle(item.name)}
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#c4b4a6]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-3 bg-white flex items-center justify-center min-h-[44px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : garmentType === 'pant_coat' ? (
                  /* ── MEN'S PANT COAT CUSTOMIZATION STUDIO ── */
                  <div className="space-y-6 pt-5 border-t border-gray-100">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-gray-900">
                        <span>Men’s Pant Coat Customization</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {hasTrouser
                          ? 'Customize your coat / blazer styling and formal trouser details.'
                          : 'Customize your coat / blazer styling details.'}
                      </p>
                    </div>

                    {/* Sub-Tab Selector: Coat / Blazer vs Trouser */}
                    {hasTrouser && (
                      <div className="flex bg-gray-100 p-1 rounded-2xl w-full sm:w-auto self-start border border-gray-200/60 max-w-md">
                        <button
                          type="button"
                          onClick={() => setPantCoatActiveTab('coat')}
                          className={`flex-1 py-2 px-4 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            pantCoatActiveTab === 'coat'
                              ? 'bg-white text-[#7E153A] shadow-xs'
                              : 'text-gray-500 hover:text-gray-900'
                          }`}
                        >
                          <span>Coat / Blazer (5)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPantCoatActiveTab('trouser')}
                          className={`flex-1 py-2 px-4 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            pantCoatActiveTab === 'trouser'
                              ? 'bg-white text-[#7E153A] shadow-xs'
                              : 'text-gray-500 hover:text-gray-900'
                          }`}
                        >
                          <span>Trouser (4)</span>
                        </button>
                      </div>
                    )}

                    {!hasTrouser || pantCoatActiveTab === 'coat' ? (
                      <div className="space-y-6 animate-in fade-in-50 duration-200">
                        {/* 1. Coat / Blazer Style */}
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-wrap text-xs font-bold text-gray-800">
                              <span>1. Coat / Blazer Style</span>
                              <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                + Rs. 0 – 300
                              </span>
                              <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                                {pantCoatStyle}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose your buttoning style and breasted cut.
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {PANT_COAT_STYLES.map((item) => {
                              const isSelected = pantCoatStyle === item.name;
                              const extra = item.extraPrice ?? 0;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setPantCoatStyle(item.name)}
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#7a716c]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                        isSelected
                                          ? 'bg-[#7E153A] text-white'
                                          : extra === 0
                                            ? 'bg-gray-100 text-gray-600'
                                            : 'bg-red-50 text-[#7E153A]'
                                      }`}
                                    >
                                      {extra === 0
                                        ? 'Included'
                                        : `+ Rs. ${extra.toLocaleString()}`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 2. Coat Collar / Lapel */}
                        <div className="space-y-2 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-800">
                              <span>2. Coat Collar / Lapel</span>
                              <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                + Rs. 0 – 400
                              </span>
                              <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                                {pantCoatLapel}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Select lapel design for the jacket neckline.
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {PANT_COAT_LAPELS.map((item) => {
                              const isSelected = pantCoatLapel === item.name;
                              const extra = item.extraPrice ?? 0;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setPantCoatLapel(item.name)}
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#7a716c]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                        isSelected
                                          ? 'bg-[#7E153A] text-white'
                                          : extra === 0
                                            ? 'bg-gray-100 text-gray-600'
                                            : 'bg-red-50 text-[#7E153A]'
                                      }`}
                                    >
                                      {extra === 0
                                        ? 'Included'
                                        : `+ Rs. ${extra.toLocaleString()}`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 3. Coat Pocket Design */}
                        <div className="space-y-2 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-800">
                              <span>3. Coat Pocket Design</span>
                              <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                + Rs. 0 – 300
                              </span>
                              <span className="text-[10px] text-gray-600 font-semibold bg-gray-100 px-2 py-0.5 rounded-full">
                                {pantCoatPocket}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose pocket style for the jacket front.
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {PANT_COAT_POCKETS.map((item) => {
                              const isSelected = pantCoatPocket === item.name;
                              const extra = item.extraPrice ?? 0;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setPantCoatPocket(item.name)}
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#7a716c]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-2.5 bg-white flex flex-col items-center justify-center gap-1 min-h-[54px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                        isSelected
                                          ? 'bg-[#7E153A] text-white'
                                          : extra === 0
                                            ? 'bg-gray-100 text-gray-600'
                                            : 'bg-red-50 text-[#7E153A]'
                                      }`}
                                    >
                                      {extra === 0
                                        ? 'Included'
                                        : `+ Rs. ${extra.toLocaleString()}`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 4. Coat Sleeve / Cuff */}
                        <div className="space-y-2 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-800">
                              <span>4. Coat Sleeve / Cuff</span>
                              <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                {pantCoatCuff}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose cuff buttoning and sleeve finish.
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {PANT_COAT_CUFFS.map((item) => {
                              const isSelected = pantCoatCuff === item.name;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setPantCoatCuff(item.name)}
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#7a716c]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-3 bg-white flex items-center justify-center min-h-[44px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 5. Coat Back Design / Vent */}
                        <div className="space-y-2 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-800">
                              <span>5. Coat Back Design / Vent</span>
                              <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                {pantCoatVent}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose back vent slits for drape and mobility.
                          </p>

                          <div className="grid grid-cols-3 gap-2 sm:gap-3.5 max-w-2xl">
                            {PANT_COAT_VENTS.map((item) => {
                              const isSelected = pantCoatVent === item.name;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setPantCoatVent(item.name)}
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#7a716c]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-3 bg-white flex items-center justify-center min-h-[44px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {hasTrouser && (
                          <div className="pt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setPantCoatActiveTab('trouser')}
                              className="px-5 py-2.5 bg-[#7E153A] text-white text-xs font-bold rounded-xl hover:bg-[#68112f] transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              Customize Trouser Details →
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-6 animate-in fade-in-50 duration-200">
                        {/* 6. Trouser Design */}
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-800">
                              <span>6. Trouser Design</span>
                              <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                {pantCoatTrouserFit}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose overall fit and silhouette style.
                          </p>

                          <div className="grid grid-cols-3 gap-2 sm:gap-3.5 max-w-2xl">
                            {PANT_COAT_TROUSER_DESIGNS.map((item) => {
                              const isSelected =
                                pantCoatTrouserFit === item.name;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() =>
                                    setPantCoatTrouserFit(item.name)
                                  }
                                  className={`rounded-2xl border-2 overflow-hidden text-center cursor-pointer transition-all flex flex-col group ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#7E153A]/5 shadow-sm ring-1 ring-[#7E153A]/30'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.86/1] overflow-hidden relative bg-[#7a716c]">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-3 bg-white flex items-center justify-center min-h-[44px]">
                                    <p
                                      className={`text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-800'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="pt-2 flex justify-start">
                          <button
                            type="button"
                            onClick={() => setPantCoatActiveTab('coat')}
                            className="px-5 py-2.5 bg-gray-100 text-gray-700 text-xs font-bold rounded-xl hover:bg-gray-200 transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            ← Back to Coat / Blazer
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ── STANDARD CUSTOMIZATION STUDIO (Collar, Cuff, Trouser) (Screenshot 2 & 3) ── */
                  <div className="space-y-6 pt-5 border-t border-gray-100">
                    {/* 1. Collar / Neck Design Row */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                        <span>
                          {gender === 'female'
                            ? 'Neck Design'
                            : 'Collar Design'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        {gender === 'female'
                          ? 'Choose your preferred neck style.'
                          : 'Choose your preferred collar style.'}
                      </p>

                      {/* Cards Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                        {(() => {
                          const activeCollars =
                            gender === 'female' ? WOMEN_COLLARS : MEN_COLLARS;
                          return activeCollars.map((item, idx) => {
                            const isSelected =
                              collarStyle === item.name ||
                              (!activeCollars.some(
                                (c) => c.name === collarStyle
                              ) &&
                                idx === 0);
                            return (
                              <div
                                key={item.name}
                                onClick={() => setCollarStyle(item.name)}
                                className={`group rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col p-0 ${
                                  isSelected
                                    ? 'border-[#7E153A] bg-red-50/20 ring-2 ring-[#7E153A]/20 shadow-sm'
                                    : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                }`}
                              >
                                <div
                                  className={`w-full aspect-[2.2/1] sm:aspect-[2.1/1] overflow-hidden relative flex items-center justify-center ${
                                    gender === 'female'
                                      ? 'bg-[#ded7d3]'
                                      : 'bg-[#c4b4a6]'
                                  }`}
                                >
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                  />
                                  {isSelected && (
                                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                      <Check size={11} strokeWidth={3.5} />
                                    </div>
                                  )}
                                </div>
                                <div className="py-2.5 px-3 text-left bg-white">
                                  <p
                                    className={`text-xs sm:text-sm font-bold leading-tight ${
                                      isSelected
                                        ? 'text-[#7E153A]'
                                        : 'text-gray-900'
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {/* 2. Sleeve Style Row for Women */}
                    {gender === 'female' && (
                      <div className="space-y-2 border-t border-gray-100 pt-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-gray-800">
                                Sleeve Style
                              </span>
                              <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                {womenSleeveType === 'sleeveless'
                                  ? 'Sleeveless'
                                  : womenSleeveLength}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              Choose whether you prefer sleeves or a sleeveless
                              design.
                            </p>
                          </div>

                          {/* Sleeve or Sleeveless Toggle */}
                          <div className="flex bg-gray-100 p-1 rounded-xl self-start sm:self-auto border border-gray-200/50">
                            <button
                              type="button"
                              onClick={() => {
                                setWomenSleeveType('with_sleeves');
                                setSleeveStyle(womenSleeveLength);
                              }}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                womenSleeveType === 'with_sleeves'
                                  ? 'bg-white text-[#7E153A] shadow-xs'
                                  : 'text-gray-500 hover:text-gray-900'
                              }`}
                            >
                              With Sleeves
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWomenSleeveType('sleeveless');
                                setSleeveStyle('Sleeveless');
                              }}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                womenSleeveType === 'sleeveless'
                                  ? 'bg-white text-[#7E153A] shadow-xs'
                                  : 'text-gray-500 hover:text-gray-900'
                              }`}
                            >
                              Sleeveless
                            </button>
                          </div>
                        </div>

                        {womenSleeveType === 'with_sleeves' ? (
                          <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-xl">
                            {WOMEN_SLEEVES.map((item) => {
                              const isSelected =
                                womenSleeveLength === item.name;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => {
                                    setWomenSleeveLength(item.name as any);
                                    setSleeveStyle(item.name);
                                  }}
                                  className={`group rounded-xl sm:rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-red-50/20 ring-2 ring-[#7E153A]/20 shadow-sm'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  } p-0`}
                                >
                                  <div className="w-full aspect-[4/3] sm:aspect-[16/10] bg-[#d2bfad] overflow-hidden relative flex items-center justify-center">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-1.5 right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={10} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2 px-2 sm:py-2.5 sm:px-3 text-center sm:text-left bg-white">
                                    <p
                                      className={`text-[11px] sm:text-xs font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-900'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                    <span className="text-[9.5px] sm:text-[11px] text-gray-500 font-medium block mt-0.5 leading-tight">
                                      {item.name === 'Half sleeve'
                                        ? 'Elbow Length'
                                        : item.name === 'Three Quarter'
                                          ? 'Mid Forearm'
                                          : 'Wrist Length'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="w-full rounded-2xl border-2 border-dashed border-[#7E153A]/30 bg-red-50/20 p-5 flex flex-col sm:flex-row items-center gap-3.5 text-center sm:text-left">
                            <div className="w-11 h-11 rounded-2xl bg-[#7E153A]/10 text-[#7E153A] flex items-center justify-center shrink-0">
                              <Scissors size={20} />
                            </div>
                            <div>
                              <div className="flex items-center justify-center sm:justify-start gap-2">
                                <h4 className="text-xs font-extrabold text-gray-900">
                                  Sleeveless Kurta / Kameez Selected
                                </h4>
                                <span className="text-[9px] font-bold bg-[#7E153A] text-white px-2 py-0.5 rounded-full">
                                  Active
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-500 mt-1">
                                No sleeve measurements will be required in the
                                next step. Our master tailors will neatly finish
                                the armholes with custom facing or piping.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3a. Front Opening Style (Women Only Shirt only) */}
                    {gender === 'female' && garmentType === 'kameez_only' && (
                      <div className="space-y-2.5 border-t border-gray-100 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>Front Opening Style</span>
                            <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 300 – 500 · Optional
                            </span>
                          </div>
                          {shirtFrontOpening && (
                            <button
                              type="button"
                              onClick={() => setShirtFrontOpening('')}
                              className="text-[11px] font-semibold text-gray-500 hover:text-[#7E153A] underline cursor-pointer"
                            >
                              Clear (Standard Front)
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-400">
                          Choose your preferred front opening design, or leave
                          unselected for a standard closed front.
                        </p>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                          {WOMEN_SHIRT_FRONT_OPENINGS.map((item) => {
                            const isSelected = shirtFrontOpening === item.name;
                            const extra = item.extraPrice ?? 0;
                            return (
                              <div
                                key={item.name}
                                onClick={() =>
                                  setShirtFrontOpening(
                                    isSelected ? '' : item.name
                                  )
                                }
                                className={`group rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col p-0 ${
                                  isSelected
                                    ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/20 shadow-sm'
                                    : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                }`}
                              >
                                <div className="w-full aspect-[2/1] sm:aspect-[1.95/1] bg-[#f2e5dd] overflow-hidden relative flex items-center justify-center">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                  />
                                  {isSelected && (
                                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                      <Check size={11} strokeWidth={3.5} />
                                    </div>
                                  )}
                                </div>
                                <div className="py-2.5 px-3 text-left bg-white space-y-1.5">
                                  <p
                                    className={`text-xs sm:text-sm font-bold leading-tight ${
                                      isSelected
                                        ? 'text-[#7E153A]'
                                        : 'text-gray-900'
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-[#7E153A]">
                                    + Rs. {extra.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 3b. Sleeve Type (Women Only Shirt) vs Cuff / Sleeve Design Row */}
                    {hasSleeves &&
                      (gender === 'female' && garmentType === 'kameez_only' ? (
                        <div className="space-y-2 border-t border-gray-100 pt-4">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>Sleeve Type</span>
                            <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                              + Rs. 0 – 500
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Choose your sleeve type for the selected style.
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {WOMEN_SHIRT_SLEEVE_TYPES.map((item) => {
                              const isSelected = shirtSleeveType === item.name;
                              const extra = item.extraPrice ?? 0;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setShirtSleeveType(item.name)}
                                  className={`group rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col p-0 ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/20 shadow-sm'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div className="w-full aspect-[2/1] sm:aspect-[1.95/1] bg-[#f2e5dd] overflow-hidden relative flex items-center justify-center">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-3 text-left bg-white space-y-1.5">
                                    <p
                                      className={`text-xs sm:text-sm font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-900'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                    <span
                                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        isSelected && extra === 0
                                          ? 'bg-[#7E153A] text-white'
                                          : extra === 0
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-red-50 text-[#7E153A]'
                                      }`}
                                    >
                                      {extra === 0
                                        ? 'Included'
                                        : `+ Rs. ${extra.toLocaleString()}`}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 border-t border-gray-100 pt-4">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>
                              {gender === 'female'
                                ? 'Female Kurta Sleeves'
                                : 'Cuff Design'}
                            </span>
                            {gender === 'female' && (
                              <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                + Rs. 0 – 150
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-400">
                            {gender === 'female'
                              ? 'Choose the sleeve style for your kurta / kameez.'
                              : 'Choose the cuff style for your sleeves.'}
                          </p>

                          {/* Cards Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
                            {(() => {
                              const activeCuffs =
                                gender === 'female' ? WOMEN_CUFFS : MEN_CUFFS;
                              return activeCuffs.map((item, idx) => {
                                const isSelected =
                                  cuffStyle === item.name ||
                                  (!activeCuffs.some(
                                    (c) => c.name === cuffStyle
                                  ) &&
                                    idx === 0);
                                const extra = item.extraPrice ?? 0;
                                return (
                                  <div
                                    key={item.name}
                                    onClick={() => setCuffStyle(item.name)}
                                    className={`group rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col p-0 ${
                                      isSelected
                                        ? 'border-[#7E153A] bg-red-50/20 ring-2 ring-[#7E153A]/20 shadow-sm'
                                        : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                    }`}
                                  >
                                    <div
                                      className={`w-full overflow-hidden relative flex items-center justify-center ${
                                        gender === 'female'
                                          ? 'aspect-[2.2/1] sm:aspect-[2.1/1] bg-[#d2bfad]'
                                          : 'aspect-[2/1] sm:aspect-[1.86/1] bg-[#c4b4a6]'
                                      }`}
                                    >
                                      <img
                                        src={item.image}
                                        alt={item.name}
                                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                      />
                                      {isSelected && (
                                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                          <Check size={11} strokeWidth={3.5} />
                                        </div>
                                      )}
                                    </div>
                                    <div className="py-2.5 px-3 text-left bg-white space-y-1.5">
                                      <p
                                        className={`text-xs sm:text-sm font-bold leading-tight ${
                                          isSelected
                                            ? 'text-[#7E153A]'
                                            : 'text-gray-900'
                                        }`}
                                      >
                                        {item.name}
                                      </p>
                                      {gender === 'female' && (
                                        <span
                                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                            isSelected && extra === 0
                                              ? 'bg-[#7E153A] text-white'
                                              : extra === 0
                                                ? 'bg-emerald-50 text-emerald-700'
                                                : 'bg-red-50 text-[#7E153A]'
                                          }`}
                                        >
                                          {extra === 0
                                            ? 'Included'
                                            : `+ Rs. ${extra.toLocaleString()}`}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        </div>
                      ))}

                    {/* 3. Trouser / Shalwar Design Row (Only for garments with trousers) */}
                    {hasTrouser && (
                      <div className="space-y-3 border-t border-gray-100 pt-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                              <span>
                                {bottomType === 'shalwar'
                                  ? 'Shalwar Designs'
                                  : 'Trouser Designs'}
                              </span>
                              {(gender === 'female' ||
                                bottomType === 'shalwar') && (
                                <span className="text-[10px] text-[#7E153A] font-semibold bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                                  {gender === 'female'
                                    ? bottomType === 'shalwar'
                                      ? '+ Rs. 0 – 300'
                                      : '+ Rs. 0 – 200'
                                    : '+ Rs. 0 – 250'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-400">
                              {bottomType === 'shalwar'
                                ? 'Select the shalwar style you prefer.'
                                : 'Select the trouser style you prefer.'}
                            </p>
                          </div>

                          {/* Trouser vs Shalwar Selector */}
                          <div className="flex bg-gray-100 p-1 rounded-xl self-start sm:self-auto border border-gray-200/50">
                            <button
                              type="button"
                              onClick={() => {
                                setBottomType('trouser');
                                setTrouserStyle(
                                  gender === 'female'
                                    ? WOMEN_TROUSERS[0].name
                                    : MEN_TROUSERS[0].name
                                );
                              }}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                bottomType === 'trouser'
                                  ? 'bg-white text-[#7E153A] shadow-xs'
                                  : 'text-gray-500 hover:text-gray-900'
                              }`}
                            >
                              Trouser
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBottomType('shalwar');
                                setTrouserStyle('Classic Shalwar');
                              }}
                              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                bottomType === 'shalwar'
                                  ? 'bg-white text-[#7E153A] shadow-xs'
                                  : 'text-gray-500 hover:text-gray-900'
                              }`}
                            >
                              Shalwar
                            </button>
                          </div>
                        </div>

                        {/* Cards Grid */}
                        <div
                          className={`grid gap-2.5 sm:gap-3.5 ${
                            bottomType === 'trouser' && gender === 'male'
                              ? 'grid-cols-3 max-w-2xl'
                              : 'grid-cols-2 sm:grid-cols-4'
                          }`}
                        >
                          {(() => {
                            const activeTrousers =
                              bottomType === 'shalwar'
                                ? gender === 'female'
                                  ? WOMEN_SHALWARS
                                  : MEN_SHALWARS
                                : gender === 'female'
                                  ? WOMEN_TROUSERS
                                  : MEN_TROUSERS;
                            return activeTrousers.map((item, idx) => {
                              const isSelected =
                                trouserStyle === item.name ||
                                (!activeTrousers.some(
                                  (t) => t.name === trouserStyle
                                ) &&
                                  idx === 0);
                              const extra = item.extraPrice ?? 0;
                              return (
                                <div
                                  key={item.name}
                                  onClick={() => setTrouserStyle(item.name)}
                                  className={`group rounded-2xl border-2 transition-all cursor-pointer overflow-hidden flex flex-col p-0 ${
                                    isSelected
                                      ? 'border-[#7E153A] bg-red-50/20 ring-2 ring-[#7E153A]/20 shadow-sm'
                                      : 'border-gray-200 hover:border-gray-300 bg-white hover:shadow-xs'
                                  }`}
                                >
                                  <div
                                    className={`w-full aspect-[2.2/1] sm:aspect-[2.1/1] overflow-hidden relative flex items-center justify-center ${
                                      gender === 'female'
                                        ? 'bg-[#ded7d3]'
                                        : 'bg-[#c4b4a6]'
                                    }`}
                                  >
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                        <Check size={11} strokeWidth={3.5} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="py-2.5 px-3 text-left bg-white space-y-1.5">
                                    <p
                                      className={`text-xs sm:text-sm font-bold leading-tight ${
                                        isSelected
                                          ? 'text-[#7E153A]'
                                          : 'text-gray-900'
                                      }`}
                                    >
                                      {item.name}
                                    </p>
                                    {(gender === 'female' ||
                                      bottomType === 'shalwar') && (
                                      <span
                                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          isSelected && extra === 0
                                            ? 'bg-[#7E153A] text-white'
                                            : extra === 0
                                              ? 'bg-emerald-50 text-emerald-700'
                                              : 'bg-red-50 text-[#7E153A]'
                                        }`}
                                      >
                                        {extra === 0
                                          ? 'Included'
                                          : `+ Rs. ${extra.toLocaleString()}`}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Daman Design (Female: Shalwar Kameez & Only Shirt; Male: Shalwar Kameez) */}
                    <div className="space-y-3 pt-2 border-t border-gray-100">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <span>Daman Design</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                              Included
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            Choose your preferred daman style.
                          </p>
                        </div>
                      </div>

                      <div
                        className={`grid gap-2.5 sm:gap-3 ${
                          gender === 'female'
                            ? 'grid-cols-3 max-w-md'
                            : 'grid-cols-2 max-w-[300px]'
                        }`}
                      >
                        {(gender === 'female' ? WOMEN_DAMANS : MEN_DAMANS).map(
                          (item) => {
                            const isSelected = damanStyle === item.name;
                            return (
                              <div
                                key={item.name}
                                onClick={() => setDamanStyle(item.name)}
                                className={`group rounded-xl sm:rounded-2xl border overflow-hidden cursor-pointer transition-all duration-200 ${
                                  isSelected
                                    ? 'border-[#7E153A] ring-2 ring-[#7E153A]/15 shadow-sm'
                                    : 'border-gray-200 hover:border-gray-300 bg-white'
                                }`}
                              >
                                <div className="relative aspect-[5/4] bg-[#f5e9e0] overflow-hidden">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover object-bottom transition-transform duration-300 group-hover:scale-105"
                                  />
                                  {isSelected && (
                                    <div className="absolute top-1.5 right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#7E153A] text-white flex items-center justify-center shadow-md">
                                      <Check size={10} strokeWidth={3.5} />
                                    </div>
                                  )}
                                </div>
                                <div className="py-2 px-2.5 text-center sm:text-left bg-white">
                                  <p
                                    className={`text-[11px] sm:text-xs font-bold leading-tight ${
                                      isSelected
                                        ? 'text-[#7E153A]'
                                        : 'text-gray-900'
                                    }`}
                                  >
                                    {item.name}
                                  </p>
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>

                    {/* Men's Shalwar Kameez Pocket Preferences */}
                    {renderMensPocketPreferences()}
                  </div>
                )}

                {/* Optional Reference Photos Upload */}
                <div className="space-y-2 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-bold text-gray-800 block">
                        Reference Photos (Optional)
                      </label>
                      <p className="text-[11px] text-gray-500">
                        Attach inspiration or product photos for your master
                        tailor to follow alongside your selections above.
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-gray-400 shrink-0">
                      {existingReferenceUrls.length + stagedDesignPhotos.length}
                      /{MAX_DESIGN_PHOTOS}
                    </span>
                  </div>

                  <input
                    ref={designFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleDesignPhotosSelect}
                    className="hidden"
                  />

                  {existingReferenceUrls.length + stagedDesignPhotos.length ===
                  0 ? (
                    <button
                      type="button"
                      onClick={() => designFileInputRef.current?.click()}
                      className="w-full py-4 px-4 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#7E153A]/50 hover:bg-red-50/20 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 text-center"
                    >
                      <div className="w-8 h-8 rounded-xl bg-red-50 text-[#7E153A] flex items-center justify-center">
                        <Upload size={16} />
                      </div>
                      <span className="text-xs font-bold text-gray-800">
                        Upload Reference Photos
                      </span>
                      <span className="text-[11px] text-gray-400">
                        Optional · Max 4 photos · 2 MB each
                      </span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-0.5">
                      {existingReferenceUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden border border-gray-200 bg-gray-50 shadow-2xs group"
                        >
                          <img
                            src={url}
                            alt={`Saved reference photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1.5 left-1.5 bg-emerald-700/80 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                            Saved
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveExistingReferenceUrl(url)
                            }
                            aria-label={`Remove saved reference photo ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 hover:bg-red-600 text-white flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}

                      {stagedDesignPhotos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="relative aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden border border-gray-200 bg-gray-50 shadow-2xs group"
                        >
                          <img
                            src={photo.previewUrl}
                            alt={`Reference photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1.5 left-1.5 bg-black/65 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                            {formatPhotoSize(photo.file.size)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDesignPhoto(photo.id)}
                            aria-label={`Remove reference photo ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 hover:bg-red-600 text-white flex items-center justify-center shadow-sm cursor-pointer transition-colors"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}

                      {existingReferenceUrls.length +
                        stagedDesignPhotos.length <
                        MAX_DESIGN_PHOTOS && (
                        <button
                          type="button"
                          onClick={() => designFileInputRef.current?.click()}
                          className="aspect-[4/3] sm:aspect-square rounded-xl border-2 border-dashed border-gray-200 hover:border-[#7E153A]/50 hover:bg-red-50/20 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 text-gray-500 hover:text-[#7E153A]"
                        >
                          <Plus size={18} />
                          <span className="text-[11px] font-bold">
                            Add Photo
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Master Tailor Notes */}
                <div className="space-y-1.5 pt-2 border-t border-gray-100">
                  <label className="text-xs font-bold text-gray-700 block">
                    Special Stitching Instructions for Master Tailor (Optional)
                  </label>
                  <p
                    className={`text-[11px] ${
                      stitchingTier === 'basic'
                        ? 'text-amber-700 font-medium'
                        : 'text-gray-500'
                    }`}
                  >
                    {stitchingTier === 'basic'
                      ? gender === 'male'
                        ? 'Basic tier covers standard plain stitching with clean finishing.'
                        : 'Basic tier covers plain stitching only (no lace or extras included).'
                      : gender === 'male'
                        ? 'Add any collar, cuff, pocket, or fitting notes below.'
                        : 'Want anything additional like lace? Write it below — extra charges will be included.'}
                  </p>
                  <textarea
                    rows={2}
                    placeholder={
                      gender === 'male'
                        ? 'e.g. Keep extra seam margin inside side seams and neat cuff pressing.'
                        : 'e.g. Please keep 2 inches extra fabric inside side seams. Attach lace on sleeve borders.'
                    }
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    className="w-full text-xs p-3 rounded-2xl border border-gray-200 focus:border-[#7E153A] text-gray-900"
                  />
                </div>

                {/* Navigation Controls */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    className="h-10 sm:h-11 px-4 sm:px-6 text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                  >
                    <ArrowLeft size={14} className="mr-1.5" />
                    <span className="sm:hidden">Back</span>
                    <span className="hidden sm:inline">Back to Tier</span>
                  </Button>

                  <Button
                    onClick={() => handleGoToStep(4)}
                    className="h-10 sm:h-11 px-4 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0"
                  >
                    <span className="sm:hidden">Continue</span>
                    <span className="hidden sm:inline">
                      Continue to Fit &amp; Sizing
                    </span>{' '}
                    <ArrowRight size={14} className="ml-1.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Sidebar - Order Summary & Your Selections (Matching Reference Screenshot 2, 3, 4) */}
            <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs space-y-5">
              {/* 1. Order Summary Card */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-gray-900 uppercase tracking-wider">
                    Order Summary
                  </span>
                </div>

                {/* Main Garment Image & Meta */}
                <div className="flex items-start gap-3 p-3 rounded-2xl bg-gray-50/70 border border-gray-100">
                  <div className="w-16 h-20 rounded-xl bg-white border border-gray-200 flex items-center justify-center p-1 overflow-hidden shrink-0 shadow-2xs">
                    <img
                      src={
                        parsedProduct?.images?.[selectedImageIndex] ||
                        parsedProduct?.images?.[0] ||
                        (garmentType === 'frock_maxi'
                          ? '/images/tailor/preview_w_frock.png'
                          : gender === 'female'
                            ? '/images/tailor/preview_w_shalwarkameez.png'
                            : '/images/tailor/preview_m_shalwarkameez.png')
                      }
                      alt="Garment Preview"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h4 className="text-xs font-extrabold text-gray-900 leading-tight">
                      {manualTitle ||
                        (gender === 'male'
                          ? MENS_GARMENTS
                          : FEMALE_GARMENTS
                        ).find((g) => g.key === garmentType)?.label ||
                        'Custom Tailoring'}
                    </h4>
                    <p className="text-[10px] text-gray-400">
                      {manualBrand || 'Unstitched Fabric'}
                    </p>
                    <div className="pt-1 space-y-0.5 text-[10px] text-gray-500">
                      {manualFabric &&
                        manualFabric.toLowerCase() !== 'other' && (
                          <p>
                            <span className="text-gray-400">Fabric: </span>
                            <span className="font-semibold text-gray-700 capitalize">
                              {manualFabric}
                            </span>
                          </p>
                        )}
                      {Array.isArray(parsedProduct?.colorTags) &&
                        parsedProduct.colorTags.length > 0 && (
                          <p>
                            <span className="text-gray-400">Color: </span>
                            <span className="font-semibold text-gray-700">
                              {parsedProduct.colorTags.join(', ')}
                            </span>
                          </p>
                        )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Your Selections */}
              <div className="space-y-3 pt-3 border-t border-gray-100">
                <span className="text-[11px] font-extrabold text-gray-900 uppercase tracking-wider block">
                  Your Selections
                </span>

                <div className="space-y-2.5">
                  {/* Garment Type */}
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center p-1 overflow-hidden shrink-0">
                      <img
                        src={
                          (gender === 'male'
                            ? MENS_GARMENTS
                            : FEMALE_GARMENTS
                          ).find((g) => g.key === garmentType)?.image ||
                          '/images/tailor/garment_w_shalwarkameez.png'
                        }
                        alt="Garment Type"
                        className="h-full w-auto object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-400 block leading-tight">
                        Garment Type
                      </span>
                      <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                        {garmentType === 'pant_coat'
                          ? pantCoatPieces === '3_piece'
                            ? 'Pent Coat (3-Piece)'
                            : 'Pent Coat (2-Piece)'
                          : garmentType === 'waistcoat'
                            ? waistcoatStyle === 'sherwani'
                              ? 'Sherwani'
                              : 'Waistcoat'
                            : (gender === 'male'
                                ? MENS_GARMENTS
                                : FEMALE_GARMENTS
                              ).find((g) => g.key === garmentType)?.label ||
                              'Custom Suit'}
                      </span>
                    </div>
                  </div>

                  {garmentType === 'frock_maxi' ? (
                    <>
                      {/* Neck Design */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#c8b4a5] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                FROCK_NECKLINES.find(
                                  (n) => n.name === neckStyle
                                )?.image || FROCK_NECKLINES[0].image
                              }
                              alt="Neck Design"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Neck Design
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {neckStyle}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            frockAddons.neckExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {frockAddons.neckExtra === 0
                            ? 'Included'
                            : `+ Rs. ${frockAddons.neckExtra.toLocaleString()}`}
                        </span>
                      </div>

                      {/* Sleeve Style */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#c8b4a5] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            {frockSleeveType === 'sleeveless' ? (
                              <Scissors size={18} className="text-[#7E153A]" />
                            ) : (
                              <img
                                src={
                                  FROCK_SLEEVES.find(
                                    (s) => s.name === sleeveStyle
                                  )?.image || FROCK_SLEEVES[0].image
                                }
                                alt="Sleeve Style"
                                className="w-full h-full object-cover object-center"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Sleeve Style
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {frockSleeveType === 'sleeveless'
                                ? 'Sleeveless'
                                : sleeveStyle}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            frockAddons.sleeveExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {frockSleeveType === 'sleeveless'
                            ? 'No extra'
                            : frockAddons.sleeveExtra === 0
                              ? 'Included'
                              : `+ Rs. ${frockAddons.sleeveExtra.toLocaleString()}`}
                        </span>
                      </div>

                      {/* Frock Style */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#c8b4a5] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                FROCK_STYLES.find((f) => f.name === frockStyle)
                                  ?.image || FROCK_STYLES[0].image
                              }
                              alt="Frock Style"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Frock Style
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {frockStyle}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            frockAddons.frockStyleExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {frockAddons.frockStyleExtra === 0
                            ? 'Included'
                            : `+ Rs. ${frockAddons.frockStyleExtra.toLocaleString()}`}
                        </span>
                      </div>

                      {/* Daman Style */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#c8b4a5] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                FROCK_DAMANS.find((d) => d.name === damanStyle)
                                  ?.image || FROCK_DAMANS[0].image
                              }
                              alt="Daman Style"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Daman Style
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {damanStyle}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            frockAddons.damanExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {frockAddons.damanExtra === 0
                            ? 'Included'
                            : `+ Rs. ${frockAddons.damanExtra.toLocaleString()}`}
                        </span>
                      </div>
                    </>
                  ) : garmentType === 'waistcoat' ? (
                    <>
                      {waistcoatStyle === 'sherwani' ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-12 h-8 rounded-lg bg-[#efe9e2] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                              <img
                                src={
                                  SHERWANI_STYLES.find(
                                    (s) => s.name === sherwaniStyle
                                  )?.image || SHERWANI_STYLES[0].image
                                }
                                alt="Sherwani Style"
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-gray-400 block leading-tight">
                                Sherwani Style
                              </span>
                              <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                {sherwaniStyle}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              waistcoatSherwaniAddons.sherwaniStyleExtra === 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-[#7E153A]'
                            }`}
                          >
                            {waistcoatSherwaniAddons.sherwaniStyleExtra === 0
                              ? 'Included'
                              : `+ Rs. ${waistcoatSherwaniAddons.sherwaniStyleExtra.toLocaleString()}`}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-12 h-8 rounded-lg bg-[#e6dfd7] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                              <img
                                src={
                                  WAISTCOAT_COLLARS.find(
                                    (c) => c.name === collarStyle
                                  )?.image || WAISTCOAT_COLLARS[0].image
                                }
                                alt="Collar Style"
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-gray-400 block leading-tight">
                                Collar Style
                              </span>
                              <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                {collarStyle}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              waistcoatSherwaniAddons.collarExtra === 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-[#7E153A]'
                            }`}
                          >
                            {waistcoatSherwaniAddons.collarExtra === 0
                              ? 'Included'
                              : `+ Rs. ${waistcoatSherwaniAddons.collarExtra.toLocaleString()}`}
                          </span>
                        </div>
                      )}

                      {/* Sleeve Style */}
                      <div className="flex items-center gap-2.5">
                        <div className="w-12 h-8 rounded-lg bg-[#c4b4a6] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                          {waistcoatSleeveType === 'sleeveless' ? (
                            <div className="w-full h-full bg-red-50/60 flex items-center justify-center">
                              <Scissors size={14} className="text-[#7E153A]" />
                            </div>
                          ) : (
                            <img
                              src={
                                WAISTCOAT_SLEEVES.find(
                                  (s) => s.name === cuffStyle
                                )?.image || WAISTCOAT_SLEEVES[0].image
                              }
                              alt="Sleeve Design"
                              className="w-full h-full object-cover object-center"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-gray-400 block leading-tight">
                            Sleeve Option
                          </span>
                          <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                            {waistcoatSleeveType === 'sleeveless'
                              ? 'Sleeveless'
                              : cuffStyle}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : garmentType === 'pant_coat' ? (
                    <>
                      {/* Coat Style */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#7a716c] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                PANT_COAT_STYLES.find(
                                  (s) => s.name === pantCoatStyle
                                )?.image || PANT_COAT_STYLES[0].image
                              }
                              alt="Coat Style"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Coat / Blazer Style
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {pantCoatStyle}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            pantCoatAddons.coatStyleExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {pantCoatAddons.coatStyleExtra === 0
                            ? 'Included'
                            : `+ Rs. ${pantCoatAddons.coatStyleExtra.toLocaleString()}`}
                        </span>
                      </div>

                      {/* Lapel */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#7a716c] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                PANT_COAT_LAPELS.find(
                                  (l) => l.name === pantCoatLapel
                                )?.image || PANT_COAT_LAPELS[0].image
                              }
                              alt="Lapel"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Collar / Lapel
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {pantCoatLapel}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            pantCoatAddons.coatLapelExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {pantCoatAddons.coatLapelExtra === 0
                            ? 'Included'
                            : `+ Rs. ${pantCoatAddons.coatLapelExtra.toLocaleString()}`}
                        </span>
                      </div>

                      {/* Coat Pocket */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#7a716c] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                PANT_COAT_POCKETS.find(
                                  (p) => p.name === pantCoatPocket
                                )?.image || PANT_COAT_POCKETS[0].image
                              }
                              alt="Coat Pocket"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Coat Pocket
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {pantCoatPocket}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            pantCoatAddons.coatPocketExtra === 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-[#7E153A]'
                          }`}
                        >
                          {pantCoatAddons.coatPocketExtra === 0
                            ? 'Included'
                            : `+ Rs. ${pantCoatAddons.coatPocketExtra.toLocaleString()}`}
                        </span>
                      </div>

                      {/* Cuff */}
                      <div className="flex items-center gap-2.5">
                        <div className="w-12 h-8 rounded-lg bg-[#7a716c] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                          <img
                            src={
                              PANT_COAT_CUFFS.find(
                                (c) => c.name === pantCoatCuff
                              )?.image || PANT_COAT_CUFFS[0].image
                            }
                            alt="Cuff"
                            className="w-full h-full object-cover object-center"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-gray-400 block leading-tight">
                            Sleeve / Cuff
                          </span>
                          <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                            {pantCoatCuff}
                          </span>
                        </div>
                      </div>

                      {/* Vent */}
                      <div className="flex items-center gap-2.5">
                        <div className="w-12 h-8 rounded-lg bg-[#7a716c] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                          <img
                            src={
                              PANT_COAT_VENTS.find(
                                (v) => v.name === pantCoatVent
                              )?.image || PANT_COAT_VENTS[0].image
                            }
                            alt="Vent"
                            className="w-full h-full object-cover object-center"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-gray-400 block leading-tight">
                            Back Vent
                          </span>
                          <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                            {pantCoatVent}
                          </span>
                        </div>
                      </div>

                      {/* Trouser Design */}
                      {hasTrouser && (
                        <div className="flex items-center gap-2.5">
                          <div className="w-12 h-8 rounded-lg bg-[#7a716c] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                PANT_COAT_TROUSER_DESIGNS.find(
                                  (t) => t.name === pantCoatTrouserFit
                                )?.image || PANT_COAT_TROUSER_DESIGNS[0].image
                              }
                              alt="Trouser Design"
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Trouser Fit
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {pantCoatTrouserFit}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Collar Design */}
                      {/* Collar Design */}
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden shrink-0 ${
                            gender === 'male'
                              ? 'w-12 h-8 bg-[#c4b4a6]'
                              : 'w-12 h-8 bg-[#ded7d3]'
                          }`}
                        >
                          {(() => {
                            const activeList =
                              gender === 'female' ? WOMEN_COLLARS : MEN_COLLARS;
                            const activeCollar =
                              activeList.find((c) => c.name === collarStyle) ||
                              activeList[0];
                            return (
                              <img
                                src={activeCollar.image}
                                alt={activeCollar.name}
                                className="w-full h-full object-cover object-center"
                              />
                            );
                          })()}
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-gray-400 block leading-tight">
                            {gender === 'female'
                              ? 'Neck Design'
                              : 'Collar Design'}
                          </span>
                          <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                            {(() => {
                              const activeList =
                                gender === 'female'
                                  ? WOMEN_COLLARS
                                  : MEN_COLLARS;
                              return (
                                activeList.find(
                                  (c) => c.name === collarStyle
                                ) || activeList[0]
                              ).name;
                            })()}
                          </span>
                        </div>
                      </div>

                      {/* Cuff / Sleeve Design */}
                      {gender === 'female' ? (
                        <>
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden shrink-0 ${
                                womenSleeveType === 'sleeveless'
                                  ? 'w-10 h-10 bg-gray-50 p-1'
                                  : 'w-12 h-8 bg-[#d2bfad]'
                              }`}
                            >
                              {womenSleeveType === 'sleeveless' ? (
                                <Scissors
                                  size={18}
                                  className="text-[#7E153A]"
                                />
                              ) : (
                                <img
                                  src={
                                    (
                                      WOMEN_SLEEVES.find(
                                        (s) => s.name === womenSleeveLength
                                      ) || WOMEN_SLEEVES[2]
                                    ).image
                                  }
                                  alt={womenSleeveLength}
                                  className="w-full h-full object-cover object-center"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-gray-400 block leading-tight">
                                Sleeve Length
                              </span>
                              <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                {womenSleeveType === 'sleeveless'
                                  ? 'Sleeveless'
                                  : womenSleeveLength}
                              </span>
                            </div>
                          </div>

                          {garmentType === 'kameez_only' && (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-12 h-8 rounded-lg bg-[#f2e5dd] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                                  {shirtFrontOpening ? (
                                    <img
                                      src={
                                        WOMEN_SHIRT_FRONT_OPENINGS.find(
                                          (o) => o.name === shirtFrontOpening
                                        )?.image ||
                                        WOMEN_SHIRT_FRONT_OPENINGS[0].image
                                      }
                                      alt={shirtFrontOpening}
                                      className="w-full h-full object-cover object-center"
                                    />
                                  ) : (
                                    <Scissors
                                      size={14}
                                      className="text-gray-400"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[10px] text-gray-400 block leading-tight">
                                    Front Opening
                                  </span>
                                  <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                    {shirtFrontOpening || 'Standard Front'}
                                  </span>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                  womenOnlyShirtAddons.frontOpeningExtra === 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-red-50 text-[#7E153A]'
                                }`}
                              >
                                {womenOnlyShirtAddons.frontOpeningExtra === 0
                                  ? 'Included'
                                  : `+ Rs. ${womenOnlyShirtAddons.frontOpeningExtra.toLocaleString()}`}
                              </span>
                            </div>
                          )}

                          {hasSleeves &&
                            (garmentType === 'kameez_only' ? (
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-12 h-8 rounded-lg bg-[#f2e5dd] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                                    <img
                                      src={
                                        (
                                          WOMEN_SHIRT_SLEEVE_TYPES.find(
                                            (s) => s.name === shirtSleeveType
                                          ) || WOMEN_SHIRT_SLEEVE_TYPES[0]
                                        ).image
                                      }
                                      alt={shirtSleeveType}
                                      className="w-full h-full object-cover object-center"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-[10px] text-gray-400 block leading-tight">
                                      Sleeve Type
                                    </span>
                                    <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                      {shirtSleeveType}
                                    </span>
                                  </div>
                                </div>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    womenOnlyShirtAddons.sleeveTypeExtra === 0
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-[#7E153A]'
                                  }`}
                                >
                                  {womenOnlyShirtAddons.sleeveTypeExtra === 0
                                    ? 'Included'
                                    : `+ Rs. ${womenOnlyShirtAddons.sleeveTypeExtra.toLocaleString()}`}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-12 h-8 rounded-lg bg-[#d2bfad] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                                    <img
                                      src={
                                        (
                                          WOMEN_CUFFS.find(
                                            (c) => c.name === cuffStyle
                                          ) || WOMEN_CUFFS[0]
                                        ).image
                                      }
                                      alt={cuffStyle}
                                      className="w-full h-full object-cover object-center"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-[10px] text-gray-400 block leading-tight">
                                      Sleeve Design
                                    </span>
                                    <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                      {cuffStyle}
                                    </span>
                                  </div>
                                </div>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    womenSuitAddons.sleeveDesignExtra === 0
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-[#7E153A]'
                                  }`}
                                >
                                  {womenSuitAddons.sleeveDesignExtra === 0
                                    ? 'Included'
                                    : `+ Rs. ${womenSuitAddons.sleeveDesignExtra.toLocaleString()}`}
                                </span>
                              </div>
                            ))}
                        </>
                      ) : (
                        hasSleeves && (
                          <div className="flex items-center gap-2.5">
                            <div className="w-12 h-8 rounded-lg bg-[#c4b4a6] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                              {(() => {
                                const activeCuff =
                                  MEN_CUFFS.find((c) => c.name === cuffStyle) ||
                                  MEN_CUFFS[0];
                                return (
                                  <img
                                    src={activeCuff.image}
                                    alt={activeCuff.name}
                                    className="w-full h-full object-cover object-center"
                                  />
                                );
                              })()}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-gray-400 block leading-tight">
                                Cuff Design
                              </span>
                              <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                {(() => {
                                  return (
                                    MEN_CUFFS.find(
                                      (c) => c.name === cuffStyle
                                    ) || MEN_CUFFS[0]
                                  ).name;
                                })()}
                              </span>
                            </div>
                          </div>
                        )
                      )}

                      {/* Trouser Design */}
                      {hasTrouser && (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden shrink-0 ${
                                gender === 'male'
                                  ? 'w-12 h-8 bg-[#c4b4a6]'
                                  : 'w-12 h-8 bg-[#ded7d3]'
                              }`}
                            >
                              <img
                                src={
                                  (bottomType === 'shalwar'
                                    ? gender === 'female'
                                      ? WOMEN_SHALWARS
                                      : MEN_SHALWARS
                                    : gender === 'female'
                                      ? WOMEN_TROUSERS
                                      : MEN_TROUSERS
                                  ).find((t) => t.name === trouserStyle)
                                    ?.image ||
                                  (bottomType === 'shalwar'
                                    ? gender === 'female'
                                      ? WOMEN_SHALWARS[0].image
                                      : MEN_SHALWARS[0].image
                                    : gender === 'female'
                                      ? WOMEN_TROUSERS[0].image
                                      : MEN_TROUSERS[0].image)
                                }
                                alt={
                                  bottomType === 'shalwar'
                                    ? 'Shalwar'
                                    : 'Trouser'
                                }
                                className="w-full h-full object-cover object-center"
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-gray-400 block leading-tight">
                                {bottomType === 'shalwar'
                                  ? 'Shalwar Design'
                                  : 'Trouser Design'}
                              </span>
                              <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                                {trouserStyle}
                              </span>
                            </div>
                          </div>
                          {gender === 'female' && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                womenSuitAddons.bottomExtra === 0
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-[#7E153A]'
                              }`}
                            >
                              {womenSuitAddons.bottomExtra === 0
                                ? 'Included'
                                : `+ Rs. ${womenSuitAddons.bottomExtra.toLocaleString()}`}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Daman Design */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-12 h-8 rounded-lg bg-[#f2e5dd] border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                            <img
                              src={
                                (
                                  (gender === 'female'
                                    ? WOMEN_DAMANS
                                    : MEN_DAMANS
                                  ).find((d) => d.name === damanStyle) ||
                                  (gender === 'female'
                                    ? WOMEN_DAMANS[0]
                                    : MEN_DAMANS[0])
                                ).image
                              }
                              alt={damanStyle}
                              className="w-full h-full object-cover object-bottom"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] text-gray-400 block leading-tight">
                              Daman Design
                            </span>
                            <span className="text-xs font-bold text-gray-800 leading-tight block truncate">
                              {damanStyle}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-emerald-50 text-emerald-700">
                          Included
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 3. Delivery Badge & Stitching Price */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                  <Truck size={14} className="text-[#7E153A] shrink-0" />
                  <span className="text-[11px] font-semibold text-gray-700">
                    Estimated Delivery:{' '}
                    <span className="font-extrabold text-gray-900">
                      {currentTierObj.days}
                    </span>
                  </span>
                </div>

                {designAddonTotal > 0 && (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/60">
                    <span className="text-xs font-bold text-gray-700">
                      {designAddonLabel}
                    </span>
                    <span className="text-xs font-extrabold text-[#7E153A] font-mono">
                      + PKR {designAddonTotal.toLocaleString()}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 rounded-xl bg-red-50/50 border border-red-100">
                  <span className="text-xs font-bold text-gray-700">
                    {designAddonTotal > 0
                      ? 'Total Stitching Price'
                      : `Stitching Fee (${currentTierObj.name})`}
                  </span>
                  <span className="text-sm font-extrabold text-[#7E153A] font-mono">
                    PKR {(stitchingFee + designAddonTotal).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 4: Measurements Profile ── */}
        {currentStep === 4 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs space-y-6 sm:space-y-8">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-gray-900">
                4. Measurement Profile & Fit Dimensions
              </h2>
              <p className="text-xs text-gray-500">
                Choose your best fit — select a saved profile, standard size, or
                enter your own measurements.
              </p>
            </div>

            {/* 2 Measurement Modes */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  const def =
                    relevantProfiles.find((p) => p.isDefault) ||
                    relevantProfiles[0];
                  setSelectedProfileId(def ? def.id : 'none');
                }}
                className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  selectedProfileId !== 'custom'
                    ? 'border-[#7E153A] bg-red-50/40 ring-2 ring-[#7E153A]/10'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                    <Ruler size={18} className="text-[#7E153A] sm:w-5 sm:h-5" />
                    <span className="hidden sm:inline text-[10px] uppercase font-bold text-gray-400">
                      Saved Size
                    </span>
                  </div>
                  <h4 className="text-xs font-extrabold text-gray-900 leading-tight">
                    <span className="sm:hidden">Saved Profile</span>
                    <span className="hidden sm:inline">Saved Fit Profile</span>
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-1 leading-snug">
                    {relevantProfiles.length > 0 ? (
                      <>
                        <span className="sm:hidden">
                          {relevantProfiles.length} available
                        </span>
                        <span className="hidden sm:inline">
                          {relevantProfiles.length} saved profile
                          {relevantProfiles.length > 1 ? 's' : ''} available
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="sm:hidden">Pre-saved fit</span>
                        <span className="hidden sm:inline">
                          Use your pre-saved digital measurements.
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedProfileId('custom')}
                className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  selectedProfileId === 'custom'
                    ? 'border-[#7E153A] bg-red-50/40 ring-2 ring-[#7E153A]/10'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                    <Sliders
                      size={18}
                      className="text-[#7E153A] sm:w-5 sm:h-5"
                    />
                    <span className="hidden sm:inline text-[10px] uppercase font-bold text-gray-400">
                      Studio
                    </span>
                  </div>
                  <h4 className="text-xs font-extrabold text-gray-900 leading-tight">
                    Custom Studio
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-1 leading-snug">
                    <span className="sm:hidden">Manual dimensions</span>
                    <span className="hidden sm:inline">
                      Enter manual dimensions in cm or inches.
                    </span>
                  </p>
                </div>
              </button>
            </div>

            {/* Saved Profiles Selector */}
            {selectedProfileId !== 'custom' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs font-bold text-gray-700 block">
                    Choose Saved Measurement Profile for {garmentDisplayName}{' '}
                    <span className="text-[#7E153A]">*</span>
                  </label>
                  <Link
                    href="/measurements"
                    target="_blank"
                    className="text-[11px] font-bold text-[#7E153A] hover:underline flex items-center gap-1 shrink-0"
                  >
                    Manage Profiles in Studio
                  </Link>
                </div>

                {relevantProfiles.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {relevantProfiles.map((p) => {
                      const isSelected = selectedProfileId === p.id;
                      const cat = getProfileGarmentType(p);
                      const pNotes = p.notes || '';
                      const pLabel = (p.label || '').toLowerCase();

                      const getCatBadge = () => {
                        if (
                          pNotes.includes('[Garment:frock_maxi]') ||
                          pLabel.includes('frock') ||
                          pLabel.includes('maxi')
                        ) {
                          return {
                            text: 'Frock / Maxi',
                            cls: 'bg-rose-50 text-rose-800 border-rose-100',
                          };
                        }
                        if (
                          pNotes.includes('[Garment:kameez_only]') ||
                          pLabel.includes('shirt') ||
                          pLabel.includes('kurti')
                        ) {
                          return {
                            text: 'Only Shirt',
                            cls: 'bg-amber-50 text-amber-800 border-amber-100',
                          };
                        }
                        if (
                          pNotes.includes('[Garment:pant_coat]') ||
                          pLabel.includes('pant coat')
                        ) {
                          return {
                            text: 'Pent Coat',
                            cls: 'bg-indigo-50 text-indigo-800 border-indigo-100',
                          };
                        }
                        if (
                          pNotes.includes('[Garment:waistcoat]') ||
                          pLabel.includes('waistcoat') ||
                          pLabel.includes('sadri')
                        ) {
                          return {
                            text: 'Waist Coat',
                            cls: 'bg-amber-50 text-amber-800 border-amber-100',
                          };
                        }
                        switch (cat) {
                          case 'men_suit':
                            return {
                              text: "Men's Fit",
                              cls: 'bg-slate-50 text-slate-700 border-slate-200',
                            };
                          case 'women_suit':
                            return {
                              text: "Women's Fit",
                              cls: 'bg-pink-50 text-pink-800 border-pink-100',
                            };
                          case 'pant_trouser':
                            return {
                              text: 'Pant / Trouser',
                              cls: 'bg-blue-50 text-blue-800 border-blue-100',
                            };
                          case 'coat':
                            return {
                              text: 'Coat / Blazer',
                              cls: 'bg-amber-50 text-amber-800 border-amber-100',
                            };
                          case 'shalwar':
                            return {
                              text: 'Shalwar Only',
                              cls: 'bg-emerald-50 text-emerald-800 border-emerald-100',
                            };
                          default:
                            return {
                              text: 'Custom Fit',
                              cls: 'bg-purple-50 text-purple-800 border-purple-100',
                            };
                        }
                      };

                      const badge = getCatBadge();

                      return (
                        <div
                          key={p.id}
                          onClick={() => setSelectedProfileId(p.id)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-2.5 ${
                            isSelected
                              ? 'border-[#7E153A] bg-red-50/40 ring-2 ring-[#7E153A]/10'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <h4 className="font-extrabold text-sm text-gray-900 truncate">
                              {p.label}
                            </h4>
                            <div className="flex items-center gap-1 shrink-0">
                              <span
                                className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border uppercase tracking-wider ${badge.cls}`}
                              >
                                {badge.text}
                              </span>
                              {p.isDefault && (
                                <span className="bg-red-50 text-[#7E153A] text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border border-red-100 uppercase">
                                  Default
                                </span>
                              )}
                            </div>
                          </div>

                          {cat === 'pant_trouser' ? (
                            <p className="text-[11px] text-gray-500 truncate">
                              Length: {p.trouserLength}&quot; · Waist:{' '}
                              {p.trouserWaist}&quot; · Paicha: {p.ankle}&quot;
                            </p>
                          ) : cat === 'coat' ? (
                            <p className="text-[11px] text-gray-500 truncate">
                              Coat: {p.kameezLength}&quot; · Chest: {p.chest}
                              &quot; · Teera: {p.shoulderWidth}&quot;
                            </p>
                          ) : cat === 'shalwar' ? (
                            <p className="text-[11px] text-gray-500 truncate">
                              Shalwar: {p.trouserLength}&quot; · Ghera: {p.seat}
                              &quot; · Paicha: {p.ankle}&quot;
                            </p>
                          ) : cat === 'men_suit' ? (
                            <p className="text-[11px] text-gray-500 truncate">
                              Kurta: {p.kameezLength || '42'}&quot; · Chest:{' '}
                              {p.chest || '40'}&quot; · Shalwar:{' '}
                              {p.trouserLength || '40'}&quot;
                            </p>
                          ) : (
                            <p className="text-[11px] text-gray-500 truncate">
                              {pLabel.includes('frock') ||
                              pLabel.includes('maxi') ||
                              pNotes.includes('[Garment:frock_maxi]')
                                ? 'Frock'
                                : 'Kameez'}
                              : {p.kameezLength || '42'}&quot; · Bust:{' '}
                              {p.chest || '38'}&quot; ·{' '}
                              {pNotes.includes('[Garment:kameez_only]')
                                ? `Sleeve: ${p.sleeveLength || '21'}"`
                                : `Trouser: ${p.trouserLength || '39'}"`}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-[#7E153A] flex items-center justify-center mx-auto">
                      <Ruler size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-gray-900">
                        No Saved Profiles Found for {garmentDisplayName}
                      </h4>
                      <p className="text-[11px] text-gray-500 max-w-md mx-auto">
                        You haven&apos;t saved a measurement profile for{' '}
                        {garmentDisplayName} yet. You can enter dimensions
                        directly in Custom Studio below or create one in
                        Measurement Studio.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedProfileId('custom')}
                        className="px-4 py-2 bg-[#7E153A] text-white text-xs font-bold rounded-xl shadow-xs hover:bg-[#630f2d] cursor-pointer"
                      >
                        Use Custom Studio
                      </button>
                      <Link
                        href="/measurements"
                        target="_blank"
                        className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-bold rounded-xl hover:bg-gray-100 cursor-pointer"
                      >
                        Open Measurement Studio
                      </Link>
                    </div>
                  </div>
                )}

                {/* Selected Profile Detailed Specs Banner */}
                {selectedProfileId &&
                  selectedProfileId !== 'custom' &&
                  relevantProfiles.some((p) => p.id === selectedProfileId) && (
                    <div className="bg-red-50/40 border border-red-100 rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#7E153A] min-w-0">
                          <Ruler size={16} className="shrink-0" />
                          <span>
                            Attached Fit Profile:{' '}
                            <span className="underline font-extrabold">
                              {relevantProfiles.find(
                                (p) => p.id === selectedProfileId
                              )?.label || 'Selected Profile'}
                            </span>
                          </span>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-white px-2.5 py-1 rounded-full text-[#7E153A] border border-red-100 shrink-0">
                          Auto-Attached to Order
                        </span>
                      </div>

                      {(() => {
                        const prof = relevantProfiles.find(
                          (p) => p.id === selectedProfileId
                        );
                        if (!prof) return null;
                        const cat = getProfileGarmentType(prof);

                        if (cat === 'pant_trouser') {
                          return (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Pant Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.trouserLength}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Waistband
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.trouserWaist}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Inseam / Asan
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.thigh || prof.seat || '34'}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Paicha Opening
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.ankle}&quot;
                                </span>
                              </div>
                            </div>
                          );
                        }

                        if (cat === 'coat') {
                          return (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Coat Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.kameezLength}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Chest Width
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.chest}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Shoulder (Teera)
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.shoulderWidth}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Sleeve Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.sleeveLength}&quot;
                                </span>
                              </div>
                            </div>
                          );
                        }

                        if (cat === 'shalwar') {
                          return (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Shalwar Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.trouserLength}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Shalwar Ghera
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.seat}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Inseam / Asan
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.thigh || prof.trouserWaist}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Paicha Opening
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.ankle}&quot;
                                </span>
                              </div>
                            </div>
                          );
                        }

                        if (cat === 'men_suit' || gender === 'male') {
                          return (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Kurta Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.kameezLength ||
                                    prof.shirt_length ||
                                    '42'}
                                  &quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Chest Width
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.chest || prof.bust || '40'}&quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Shoulder (Teera)
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.shoulderWidth ||
                                    prof.shoulder ||
                                    '18.5'}
                                  &quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Collar / Ban
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.neckCircumference || prof.neck || '15'}
                                  &quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Sleeve Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.sleeveLength ||
                                    prof.sleeve_length ||
                                    '24'}
                                  &quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Shalwar Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.trouserLength ||
                                    prof.trouser_length ||
                                    '40'}
                                  &quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Inseam / Asan
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.trouserWaist ||
                                    prof.waist_bottom ||
                                    '34'}
                                  &quot;
                                </span>
                              </div>
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Paicha (Opening)
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.ankle || prof.bottom_opening || '16'}
                                  &quot;
                                </span>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                            <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                {garmentType === 'frock_maxi'
                                  ? 'Frock Length'
                                  : 'Kameez Length'}
                              </span>
                              <span className="font-extrabold text-gray-900 font-mono">
                                {prof.kameezLength}&quot;
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                Chest / Bust
                              </span>
                              <span className="font-extrabold text-gray-900 font-mono">
                                {prof.chest}&quot;
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                Waist
                              </span>
                              <span className="font-extrabold text-gray-900 font-mono">
                                {prof.waist}&quot;
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                {garmentType === 'frock_maxi'
                                  ? 'Frock Flare'
                                  : 'Hips / Seat'}
                              </span>
                              <span className="font-extrabold text-gray-900 font-mono">
                                {prof.hips || prof.flare || '38'}&quot;
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                Shoulder Width
                              </span>
                              <span className="font-extrabold text-gray-900 font-mono">
                                {prof.shoulderWidth}&quot;
                              </span>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                Sleeve Length
                              </span>
                              <span className="font-extrabold text-gray-900 font-mono">
                                {prof.sleeveLength}&quot;
                              </span>
                            </div>
                            {garmentType !== 'kameez_only' && (
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Trouser Length
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.trouserLength}&quot;
                                </span>
                              </div>
                            )}
                            {garmentType !== 'kameez_only' && (
                              <div className="bg-white p-2.5 rounded-xl border border-red-100/60">
                                <span className="text-[10px] font-bold text-gray-400 uppercase block">
                                  Ankle Opening
                                </span>
                                <span className="font-extrabold text-gray-900 font-mono">
                                  {prof.ankle}&quot;
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
              </div>
            )}

            {/* Custom Studio Inputs Grid (when custom selected) */}
            {selectedProfileId === 'custom' && (
              <div
                ref={customStudioRef}
                className="border border-gray-100 rounded-2xl p-3.5 sm:p-6 bg-gray-50/50 space-y-4 sm:space-y-6 scroll-mt-24"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  <div className="flex bg-gray-200/70 p-1 rounded-xl w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('shirt');
                        setActiveField('bust');
                      }}
                      className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center inline-flex items-center justify-center gap-1.5 ${
                        activeTab === 'shirt'
                          ? 'bg-white text-[#7E153A] shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {hasTrouser && activeTab === 'trouser' && (
                        <Check
                          size={12}
                          className="text-emerald-600 shrink-0"
                          strokeWidth={3}
                        />
                      )}
                      <span>
                        {hasTrouser ? '1. ' : ''}
                        {gender === 'male'
                          ? garmentType === 'waistcoat'
                            ? waistcoatStyle === 'sherwani'
                              ? 'Sherwani Dimensions'
                              : 'Waist Coat Dimensions'
                            : garmentType === 'pant_coat'
                              ? 'Coat / Jacket Dimensions'
                              : 'Kurta / Kameez Dimensions'
                          : garmentType === 'frock_maxi'
                            ? 'Frock Dimensions'
                            : garmentType === 'kameez_only'
                              ? 'Shirt Dimensions'
                              : 'Kameez Dimensions'}
                      </span>
                    </button>
                    {hasTrouser && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('trouser');
                          setReviewedLowerTab(true);
                          setActiveField('trouser_length');
                        }}
                        className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center inline-flex items-center justify-center gap-1.5 ${
                          activeTab === 'trouser'
                            ? 'bg-white text-[#7E153A] shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        <span>2. {lowerTabLabel}</span>
                        {!reviewedLowerTab && activeTab === 'shirt' && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                    {/* Unit Selector (Inches vs Centimeters) */}
                    <div className="flex bg-gray-200/80 p-0.5 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() => toggleUnit('inches')}
                        className={`px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                          unit === 'inches'
                            ? 'bg-white text-[#7E153A] shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Inches (&quot;)
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleUnit('cm')}
                        className={`px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                          unit === 'cm'
                            ? 'bg-white text-[#7E153A] shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        cm
                      </button>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSizeChart(true)}
                      className="h-8 text-[11px] sm:text-xs font-semibold rounded-lg cursor-pointer shrink-0"
                    >
                      <Sliders size={13} className="mr-1" /> Standard Sizes
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                  <div className="md:col-span-2 flex flex-col justify-between h-full min-h-full">
                    <div className="grid grid-cols-2 gap-x-3 sm:gap-x-8 gap-y-3.5 sm:gap-y-6 w-full">
                      {activeTab === 'shirt' && (
                        <>
                          {getActiveCustomFields().upper.map((field) => {
                            const fallbackVal =
                              unit === 'cm'
                                ? (parseFloat(field.defaultVal) * 2.54).toFixed(
                                    1
                                  )
                                : field.defaultVal;
                            return (
                              <div
                                key={field.id}
                                className="space-y-1 sm:space-y-1.5"
                              >
                                <label className="text-xs font-bold text-gray-700 block leading-snug min-h-[32px] sm:h-auto flex items-end pb-1">
                                  <span>
                                    {field.name} (
                                    {unit === 'inches' ? 'in' : 'cm'}){' '}
                                    <span className="text-[#7E153A]">*</span>
                                  </span>
                                </label>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder={fallbackVal}
                                  value={measurements[field.id] ?? fallbackVal}
                                  onFocus={() => setActiveField(field.id)}
                                  onChange={(e) => {
                                    const cleaned = e.target.value
                                      .replace(/[^0-9.]/g, '')
                                      .replace(/(\..*)\./g, '$1');
                                    updateMeasurement(field.id, cleaned);
                                  }}
                                  className="h-10 sm:h-11 text-xs sm:text-sm bg-white font-mono font-bold px-3 sm:px-3.5 rounded-xl border border-gray-200 focus:border-[#7E153A] focus:ring-2 focus:ring-[#7E153A]/10 shadow-2xs transition-all w-full"
                                  required
                                />
                              </div>
                            );
                          })}
                        </>
                      )}

                      {hasTrouser && activeTab === 'trouser' && (
                        <div className="col-span-2 space-y-3 mb-2">
                          {/* Quick Trouser Code Selector Bar */}
                          <div className="bg-white p-3 rounded-2xl border border-gray-200/70 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-gray-700 flex items-center gap-1.5">
                                <Sliders size={13} className="text-[#7E153A]" />
                                {garmentType === 'pant_coat'
                                  ? "Standard Men's Formal Pant Sizes (Waist):"
                                  : gender === 'male'
                                    ? bottomType === 'shalwar'
                                      ? "Standard Men's Shalwar Size Codes:"
                                      : "Standard Men's Trouser Size Codes:"
                                    : bottomType === 'shalwar'
                                      ? "Standard Women's Shalwar Size Codes:"
                                      : "Standard Women's Trouser Size Codes:"}
                              </span>
                              <span className="text-[10px] text-gray-400">
                                Tap to load & inspect dimensions
                              </span>
                            </div>

                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                              {(gender === 'male'
                                ? MEN_TROUSER_CODES
                                : WOMEN_TROUSER_CODES
                              ).map((item) => {
                                const isSelected =
                                  selectedTrouserCode === item.code;
                                return (
                                  <button
                                    key={item.code}
                                    type="button"
                                    onClick={() =>
                                      handleSelectTrouserCode(item)
                                    }
                                    className={`py-1.5 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                                      isSelected
                                        ? 'border-[#7E153A] bg-red-50 text-[#7E153A] ring-2 ring-[#7E153A]/20 font-extrabold shadow-xs'
                                        : 'border-gray-200 bg-gray-50/60 hover:bg-white text-gray-700 font-bold'
                                    }`}
                                  >
                                    <span className="text-xs font-mono block">
                                      {item.code}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Live Trouser Code Breakdown Card */}
                            {selectedTrouserCode && (
                              <div className="mt-2 p-2.5 bg-red-50/60 border border-red-100 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="bg-[#7E153A] text-white font-mono font-bold text-[10px] px-2 py-0.5 rounded-md">
                                    Code: {selectedTrouserCode}
                                  </span>
                                  <span className="text-[11px] text-gray-600 font-medium">
                                    {garmentType === 'pant_coat'
                                      ? `Length: ${measurements.trouser_length || '40'}${unit === 'inches' ? '"' : 'cm'} · Waist: ${measurements.waist_bottom || '34'}${unit === 'inches' ? '"' : 'cm'} · Bottom: ${measurements.bottom_opening || '15.5'}${unit === 'inches' ? '"' : 'cm'}`
                                      : gender === 'male'
                                        ? `Length: ${measurements.trouser_length || '40'}${unit === 'inches' ? '"' : 'cm'} · Waist: ${measurements.waist_bottom || '34'}${unit === 'inches' ? '"' : 'cm'} · Paicha: ${measurements.bottom_opening || '16'}${unit === 'inches' ? '"' : 'cm'}`
                                        : `Length: ${measurements.trouser_length || '39'}${unit === 'inches' ? '"' : 'cm'} · Waist: ${measurements.waist_bottom || '30'}${unit === 'inches' ? '"' : 'cm'} · Paicha: ${measurements.bottom_opening || '14'}${unit === 'inches' ? '"' : 'cm'}`}
                                  </span>
                                </div>
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                  Dimensions Applied
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {hasTrouser && activeTab === 'trouser' && (
                        <>
                          {getActiveCustomFields().lower.map((field) => {
                            const fallbackVal =
                              unit === 'cm'
                                ? (parseFloat(field.defaultVal) * 2.54).toFixed(
                                    1
                                  )
                                : field.defaultVal;
                            return (
                              <div
                                key={field.id}
                                className="space-y-1 sm:space-y-1.5"
                              >
                                <label className="text-xs font-bold text-gray-700 block leading-snug min-h-[32px] sm:h-auto flex items-end pb-1">
                                  <span>
                                    {field.name} (
                                    {unit === 'inches' ? 'in' : 'cm'}){' '}
                                    <span className="text-[#7E153A]">*</span>
                                  </span>
                                </label>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder={fallbackVal}
                                  value={measurements[field.id] ?? fallbackVal}
                                  onFocus={() => setActiveField(field.id)}
                                  onChange={(e) => {
                                    const cleaned = e.target.value
                                      .replace(/[^0-9.]/g, '')
                                      .replace(/(\..*)\./g, '$1');
                                    updateMeasurement(field.id, cleaned);
                                  }}
                                  className="h-10 sm:h-11 text-xs sm:text-sm bg-white font-mono font-bold px-3 sm:px-3.5 rounded-xl border border-gray-200 focus:border-[#7E153A] focus:ring-2 focus:ring-[#7E153A]/10 shadow-2xs transition-all w-full"
                                  required
                                />
                              </div>
                            );
                          })}
                        </>
                      )}
                    </div>

                    {/* Navigation Controls (Aligned with bottom line of Body Diagram) */}
                    <div className="flex items-center justify-between mt-auto pt-5 sm:pt-6 pb-2 gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (hasTrouser && activeTab === 'trouser') {
                            setActiveTab('shirt');
                            setActiveField('bust');
                            customStudioRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'start',
                            });
                          } else {
                            setCurrentStep(
                              serviceType === 'alteration' ? 2 : 3
                            );
                          }
                        }}
                        className="h-10 sm:h-11 px-4 sm:px-6 text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                      >
                        <ArrowLeft size={14} className="mr-1.5" />
                        <span className="sm:hidden">Back</span>
                        <span className="hidden sm:inline">
                          {hasTrouser && activeTab === 'trouser'
                            ? 'Back to Upper'
                            : serviceType === 'alteration'
                              ? 'Back to Alteration Tier'
                              : 'Back to Styling'}
                        </span>
                      </Button>

                      {hasTrouser && activeTab === 'shirt' ? (
                        <Button
                          type="button"
                          onClick={handleProceedToLowerTab}
                          className="h-10 sm:h-11 px-4 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0"
                        >
                          <span className="sm:hidden">
                            Next: {lowerTabShortLabel}
                          </span>
                          <span className="hidden sm:inline">
                            Next: {lowerTabLabel}
                          </span>{' '}
                          <ArrowRight size={14} className="ml-1.5" />
                        </Button>
                      ) : (
                        <Button
                          onClick={() =>
                            handleGoToStep(bagItems.length > 0 ? 6 : 5)
                          }
                          className="h-10 sm:h-11 px-4 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0"
                        >
                          <span className="sm:hidden">Continue</span>
                          <span className="hidden sm:inline">
                            {bagItems.length > 0
                              ? 'Continue to Review Order'
                              : 'Continue to Delivery Address'}
                          </span>{' '}
                          <ArrowRight size={14} className="ml-1.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center p-2.5 bg-white rounded-2xl border border-gray-100 sticky top-20">
                    <BodyDiagram
                      activeField={activeField}
                      gender={gender}
                      garmentType={garmentType}
                      category={
                        garmentType === 'pant_coat'
                          ? 'coat'
                          : garmentType === 'waistcoat'
                            ? 'coat'
                            : gender === 'male'
                              ? 'men_suit'
                              : 'women_suit'
                      }
                      onSelectField={(f) => {
                        setActiveField(f);
                        const lowerFields = new Set([
                          'trouser_length',
                          'waist_bottom',
                          'rise',
                          'hip_bottom',
                          'thigh',
                          'knee',
                          'bottom_opening',
                        ]);
                        if (hasTrouser && lowerFields.has(f)) {
                          setActiveTab('trouser');
                          setReviewedLowerTab(true);
                        } else {
                          setActiveTab('shirt');
                        }
                      }}
                      onOpenGuideModal={() => setShowHowToMeasure(true)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Controls (when Saved Fit Profile is selected) */}
            {selectedProfileId !== 'custom' && (
              <>
                <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-2">
                  <Button
                    variant="outline"
                    onClick={() =>
                      setCurrentStep(serviceType === 'alteration' ? 2 : 3)
                    }
                    className="h-10 sm:h-11 px-4 sm:px-6 text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                  >
                    <ArrowLeft size={14} className="mr-1.5" />
                    <span className="sm:hidden">Back</span>
                    <span className="hidden sm:inline">
                      {serviceType === 'alteration'
                        ? 'Back to Alteration Tier'
                        : 'Back to Styling'}
                    </span>
                  </Button>

                  <Button
                    onClick={() => handleGoToStep(bagItems.length > 0 ? 6 : 5)}
                    className="h-10 sm:h-11 px-4 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0"
                  >
                    <span className="sm:hidden">Continue</span>
                    <span className="hidden sm:inline">
                      {bagItems.length > 0
                        ? 'Continue to Review Order'
                        : 'Continue to Delivery Address'}
                    </span>{' '}
                    <ArrowRight size={14} className="ml-1.5" />
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── STEP 5: Delivery Address ── */}
        {currentStep === 5 && (
          <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs space-y-6 sm:space-y-8">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-gray-900">
                5. Delivery Destination
              </h2>
              <p className="text-xs text-gray-500">
                Select where courier should deliver your tailored garments upon
                quality inspection.
              </p>
            </div>

            {/* Saved Addresses List */}
            {savedAddresses.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-gray-700">
                    Saved Addresses ({savedAddresses.length}){' '}
                    <span className="text-[#7E153A]">*</span>
                  </label>
                  <Link
                    href="/address"
                    className="text-[11px] font-bold text-[#7E153A] hover:underline"
                  >
                    Manage Address Book
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    const isEditing = editingAddressId === addr.id;
                    const TypeIcon =
                      addr.label?.toLowerCase() === 'office' ? Briefcase : Home;

                    return (
                      <div
                        key={addr.id}
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          if (
                            editingAddressId &&
                            editingAddressId !== addr.id
                          ) {
                            setEditingAddressId(null);
                          }
                        }}
                        className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? 'border-[#7E153A] bg-red-50/40 ring-2 ring-[#7E153A]/10 shadow-xs'
                            : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <TypeIcon
                                size={16}
                                className="text-[#7E153A] shrink-0"
                              />
                              <h4 className="font-extrabold text-sm text-gray-900 truncate">
                                {addr.label || 'Home'}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {addr.isDefault && (
                                <span className="bg-red-50 text-[#7E153A] text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-red-100 uppercase">
                                  Default
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStartEditAddress(addr);
                                }}
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                                  isEditing
                                    ? 'bg-[#7E153A] text-white border-[#7E153A]'
                                    : 'bg-white text-[#7E153A] border-red-200 hover:bg-red-50'
                                }`}
                              >
                                <Edit2 size={10} /> Edit
                              </button>
                            </div>
                          </div>
                          <p className="text-xs font-semibold text-gray-800">
                            {addr.fullName} ({addr.phone})
                          </p>
                          <p className="text-xs text-gray-500 leading-relaxed">
                            {addr.addressLine1}, {addr.city}, {addr.province}
                          </p>
                        </div>

                        <div className="flex items-center justify-end border-t border-gray-100 pt-3">
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                              isSelected
                                ? 'border-[#7E153A] bg-[#7E153A] text-white'
                                : 'border-gray-300'
                            }`}
                          >
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div
                    onClick={() => {
                      setSelectedAddressId('custom');
                      setEditingAddressId(null);
                      setCustomLabel('Home');
                      setCustomFullName('');
                      setCustomPhone('');
                      setCustomAddressLine1('');
                      setCustomLandmark('');
                    }}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2 ${
                      selectedAddressId === 'custom'
                        ? 'border-[#7E153A] bg-red-50/40 ring-2 ring-[#7E153A]/10'
                        : 'border-dashed border-gray-300 hover:border-gray-400 bg-gray-50/50'
                    }`}
                  >
                    <Plus size={18} className="text-[#7E153A]" />
                    <span className="text-xs font-bold text-gray-700">
                      Enter New Delivery Address
                    </span>
                    <span className="text-[10px] text-gray-400">
                      Fill address details for this order
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Inline Address Entry / Edit Form */}
            {(selectedAddressId === 'custom' ||
              editingAddressId !== null ||
              savedAddresses.length === 0) && (
              <div className="border border-gray-100 rounded-2xl p-4 sm:p-6 bg-gray-50/50 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200/60 pb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-900 min-w-0">
                    <MapPin size={16} className="text-[#7E153A] shrink-0" />
                    <span>
                      {editingAddressId
                        ? 'Edit Saved Address'
                        : 'Enter Delivery Address'}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase shrink-0">
                    Doorstep Courier
                  </span>
                </div>

                {editingAddressId && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700 block">
                      Address Label
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['Home', 'Office', 'Other'].map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setCustomLabel(lbl)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            customLabel === lbl
                              ? 'bg-[#7E153A] text-white border-[#7E153A]'
                              : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      Recipient Full Name{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. Fatima Ali"
                      value={customFullName}
                      onChange={(e) => setCustomFullName(e.target.value)}
                      className="h-10 text-xs rounded-xl bg-white border-gray-200"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      Phone Number <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="tel"
                      placeholder="03001234567"
                      value={customPhone}
                      onChange={(e) => setCustomPhone(e.target.value)}
                      className="h-10 text-xs rounded-xl bg-white border-gray-200 font-mono"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      Street Address & House / Flat #{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. House 42, Street 8, Phase 5 DHA"
                      value={customAddressLine1}
                      onChange={(e) => setCustomAddressLine1(e.target.value)}
                      className="h-10 text-xs rounded-xl bg-white border-gray-200"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      City <span className="text-[#7E153A]">*</span>
                    </label>
                    <select
                      value={customCity}
                      onChange={(e) => {
                        const city = e.target.value;
                        setCustomCity(city);
                        if (['Karachi', 'Hyderabad', 'Sukkur'].includes(city))
                          setCustomProvince('Sindh');
                        else if (
                          ['Peshawar', 'Mardan', 'Abbottabad'].includes(city)
                        )
                          setCustomProvince('Khyber Pakhtunkhwa');
                        else if (['Quetta', 'Gwadar'].includes(city))
                          setCustomProvince('Balochistan');
                        else if (city === 'Islamabad')
                          setCustomProvince('Islamabad');
                        else setCustomProvince('Punjab');
                      }}
                      className="w-full h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-900 focus:border-[#7E153A]"
                    >
                      <option>Lahore</option>
                      <option>Karachi</option>
                      <option>Islamabad</option>
                      <option>Rawalpindi</option>
                      <option>Faisalabad</option>
                      <option>Multan</option>
                      <option>Peshawar</option>
                      <option>Quetta</option>
                      <option>Gujranwala</option>
                      <option>Sialkot</option>
                      <option>Hyderabad</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      Province
                    </label>
                    <Input
                      type="text"
                      value={customProvince}
                      onChange={(e) => setCustomProvince(e.target.value)}
                      className="h-10 text-xs rounded-xl bg-white border-gray-200"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      Nearest Landmark (Optional)
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. Near Jalal Sons or Commercial Market"
                      value={customLandmark}
                      onChange={(e) => setCustomLandmark(e.target.value)}
                      className="h-10 text-xs rounded-xl bg-white border-gray-200"
                    />
                  </div>
                </div>

                {editingAddressId && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-200/60">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEditingAddressId(null)}
                      disabled={savingAddress}
                      className="h-9 px-4 text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSaveEditedAddress}
                      disabled={savingAddress}
                      className="h-9 px-5 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl cursor-pointer"
                    >
                      {savingAddress ? (
                        <>
                          <Loader2 size={13} className="mr-1.5 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        'Save Address Changes'
                      )}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Navigation Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentStep(4)}
                className="h-10 sm:h-11 px-4 sm:px-6 text-xs font-semibold rounded-xl cursor-pointer shrink-0"
              >
                <ArrowLeft size={14} className="mr-1.5" />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">Back to Sizing</span>
              </Button>

              <Button
                onClick={() => handleGoToStep(6)}
                className="h-10 sm:h-11 px-4 sm:px-8 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-md shadow-[#7E153A]/20 cursor-pointer shrink-0"
              >
                <span className="sm:hidden">Review Order</span>
                <span className="hidden sm:inline">
                  Review &amp; Price Breakdown
                </span>{' '}
                <ArrowRight size={14} className="ml-1.5" />
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 6: Review & Place Order ── */}
        {currentStep === 6 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Order Summary Specification */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs space-y-6">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-gray-900">
                  6. Review Order Specifications
                </h2>
                <p className="text-xs text-gray-500">
                  Verify your custom styling and dimensions before sending to
                  master tailor queue.
                </p>
              </div>

              {/* Highlighted Multi-Suit Upsell Banner (Top of Step 6 — impossible to miss on mobile) */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#7E153A] via-[#921B45] to-[#5E0E2A] p-3.5 sm:p-4 text-white shadow-md shadow-[#7E153A]/20">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 left-1/3 h-24 w-24 rounded-full bg-amber-300/15 blur-xl"
                />

                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                      <ShoppingBag size={17} className="text-amber-200" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-white leading-tight">
                        Add Another Suit?
                      </p>
                      <p className="text-[11px] text-white/75 leading-tight mt-0.5">
                        Include more suits in this order
                      </p>
                    </div>
                  </div>

                  {!showAddSuitChoices ? (
                    <button
                      type="button"
                      disabled={addingToBag}
                      onClick={() => setShowAddSuitChoices(true)}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#7E153A] shadow-sm hover:bg-amber-50 active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus size={14} strokeWidth={2.75} />
                      Add Suit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAddSuitChoices(false)}
                      aria-label="Close add suit options"
                      className="shrink-0 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {showAddSuitChoices && (
                  <div className="relative mt-3 pt-3 border-t border-white/15 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={addingToBag}
                      onClick={() => handleAddAnotherSuit('link')}
                      className="group flex items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-extrabold text-[#7E153A] shadow-sm hover:bg-amber-50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                    >
                      {addingToBag ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Link2 size={14} />
                      )}
                      <span>Brand Link</span>
                    </button>
                    <button
                      type="button"
                      disabled={addingToBag}
                      onClick={() => handleAddAnotherSuit('stock')}
                      className="group flex items-center justify-center gap-2 rounded-xl bg-white/15 border border-white/25 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-white/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                    >
                      <Boxes size={14} />
                      <span>Our Stock</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Saved Suits in Multi-Suit Bag */}
              {bagItems.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7E153A] flex items-center gap-1.5">
                      <ShoppingBag size={13} />
                      Saved in Order Bag ({bagItems.length})
                    </span>
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      Combined delivery · PKR 150 flat
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {bagItems.map((item, idx) => {
                      const isExpanded = expandedBagId === item.bagItemId;
                      const stylePrefs = (item.orderItemPayload
                        ?.stylePreferences || {}) as Record<string, unknown>;
                      const styleEntries = formatStyleSnapshotEntries(
                        stylePrefs,
                        { includeSpecialInstructions: true }
                      );
                      const customMeas = (item.orderItemPayload
                        ?.customMeasurements || null) as Record<
                        string,
                        string
                      > | null;
                      const measUnit = customMeas?.unit === 'cm' ? 'cm' : '"';
                      const measSummary = customMeas
                        ? Object.entries(customMeas)
                            .filter(([k, v]) => k !== 'unit' && v)
                            .slice(0, 6)
                            .map(
                              ([k, v]) =>
                                `${k.replace(/_/g, ' ')}: ${v}${measUnit}`
                            )
                            .join(' · ')
                        : null;

                      return (
                        <div
                          key={item.bagItemId}
                          className={`rounded-2xl border transition-all overflow-hidden ${
                            isExpanded
                              ? 'border-[#7E153A]/40 bg-white shadow-xs'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() =>
                              setExpandedBagId(
                                isExpanded ? null : item.bagItemId
                              )
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setExpandedBagId(
                                  isExpanded ? null : item.bagItemId
                                );
                              }
                            }}
                            className="flex items-center justify-between gap-2.5 p-3 cursor-pointer select-none"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="w-11 h-12 rounded-lg object-cover border border-gray-100 shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-12 rounded-lg bg-red-50 text-[#7E153A] flex items-center justify-center shrink-0">
                                  <Scissors size={16} />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-extrabold text-gray-900 truncate">
                                    Suit #{idx + 1}: {item.title}
                                  </p>
                                  <span
                                    className={`shrink-0 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full ${
                                      item.serviceType === 'alteration'
                                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                        : 'bg-red-50 text-[#7E153A] border border-red-100'
                                    }`}
                                  >
                                    {item.serviceType === 'alteration'
                                      ? 'Alteration'
                                      : 'Stitching'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-gray-500 truncate">
                                  {item.garmentLabel} · {item.tierLabel}
                                </p>
                                <p className="text-[11px] font-mono font-bold text-[#7E153A] mt-0.5">
                                  PKR {item.subtotal.toLocaleString()}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1 text-[10px] font-bold text-gray-700">
                                {isExpanded ? 'Hide' : 'Details'}
                                {isExpanded ? (
                                  <ChevronUp size={12} />
                                ) : (
                                  <ChevronDown size={12} />
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveBagItem(item.bagItemId);
                                }}
                                className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Remove suit from order"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="border-t border-gray-100 bg-gray-50/70 p-3.5 space-y-3 text-xs">
                              {/* Style Configurations */}
                              {styleEntries.length > 0 && (
                                <div className="space-y-1.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                    Style Configurations
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {styleEntries.map((entry) => (
                                      <span
                                        key={`${entry.label}-${entry.value}`}
                                        className="rounded-md bg-white border border-gray-200 px-2 py-0.5 text-[11px] text-gray-700"
                                      >
                                        <span className="text-gray-400">
                                          {entry.label}:{' '}
                                        </span>
                                        <span className="font-semibold text-gray-900">
                                          {entry.value}
                                        </span>
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Reference Photos */}
                              {item.referenceImageUrls?.length > 0 && (
                                <div className="space-y-1.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                    Reference Photos (
                                    {item.referenceImageUrls.length})
                                  </span>
                                  <div className="flex flex-wrap gap-2">
                                    {item.referenceImageUrls.map((u, i) => (
                                      <a
                                        key={`${u}-${i}`}
                                        href={u}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-12 h-14 rounded-lg overflow-hidden border border-gray-200 bg-white block shrink-0"
                                      >
                                        <img
                                          src={u}
                                          alt={`Suit ${idx + 1} ref ${i + 1}`}
                                          className="w-full h-full object-cover"
                                        />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Measurements */}
                              <div className="space-y-0.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                  Fitting &amp; Measurements
                                </span>
                                <p className="font-semibold text-gray-900">
                                  {item.measurementLabel ||
                                    (item.orderItemPayload?.measurementProfileId
                                      ? 'Saved Fit Profile'
                                      : 'Custom Measurements')}
                                </p>
                                {measSummary && (
                                  <p className="text-[11px] text-gray-500 capitalize">
                                    {measSummary}
                                  </p>
                                )}
                              </div>

                              {/* Price Breakdown + Edit Design CTA */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200/70">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-600">
                                  {item.fabricPrice > 0 && (
                                    <span>
                                      Fabric:{' '}
                                      <strong className="font-mono text-gray-900">
                                        Rs {item.fabricPrice.toLocaleString()}
                                      </strong>
                                    </span>
                                  )}
                                  <span>
                                    Stitching:{' '}
                                    <strong className="font-mono text-gray-900">
                                      Rs {item.stitchingFee.toLocaleString()}
                                    </strong>
                                  </span>
                                  {item.addonFee > 0 && (
                                    <span>
                                      Add-ons:{' '}
                                      <strong className="font-mono text-gray-900">
                                        Rs {item.addonFee.toLocaleString()}
                                      </strong>
                                    </span>
                                  )}
                                </div>

                                {item.formSnapshot && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={addingToBag}
                                    onClick={() =>
                                      handleEditBagItem(item.bagItemId)
                                    }
                                    className="h-8 px-3 text-[11px] font-bold border-[#7E153A] text-[#7E153A] hover:bg-[#7E153A] hover:text-white rounded-lg cursor-pointer"
                                  >
                                    {addingToBag ? (
                                      <Loader2
                                        size={12}
                                        className="animate-spin mr-1.5"
                                      />
                                    ) : (
                                      <Edit2 size={12} className="mr-1.5" />
                                    )}
                                    Edit Design
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Spec Matrix (Active Suit) */}
              {hasActiveSuit && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-gray-400">
                        Category & Brand
                      </span>
                      <span className="text-[10px] font-bold text-[#7E153A] bg-red-50 px-2 py-0.5 rounded-full">
                        {gender === 'male'
                          ? "Men's Tailoring"
                          : "Women's Tailoring"}
                      </span>
                    </div>
                    <p className="font-extrabold text-gray-900">
                      {manualTitle}
                    </p>
                    <p className="text-gray-500">
                      {manualBrand} · {manualFabric || 'Unstitched Fabric'}
                    </p>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-gray-400">
                      Craftsmanship Tier
                    </span>
                    <p className="font-extrabold text-[#7E153A]">
                      {currentTierObj.name}
                    </p>
                    <p className="text-gray-500">
                      {currentTierObj.days} Turnaround
                    </p>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-gray-400">
                      Style Configurations
                    </span>
                    <p className="font-semibold text-gray-900">
                      {garmentType === 'pant_coat'
                        ? `${pantCoatPieces === '3_piece' ? '3-Piece' : '2-Piece'} · ${pantCoatStyle} · ${pantCoatLapel}`
                        : garmentType === 'waistcoat'
                          ? waistcoatStyle === 'sherwani'
                            ? `Sherwani · ${sherwaniStyle}`
                            : `Waistcoat · ${collarStyle}`
                          : gender === 'male'
                            ? collarStyle
                            : garmentType === 'frock_maxi'
                              ? neckStyle
                              : collarStyle}
                    </p>
                    <p className="text-gray-500">
                      {garmentType === 'pant_coat'
                        ? [
                            pantCoatPocket,
                            pantCoatCuff,
                            pantCoatVent,
                            hasTrouser ? pantCoatTrouserFit : null,
                            fitType,
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : garmentType === 'waistcoat'
                          ? [
                              waistcoatSleeveType === 'sleeveless'
                                ? 'Sleeveless'
                                : cuffStyle,
                              fitType,
                            ]
                              .filter(Boolean)
                              .join(' · ')
                          : gender === 'male'
                            ? [
                                hasSleeves ? cuffStyle : null,
                                damanStyle ? `${damanStyle} Daman` : null,
                                hasTrouser ? trouserStyle : null,
                                mensChestPocket,
                                mensSidePocket,
                                hasTrouser ? mensBottomPocket : null,
                                fitType,
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            : [
                                garmentType === 'kameez_only' &&
                                shirtFrontOpening
                                  ? shirtFrontOpening
                                  : null,
                                garmentType === 'frock_maxi'
                                  ? frockSleeveType === 'sleeveless'
                                    ? 'Sleeveless'
                                    : sleeveStyle
                                  : womenSleeveType === 'sleeveless'
                                    ? 'Sleeveless'
                                    : `${womenSleeveLength} · ${
                                        garmentType === 'kameez_only'
                                          ? shirtSleeveType
                                          : cuffStyle
                                      }`,
                                garmentType === 'frock_maxi'
                                  ? frockStyle
                                  : null,
                                garmentType === 'frock_maxi'
                                  ? damanStyle
                                  : damanStyle
                                    ? `${damanStyle} Daman`
                                    : null,
                                hasTrouser ? trouserStyle : null,
                                fitType,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                    </p>
                    {existingReferenceUrls.length + stagedDesignPhotos.length >
                      0 && (
                      <div className="pt-1.5 space-y-1">
                        <span className="text-[10px] font-bold text-[#7E153A] block">
                          {existingReferenceUrls.length +
                            stagedDesignPhotos.length}{' '}
                          Reference{' '}
                          {existingReferenceUrls.length +
                            stagedDesignPhotos.length ===
                          1
                            ? 'Photo'
                            : 'Photos'}{' '}
                          Attached
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {existingReferenceUrls.map((url, idx) => (
                            <img
                              key={`${url}-${idx}`}
                              src={url}
                              alt={`Saved reference photo ${idx + 1}`}
                              className="w-11 h-11 rounded-lg object-cover border border-gray-200"
                            />
                          ))}
                          {stagedDesignPhotos.map((p, idx) => (
                            <img
                              key={p.id}
                              src={p.previewUrl}
                              alt={`Reference photo ${idx + 1}`}
                              className="w-11 h-11 rounded-lg object-cover border border-gray-200"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-gray-400">
                      Fitting & Measurements
                    </span>
                    <p className="font-semibold text-gray-900">
                      {selectedProfileId && selectedProfileId !== 'custom'
                        ? savedProfiles.find((p) => p.id === selectedProfileId)
                            ?.label || 'Saved Profile'
                        : `Custom Studio (${unit === 'inches' ? 'Inches' : 'Centimeters'})`}
                    </p>
                    <p className="text-gray-500">
                      {selectedProfileId && selectedProfileId !== 'custom'
                        ? 'Pre-saved tailoring dimensions'
                        : `Custom entered dimensions in ${unit === 'inches' ? 'Inches (in)' : 'Centimeters (cm)'}`}
                    </p>
                  </div>
                </div>
              )}

              {/* Delivery Destination (always shown for both active & bag-only orders) */}
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.5 text-xs">
                <span className="text-[10px] uppercase font-bold text-gray-400">
                  Delivery Destination
                </span>
                <p className="font-semibold text-gray-900">
                  {selectedAddressId && selectedAddressId !== 'custom'
                    ? savedAddresses.find((a) => a.id === selectedAddressId)
                        ?.fullName || 'Doorstep Delivery'
                    : customFullName || 'Doorstep Delivery'}
                </p>
                <p className="text-gray-500">
                  {selectedAddressId && selectedAddressId !== 'custom'
                    ? `${savedAddresses.find((a) => a.id === selectedAddressId)?.city || 'Pakistan'}`
                    : `${customCity}, ${customProvince}`}
                </p>
              </div>

              {/* Back Button */}
              <div className="pt-4 border-t border-gray-100">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(5)}
                  className="h-10 sm:h-11 px-4 sm:px-6 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  <ArrowLeft size={14} className="mr-1.5" />
                  <span className="sm:hidden">Back</span>
                  <span className="hidden sm:inline">Back to Address</span>
                </Button>
              </div>
            </div>

            {/* Right Invoice & Confirmation Card */}
            <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="font-extrabold text-base text-gray-900">
                    Order Total Breakdown
                  </h3>
                  {totalSuitsCount > 1 && (
                    <span className="text-[11px] font-extrabold text-[#7E153A] bg-red-50 px-2.5 py-0.5 rounded-full">
                      {totalSuitsCount} Suits
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-gray-600">
                    <span>
                      Fabric / Suit Retail
                      {totalSuitsCount > 1 ? ` (${totalSuitsCount} suits)` : ''}
                    </span>
                    <span className="font-mono font-semibold text-gray-900">
                      PKR {bagFabricTotal.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-gray-600">
                    <span>
                      {(() => {
                        if (totalSuitsCount <= 1) return currentTierObj.name;
                        const allTypes = [
                          ...bagItems.map((b) => b.serviceType || 'stitching'),
                          ...(hasActiveSuit ? [serviceType] : []),
                        ];
                        const hasAlt = allTypes.includes('alteration');
                        const hasStitch = allTypes.includes('stitching');
                        if (hasAlt && hasStitch) {
                          return `Stitching & Alteration Fees (${totalSuitsCount} suits)`;
                        }
                        if (hasAlt) {
                          return `Alteration Fees (${totalSuitsCount} suits)`;
                        }
                        return `Stitching Fees (${totalSuitsCount} suits)`;
                      })()}
                    </span>
                    <span className="font-mono font-semibold text-gray-900">
                      PKR {bagStitchingTotal.toLocaleString()}
                    </span>
                  </div>

                  {bagAddonTotal > 0 && (
                    <div className="flex items-center justify-between text-gray-600">
                      <span>
                        {totalSuitsCount > 1
                          ? 'Design Add-Ons'
                          : designAddonLabel}
                      </span>
                      <span className="font-mono font-semibold text-gray-900">
                        PKR {bagAddonTotal.toLocaleString()}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-gray-600">
                    <span>
                      Doorstep Delivery
                      {totalSuitsCount > 1 ? ' (Combined)' : ''}
                    </span>
                    <span className="font-mono font-semibold text-gray-900">
                      PKR {deliveryFee.toLocaleString()}
                    </span>
                  </div>

                  <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-gray-900">
                      Grand Total
                    </span>
                    <span className="text-xl font-extrabold text-[#7E153A] font-mono">
                      PKR {checkoutGrandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Payment Method Selector (Online Payment vs Direct Bank Transfer) */}
                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <span className="text-xs font-extrabold text-gray-900 block">
                    {ONLINE_PAYMENT_ENABLED
                      ? 'Payment Method'
                      : 'Direct Bank Transfer (Meezan Bank)'}
                  </span>

                  {ONLINE_PAYMENT_ENABLED && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('safepay')}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2 ${
                          paymentMethod === 'safepay'
                            ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-xs'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            paymentMethod === 'safepay'
                              ? 'bg-[#7E153A] text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          <CreditCard size={14} />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-extrabold leading-tight ${
                              paymentMethod === 'safepay'
                                ? 'text-[#7E153A]'
                                : 'text-gray-900'
                            }`}
                          >
                            Online Payment
                          </p>
                          <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">
                            Card / Raast · Instant
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('bank_transfer')}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2 ${
                          paymentMethod === 'bank_transfer'
                            ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-xs'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            paymentMethod === 'bank_transfer'
                              ? 'bg-[#7E153A] text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          <Landmark size={14} />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-extrabold leading-tight ${
                              paymentMethod === 'bank_transfer'
                                ? 'text-[#7E153A]'
                                : 'text-gray-900'
                            }`}
                          >
                            Bank Transfer
                          </p>
                          <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">
                            Meezan Bank Receipt
                          </p>
                        </div>
                      </button>
                    </div>
                  )}

                  {paymentMethod === 'safepay' ? (
                    <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center gap-2 font-bold text-emerald-900">
                        <CheckCircle2
                          size={14}
                          className="text-emerald-600 shrink-0"
                        />
                        <span>Instant Online Verification</span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">
                        Pay securely using Debit/Credit Card or Raast. Your
                        order will automatically move to{' '}
                        <strong className="text-gray-900">
                          Payment Verified
                        </strong>{' '}
                        immediately after payment — no receipt screenshot
                        needed.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-red-100 bg-red-50/30 p-3.5 space-y-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex justify-between text-gray-700">
                          <span className="text-gray-500">Bank Name:</span>
                          <span className="font-bold text-[#7E153A]">
                            {BANK_TRANSFER_DETAILS.bankName}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-700">
                          <span className="text-gray-500">Account Title:</span>
                          <span className="font-bold">
                            {BANK_TRANSFER_DETAILS.accountTitle}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-gray-700">
                          <span className="text-gray-500">Account No:</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-gray-900">
                              {BANK_TRANSFER_DETAILS.accountNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  BANK_TRANSFER_DETAILS.accountNumber
                                );
                                toast({
                                  title: 'Copied',
                                  description:
                                    'Meezan Bank account number copied.',
                                });
                              }}
                              className="p-1 rounded-md hover:bg-red-100 text-[#7E153A] cursor-pointer"
                              title="Copy account number"
                            >
                              <Copy size={12} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-red-100/80 space-y-2">
                        <label className="text-[11px] font-bold text-gray-800 block">
                          Upload Payment Receipt / Screenshot{' '}
                          <span className="text-[#7E153A]">*</span>
                        </label>
                        {paymentProofUrl ? (
                          <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-emerald-200">
                            <img
                              src={paymentProofUrl}
                              alt="Payment Receipt"
                              className="w-12 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold text-emerald-700">
                                Receipt Uploaded
                              </p>
                              <p className="text-[10px] text-gray-500">
                                Super Admin will verify before stitching.
                              </p>
                            </div>
                            <label className="text-[11px] font-bold text-[#7E153A] hover:underline cursor-pointer shrink-0">
                              Change
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                disabled={uploadingProof}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadPaymentProof(f);
                                  e.currentTarget.value = '';
                                }}
                              />
                            </label>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-red-200 bg-white hover:border-[#7E153A] text-xs font-bold text-[#7E153A] cursor-pointer transition-colors">
                            {uploadingProof ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                Uploading Receipt...
                              </>
                            ) : (
                              <>
                                <Upload size={14} />
                                Upload Payment Screenshot (JPG / PNG)
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              disabled={uploadingProof}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadPaymentProof(f);
                                e.currentTarget.value = '';
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Place Order Primary Action */}
              <Button
                onClick={handlePlaceOrder}
                disabled={submittingOrder}
                className="w-full h-12 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl shadow-lg shadow-[#7E153A]/25 cursor-pointer transition-all"
              >
                {submittingOrder ? (
                  <>
                    <Loader2 size={18} className="animate-spin mr-2" />
                    {uploadProgressText ||
                      (paymentMethod === 'safepay'
                        ? 'Connecting to Online Checkout...'
                        : 'Allocating Master Tailor...')}
                  </>
                ) : paymentMethod === 'safepay' ? (
                  <>
                    <CreditCard size={15} className="mr-2" />
                    Pay PKR {checkoutGrandTotal.toLocaleString()} Online
                  </>
                ) : (
                  'Place Custom Tailoring Order'
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Reference Modals */}
      <Dialog open={attachingStock} onOpenChange={() => {}}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader className="items-center text-center space-y-3 py-2">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#7E153A] flex items-center justify-center">
              <Loader2 size={24} className="animate-spin" />
            </div>
            <DialogTitle className="text-base font-extrabold text-gray-900">
              Attaching Item to Your Order
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Loading selected fabric details and preparing your tailoring
              steps...
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      <FetchingDetailsModal
        isOpen={isFetchingModalOpen}
        url={productUrl}
        isSuccess={fetchSuccess}
        onCancel={() => {
          setIsFetchingModalOpen(false);
          setParsing(false);
        }}
      />
      <SizeChartModal
        isOpen={showSizeChart}
        onClose={() => setShowSizeChart(false)}
        onSelectSize={applyPreset}
        gender={gender}
        garmentType={garmentType}
        initialUnit={unit}
        hasTrouser={hasTrouser}
        hasSleeves={hasSleeves}
      />
      <HowToMeasureModal
        isOpen={showHowToMeasure}
        onClose={() => setShowHowToMeasure(false)}
      />

      {/* Fallback Dialog when store link scraping fails or is blocked */}
      <Dialog
        open={fetchErrorDialog.open}
        onOpenChange={(open) =>
          setFetchErrorDialog((prev) => ({ ...prev, open }))
        }
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#7E153A] flex items-center justify-center">
              <AlertCircle size={20} />
            </div>
            <DialogTitle className="text-base font-extrabold text-gray-900">
              Could Not Fetch Product Details
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-600 leading-relaxed">
              {fetchErrorDialog.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setFetchErrorDialog((prev) => ({ ...prev, open: false }))
              }
              className="h-10 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setFetchErrorDialog((prev) => ({ ...prev, open: false }));
                router.push('/stock');
              }}
              className="h-10 rounded-xl text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Boxes size={14} /> Select from Our Stock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function createBagItemId(): string {
  return `bag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function NewOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[400px] text-gray-500">
          <Loader2 size={36} className="animate-spin text-[#7E153A] mb-3" />
          <p className="text-sm font-medium">Loading tailoring wizard...</p>
        </div>
      }
    >
      <NewOrderContent />
    </Suspense>
  );
}
