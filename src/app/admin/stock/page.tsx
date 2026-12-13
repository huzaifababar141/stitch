'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  Loader2,
  Star,
  CheckCircle2,
  AlertTriangle,
  Package,
  Layers,
  Sparkles,
  ExternalLink,
  X,
  RefreshCw,
  ShoppingBag,
  Building2,
  ShieldAlert,
  Clock,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { confirmDialog } from '@/components/ui/confirm-dialog';
import { DragDropImageUploader } from '@/components/admin/DragDropImageUploader';
import { useAdminActor } from '@/components/admin/AdminActorContext';
import {
  type CategoryPreset,
  WOMEN_GARMENTS,
  MEN_GARMENTS,
  ALL_CATEGORIES,
} from '@/lib/constants/stock-garments';
import {
  extractCustomStitchingPrices,
  getStitchingTiers,
} from '@/lib/constants/pricing';

interface ProductItem {
  id: string;
  name: string;
  brand: string;
  description: string;
  images: string[];
  fabricType: string;
  garmentType: string;
  colorTags: string[];
  priceOriginal: number;
  currencyOriginal: string;
  isActive: boolean;
  unitId?: string | null;
  approvalStatus?: 'approved' | 'pending' | 'rejected';
  unit?: {
    id: string;
    name: string;
    location: string;
    city: string;
  } | null;
  parseMetadata: {
    gender?: string;
    piecesCount?: string;
    garmentSubtype?: string;
    stockQuantity?: number;
    inStock?: boolean;
    sku?: string;
    season?: string;
    rejectionNote?: string;
    customStitchingPrices?: {
      basic?: number;
      standard?: number;
      luxury?: number;
    } | null;
    specifications?: {
      shirtFabric?: string;
      dupattaFabric?: string;
      trouserFabric?: string;
      careInstructions?: string;
    };
  };
  createdAt: string;
}

const FABRIC_TYPES = [
  'lawn',
  'cotton',
  'chiffon',
  'silk',
  'linen',
  'khaddar',
  'karandi',
  'organza',
  'georgette',
  'other',
];

function AdminStockContent() {
  const { toast } = useToast();
  const actor = useAdminActor();
  const searchParams = useSearchParams();

  const canAccessStock =
    actor.isSuperAdmin || Boolean(actor.unit?.hasStockAccess);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalArticles: 0,
    inStockCount: 0,
    lowStockCount: 0,
    pendingApprovalCount: 0,
    totalValuation: 0,
  });

  // Filters & Search
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [fabricFilter, setFabricFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [approvalFilter, setApprovalFilter] = useState(
    searchParams.get('approvalStatus') || 'all'
  );

  // Modal / Drawer state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  // Form Fields State
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('Sui Dhagaa Studio');
  const [formDescription, setFormDescription] = useState('');
  const [formImages, setFormImages] = useState<string[]>([]);
  const [formPrice, setFormPrice] = useState<number | ''>(4500);
  const [formGender, setFormGender] = useState<'female' | 'male' | 'unisex'>(
    'female'
  );
  const [formGarmentSubtype, setFormGarmentSubtype] = useState('full_suit');
  const [formFabricType, setFormFabricType] = useState('lawn');
  const [formPiecesCount, setFormPiecesCount] = useState('3 Piece');
  const [formStockQty, setFormStockQty] = useState<number>(10);
  const [formSku, setFormSku] = useState('');
  const [formColorTags, setFormColorTags] = useState<string[]>(['Maroon']);
  const [colorInput, setColorInput] = useState('');
  const [formShirtFabric, setFormShirtFabric] = useState(
    'Embroidered Lawn 3.0 Meters'
  );
  const [formDupattaFabric, setFormDupattaFabric] = useState(
    'Printed Chiffon 2.5 Meters'
  );
  const [formTrouserFabric, setFormTrouserFabric] = useState(
    'Dyed Cambric Cotton 2.5 Meters'
  );
  const [formInStock, setFormInStock] = useState(true);
  const [formStitchingPriceMode, setFormStitchingPriceMode] = useState<
    'default' | 'custom'
  >('default');
  const [formCustomBasic, setFormCustomBasic] = useState<number | ''>(2099);
  const [formCustomStandard, setFormCustomStandard] = useState<number | ''>(
    2500
  );
  const [formCustomLuxury, setFormCustomLuxury] = useState<number | ''>(3000);

  const fetchSeqRef = useRef(0);

  // Fetch articles from API (race-safe for rapid filter/tab switches)
  const fetchArticles = async () => {
    if (!canAccessStock) {
      setLoading(false);
      return;
    }
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (genderFilter !== 'all') params.append('gender', genderFilter);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      if (fabricFilter !== 'all') params.append('fabricType', fabricFilter);
      if (stockFilter !== 'all') params.append('inStock', stockFilter);
      if (approvalFilter !== 'all')
        params.append('approvalStatus', approvalFilter);

      const res = await fetch(`/api/admin/products?${params.toString()}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const json = await res.json();

      if (seq !== fetchSeqRef.current) return;

      if (res.ok && json.data) {
        setProducts(json.data.products || []);
        if (json.data.stats) {
          setStats({
            pendingApprovalCount: 0,
            ...json.data.stats,
          });
        }
      }
    } catch {
      if (seq !== fetchSeqRef.current) return;
      toast({
        title: 'Error loading inventory',
        description: 'Could not fetch stock articles.',
        variant: 'destructive',
      });
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canAccessStock,
    genderFilter,
    categoryFilter,
    fabricFilter,
    stockFilter,
    approvalFilter,
  ]);

  // Super Admin Approve / Reject Unit Stock Submission
  const handleReviewArticle = async (
    id: string,
    name: string,
    action: 'approve' | 'reject'
  ) => {
    setReviewingId(id);
    try {
      const res = await fetch(`/api/admin/products/${id}/approve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Review action failed.');
      }
      toast({
        title:
          action === 'approve'
            ? 'Published to Storefront'
            : 'Submission Rejected',
        description:
          json.meta?.message ||
          (action === 'approve'
            ? `"${name}" is now live for customers.`
            : `"${name}" was marked rejected.`),
      });
      fetchArticles();
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Could not update approval status.',
        variant: 'destructive',
      });
    } finally {
      setReviewingId(null);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchArticles();
  };

  const handleSelectGender = (newGender: 'female' | 'male' | 'unisex') => {
    setFormGender(newGender);
    const presets = newGender === 'male' ? MEN_GARMENTS : WOMEN_GARMENTS;
    const match =
      presets.find((p) => p.key === formGarmentSubtype) || presets[0];
    setFormGarmentSubtype(match.key);
    setFormPiecesCount(match.defaultPieces);
    setFormShirtFabric(match.shirtCut);
    setFormDupattaFabric(match.dupattaCut);
    setFormTrouserFabric(match.trouserCut);
  };

  const handleSelectCategory = (preset: CategoryPreset) => {
    setFormGarmentSubtype(preset.key);
    setFormPiecesCount(preset.defaultPieces);
    setFormShirtFabric(preset.shirtCut);
    setFormDupattaFabric(preset.dupattaCut);
    setFormTrouserFabric(preset.trouserCut);
  };

  // Open Form for Adding New Product
  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormBrand('Sui Dhagaa Studio');
    setFormDescription(
      'Pure unstitched boutique quality fabric. Ready for bespoke tailoring.'
    );
    setFormImages([]);
    setFormPrice(4500);
    setFormGender('female');
    setFormGarmentSubtype('full_suit');
    setFormFabricType('lawn');
    setFormPiecesCount('3 Piece');
    setFormStockQty(10);
    setFormSku(`SD-${Date.now().toString(36).toUpperCase()}`);
    setFormColorTags(['Maroon']);
    setFormShirtFabric('Embroidered Lawn 3.0 Meters');
    setFormDupattaFabric('Printed Chiffon 2.5 Meters');
    setFormTrouserFabric('Dyed Cambric Cotton 2.5 Meters');
    setFormInStock(true);
    setFormStitchingPriceMode('default');
    setFormCustomBasic('');
    setFormCustomStandard('');
    setFormCustomLuxury('');
    setIsModalOpen(true);
  };

  // Open Form for Editing an Existing Product
  const handleOpenEditModal = (p: ProductItem) => {
    setEditingProduct(p);
    setFormName(p.name || '');
    setFormBrand(p.brand || 'Sui Dhagaa Studio');
    setFormDescription(p.description || '');
    setFormImages(Array.isArray(p.images) ? (p.images as string[]) : []);
    setFormPrice(Number(p.priceOriginal || 0));
    const resolvedGender = (p.parseMetadata?.gender as any) || 'female';
    const resolvedSubtype =
      p.parseMetadata?.garmentSubtype || p.garmentType || 'full_suit';
    setFormGender(resolvedGender);
    setFormGarmentSubtype(resolvedSubtype);
    setFormFabricType(p.fabricType || 'lawn');
    setFormPiecesCount(p.parseMetadata?.piecesCount || '3 Piece');
    setFormStockQty(p.parseMetadata?.stockQuantity ?? 10);
    setFormSku(p.parseMetadata?.sku || '');
    setFormColorTags(p.colorTags || []);
    setFormShirtFabric(p.parseMetadata?.specifications?.shirtFabric || '');
    setFormDupattaFabric(p.parseMetadata?.specifications?.dupattaFabric || '');
    setFormTrouserFabric(p.parseMetadata?.specifications?.trouserFabric || '');
    setFormInStock(p.isActive && p.parseMetadata?.inStock !== false);

    const existingCustom = extractCustomStitchingPrices(p.parseMetadata);
    const defaultTiers = getStitchingTiers(
      resolvedGender === 'male' ? 'male' : 'female',
      resolvedSubtype
    );
    if (existingCustom) {
      setFormStitchingPriceMode('custom');
      setFormCustomBasic(
        existingCustom.basic ??
          defaultTiers.find((t) => t.key === 'basic')?.price ??
          0
      );
      setFormCustomStandard(
        existingCustom.standard ??
          defaultTiers.find((t) => t.key === 'standard')?.price ??
          0
      );
      setFormCustomLuxury(
        existingCustom.luxury ??
          defaultTiers.find((t) => t.key === 'luxury')?.price ??
          0
      );
    } else {
      setFormStitchingPriceMode('default');
      setFormCustomBasic(
        defaultTiers.find((t) => t.key === 'basic')?.price ?? 2099
      );
      setFormCustomStandard(
        defaultTiers.find((t) => t.key === 'standard')?.price ?? 2500
      );
      setFormCustomLuxury(
        defaultTiers.find((t) => t.key === 'luxury')?.price ?? 3000
      );
    }
    setIsModalOpen(true);
  };

  // Add/Remove Color Tags
  const handleAddColor = () => {
    if (!colorInput.trim()) return;
    if (!formColorTags.includes(colorInput.trim())) {
      setFormColorTags([...formColorTags, colorInput.trim()]);
    }
    setColorInput('');
  };

  const handleRemoveColor = (tag: string) => {
    setFormColorTags(formColorTags.filter((t) => t !== tag));
  };

  // Submit Article (Create or Update)
  const handleSubmitArticle = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Article name is required.',
        variant: 'destructive',
      });
      return;
    }
    if (formImages.length === 0) {
      toast({
        title: 'Validation Error',
        description: 'Please upload at least 1 photo for this article.',
        variant: 'destructive',
      });
      return;
    }
    if (typeof formPrice !== 'number' || formPrice <= 0) {
      toast({
        title: 'Validation Error',
        description: 'Please provide a valid price in PKR.',
        variant: 'destructive',
      });
      return;
    }
    if (
      formStitchingPriceMode === 'custom' &&
      (formCustomBasic === '' ||
        formCustomStandard === '' ||
        formCustomLuxury === '' ||
        Number(formCustomBasic) < 0 ||
        Number(formCustomStandard) < 0 ||
        Number(formCustomLuxury) < 0)
    ) {
      toast({
        title: 'Validation Error',
        description:
          'Please enter valid stitching prices (0 or more) for Basic, Standard, and Luxury.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      // Map garmentSubtype to Prisma enum
      const prismaGarmentType =
        formGarmentSubtype === 'waistcoat' ||
        formGarmentSubtype === 'pant_coat' ||
        formGarmentSubtype === 'frock_maxi'
          ? 'other'
          : formGarmentSubtype;

      const payload = {
        name: formName.trim(),
        brand: formBrand.trim(),
        description: formDescription.trim(),
        images: formImages, // Exact reordered sequence
        fabricType: formFabricType,
        garmentType: prismaGarmentType,
        colorTags: formColorTags,
        priceOriginal: formPrice,
        currencyOriginal: 'PKR',
        isActive: formInStock,
        gender: formGender,
        piecesCount: formPiecesCount,
        garmentSubtype: formGarmentSubtype,
        stockQuantity: Number(formStockQty),
        inStock: formInStock && Number(formStockQty) > 0,
        sku: formSku.trim() || undefined,
        specifications: {
          shirtFabric: formShirtFabric.trim() || undefined,
          dupattaFabric: formDupattaFabric.trim() || undefined,
          trouserFabric: formTrouserFabric.trim() || undefined,
        },
        customStitchingPrices:
          formStitchingPriceMode === 'custom'
            ? {
                basic: Number(formCustomBasic),
                standard: Number(formCustomStandard),
                luxury: Number(formCustomLuxury),
              }
            : null,
      };

      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to save article.');
      }

      toast({
        title: editingProduct
          ? 'Article Updated'
          : actor.isSuperAdmin
            ? 'Article Added to Stock'
            : 'Submitted for Super Admin Approval',
        description: actor.isSuperAdmin
          ? `"${formName}" is now active in in-house stock.`
          : `"${formName}" was sent to Super Admin for review & publishing.`,
      });

      setIsModalOpen(false);
      fetchArticles();
    } catch (err: any) {
      toast({
        title: 'Error Saving Article',
        description: err.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // Delete Article
  const handleDeleteArticle = async (id: string, name: string) => {
    const ok = await confirmDialog({
      title: `Remove "${name}"?`,
      confirmText: 'Remove',
      variant: 'destructive',
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to delete article.');
      }

      toast({
        title: 'Article Removed',
        description: `"${name}" removed from stock.`,
      });
      fetchArticles();
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Could not delete article.',
        variant: 'destructive',
      });
    }
  };

  if (!canAccessStock) {
    return (
      <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-4 max-w-xl mx-auto mt-8">
        <div className="w-14 h-14 rounded-2xl bg-red-50 text-[#7E153A] flex items-center justify-center mx-auto">
          <ShieldAlert size={28} />
        </div>
        <h2 className="text-xl font-black text-gray-900">
          Stock Access Not Enabled
        </h2>
        <p className="text-sm text-gray-500 leading-relaxed">
          Your tailoring unit (<strong>{actor.unit?.name}</strong>) currently
          only has stitching access. If you have your own fabric stock to sell,
          ask the Super Admin to enable <strong>Stock Access</strong> for your
          unit from Tailoring Units.
        </p>
        <Link href="/admin/dashboard">
          <Button variant="outline" className="rounded-xl text-xs font-bold">
            Return to Unit Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-red-50 text-[#7E153A]">
              <Boxes size={22} />
            </span>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
              {actor.isSuperAdmin
                ? 'In-House Stock & Unit Approval Studio'
                : `${actor.unit?.name} — Fabric Stock Submissions`}
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {actor.isSuperAdmin
              ? 'Manage HQ unstitched fabrics, and review & publish fabric stock submitted by partner tailoring units.'
              : 'Upload photos & details of your unit’s fabric stock. Super Admin will review and publish approved articles to the live storefront.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/stock" target="_blank">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl border-gray-200 text-xs font-bold gap-1.5"
            >
              <ExternalLink size={14} /> Preview Storefront
            </Button>
          </Link>
          <Button
            onClick={handleOpenAddModal}
            className="bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl text-xs font-bold shadow-md shadow-[#7E153A]/20 gap-1.5 px-4 h-10 cursor-pointer"
          >
            <Plus size={16} />{' '}
            {actor.isSuperAdmin ? 'Add Stock Article' : 'Submit Unit Stock'}
          </Button>
        </div>
      </div>

      {/* Approval Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: `All (${stats.totalArticles})` },
          {
            key: 'pending',
            label: `Pending Approval (${stats.pendingApprovalCount})`,
          },
          { key: 'approved', label: 'Published Live' },
          { key: 'rejected', label: 'Rejected' },
        ].map((tab) => {
          const active = approvalFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setApprovalFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                active
                  ? 'bg-[#7E153A] !text-white border-[#7E153A] shadow-xs'
                  : tab.key === 'pending' && stats.pendingApprovalCount > 0
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-1">
          <span className="text-[11px] uppercase font-bold text-gray-400 tracking-wider">
            Total Articles
          </span>
          <p className="text-2xl font-black text-gray-900">
            {stats.totalArticles}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">
            Curated unstitched suits
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-1">
          <span className="text-[11px] uppercase font-bold text-emerald-600 tracking-wider">
            Active In Stock
          </span>
          <p className="text-2xl font-black text-emerald-700">
            {stats.inStockCount}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">
            Ready for customer ordering
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-1">
          <span className="text-[11px] uppercase font-bold text-amber-600 tracking-wider">
            Low Stock Alert
          </span>
          <p className="text-2xl font-black text-amber-700">
            {stats.lowStockCount}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">
            3 or fewer units remaining
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs space-y-1">
          <span className="text-[11px] uppercase font-bold text-[#7E153A] tracking-wider">
            Total Inventory Value
          </span>
          <p className="text-2xl font-black font-mono text-[#7E153A]">
            PKR {Math.round(stats.totalValuation).toLocaleString()}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">
            Retail stock valuation
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search article name, brand, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 text-xs rounded-xl bg-gray-50/50 border-gray-200"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Gender Filter */}
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-700 font-medium"
          >
            <option value="all">All Genders</option>
            <option value="female">Women's Collection</option>
            <option value="male">Men's Collection</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-700 font-medium"
          >
            {ALL_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Fabric Filter */}
          <select
            value={fabricFilter}
            onChange={(e) => setFabricFilter(e.target.value)}
            className="h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-700 font-medium capitalize"
          >
            <option value="all">All Fabrics</option>
            {FABRIC_TYPES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          {/* Stock Filter */}
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-700 font-medium"
          >
            <option value="all">All Status</option>
            <option value="true">In Stock Only</option>
            <option value="false">Out of Stock / Inactive</option>
          </select>

          <Button
            type="button"
            onClick={fetchArticles}
            variant="outline"
            size="sm"
            className="h-10 px-3 rounded-xl border-gray-200 text-gray-600 hover:text-gray-900"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </Button>
        </div>
      </div>

      {/* Stock Articles Grid / Table */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#7E153A] mb-3" />
          <p className="text-sm font-bold text-gray-700">
            Loading In-House Inventory...
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-16 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-50 text-[#7E153A] flex items-center justify-center mx-auto">
            <Package size={28} />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-gray-900">
              No Stock Articles Found
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              Start building your in-house catalog by uploading your first
              article with photos and tailoring prices.
            </p>
          </div>
          <Button
            onClick={handleOpenAddModal}
            className="bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl text-xs font-bold"
          >
            <Plus size={15} className="mr-1.5" /> Add First Article
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((item) => {
            const images = Array.isArray(item.images)
              ? (item.images as string[])
              : [];
            const coverImage =
              images[0] || '/images/home/collection-fabric.jpg';
            const price = Number(item.priceOriginal || 0);
            const meta = item.parseMetadata || {};
            const qty = meta.stockQuantity ?? 0;
            const isAvailable =
              item.isActive && meta.inStock !== false && qty > 0;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                {/* Image Preview with Hover Shift */}
                <div className="relative aspect-3/4 bg-gray-100 overflow-hidden">
                  <img
                    src={coverImage}
                    alt={item.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                    <span className="bg-black/60 backdrop-blur-xs text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {meta.gender || 'Women'}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                        item.approvalStatus === 'pending'
                          ? 'bg-amber-500 text-white'
                          : item.approvalStatus === 'rejected'
                            ? 'bg-red-700 text-white'
                            : isAvailable
                              ? 'bg-emerald-600 text-white'
                              : 'bg-red-600 text-white'
                      }`}
                    >
                      {item.approvalStatus === 'pending'
                        ? 'Pending Approval'
                        : item.approvalStatus === 'rejected'
                          ? 'Rejected'
                          : isAvailable
                            ? `${qty} in stock`
                            : 'Out of stock'}
                    </span>
                  </div>

                  {/* Cover Badge & Photos count */}
                  <div className="absolute bottom-2.5 left-2.5 bg-amber-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs uppercase tracking-wider">
                    <Star size={9} fill="currentColor" /> Cover
                  </div>
                  <div className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Layers size={10} /> {images.length} Photos
                  </div>
                </div>

                {/* Article Info */}
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-gray-400 font-bold uppercase tracking-wider">
                      <span>{item.brand}</span>
                      <span className="text-[#7E153A] font-semibold capitalize">
                        {item.fabricType}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-sm text-gray-900 line-clamp-2 mt-1 leading-snug">
                      {item.name}
                    </h3>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-[10px] font-bold bg-[#FAF0F2] text-[#7E153A] px-2 py-0.5 rounded-md border border-[#7E153A]/20">
                        {meta.gender === 'male' ? 'Men' : 'Women'} ·{' '}
                        {ALL_CATEGORIES.find(
                          (c) =>
                            c.key === (meta.garmentSubtype || item.garmentType)
                        )?.label ||
                          meta.garmentSubtype?.replace('_', ' ') ||
                          item.garmentType}
                      </span>
                      <span className="text-[10px] text-gray-500 font-medium">
                        {meta.piecesCount || '3-Piece'}
                      </span>
                    </div>

                    {/* Source Unit Badge */}
                    <div className="mt-2">
                      {item.unit ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                          <Building2 size={10} /> Unit: {item.unit.name}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                          HQ Stock
                        </span>
                      )}
                    </div>

                    {/* Super Admin Approval Controls for Unit Submissions */}
                    {actor.isSuperAdmin &&
                      item.approvalStatus === 'pending' && (
                        <div className="mt-3 pt-2.5 border-t border-amber-100 flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={reviewingId === item.id}
                            onClick={() =>
                              handleReviewArticle(item.id, item.name, 'approve')
                            }
                            className="flex-1 h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                          >
                            {reviewingId === item.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <>
                                <CheckCircle2 size={12} className="mr-1" />
                                Approve & Publish
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={reviewingId === item.id}
                            onClick={() =>
                              handleReviewArticle(item.id, item.name, 'reject')
                            }
                            className="h-8 px-2.5 text-[11px] font-bold rounded-lg text-red-600 border-red-200 hover:bg-red-50 cursor-pointer"
                          >
                            <XCircle size={12} className="mr-1" /> Reject
                          </Button>
                        </div>
                      )}

                    {!actor.isSuperAdmin &&
                      item.approvalStatus === 'pending' && (
                        <div className="mt-2.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-800 flex items-center gap-1.5 font-semibold">
                          <Clock size={12} className="shrink-0" /> Waiting for
                          Super Admin to publish live
                        </div>
                      )}
                  </div>

                  {/* Price & Actions */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">
                        Fabric Price
                      </span>
                      <span className="text-sm font-black font-mono text-[#7E153A]">
                        PKR {price.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link href={`/stock/${item.id}`} target="_blank">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0 rounded-lg text-gray-600 hover:text-[#7E153A] cursor-pointer"
                          title="Preview on Customer Storefront"
                        >
                          <ExternalLink size={13} />
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        onClick={() => handleOpenEditModal(item)}
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-lg text-gray-600 hover:text-gray-900 cursor-pointer"
                        title="Edit Article & Reorder Photos"
                      >
                        <Edit2 size={13} />
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handleDeleteArticle(item.id, item.name)}
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-lg text-red-600 hover:bg-red-50 border-red-100 cursor-pointer"
                        title="Remove Article"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Article Slide-over Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in-50 duration-200">
          <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-gray-100 flex items-center justify-between bg-stone-50/50">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-red-50 text-[#7E153A]">
                  <Boxes size={20} />
                </span>
                <div>
                  <h2 className="text-lg font-black text-gray-900 leading-tight">
                    {editingProduct
                      ? 'Edit Stock Article & Photos'
                      : 'Add New Article to In-House Stock'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    Upload photos, arrange cover picture, and specify Pakistani
                    tailoring details.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body Form */}
            <form
              onSubmit={handleSubmitArticle}
              className="p-6 overflow-y-auto space-y-6 flex-1 text-xs"
            >
              {/* Image Reordering Studio */}
              <div className="bg-stone-50/70 p-5 rounded-3xl border border-stone-200">
                <DragDropImageUploader
                  images={formImages}
                  onChange={setFormImages}
                  maxImages={10}
                />
              </div>

              {/* Basic Article Information */}
              <div className="space-y-4">
                <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-2">
                  1. Article Identification & Brand
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      Article Name / Title{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Khaadi Embroidered 3-Piece Lawn"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="h-10 text-xs rounded-xl"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      Brand / Studio Label{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Sui Dhagaa Studio, Sapphire, J."
                      value={formBrand}
                      onChange={(e) => setFormBrand(e.target.value)}
                      className="h-10 text-xs rounded-xl"
                      required
                    />
                  </div>
                </div>

                {/* Target Gender & Garment Category */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-gray-700">
                      Target Gender & Collection{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => handleSelectGender('female')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          formGender === 'female'
                            ? 'bg-[#7E153A] text-white shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Women's Collection
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectGender('male')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          formGender === 'male'
                            ? 'bg-[#7E153A] text-white shadow-xs'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Men's Collection
                      </button>
                    </div>
                  </div>

                  {/* Garment Category Selection Cards */}
                  <div>
                    <label className="font-bold text-gray-700 block mb-2">
                      Select Garment Category{' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(formGender === 'male'
                        ? MEN_GARMENTS
                        : WOMEN_GARMENTS
                      ).map((preset) => {
                        const isSelected = formGarmentSubtype === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => handleSelectCategory(preset)}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                              isSelected
                                ? 'border-[#7E153A] bg-red-50/60 ring-2 ring-[#7E153A]/20 shadow-xs'
                                : 'border-gray-200 hover:border-gray-300 bg-white'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span
                                  className={`text-xs font-extrabold ${
                                    isSelected
                                      ? 'text-[#7E153A]'
                                      : 'text-gray-900'
                                  }`}
                                >
                                  {preset.label}
                                </span>
                                {isSelected && (
                                  <CheckCircle2
                                    size={13}
                                    className="text-[#7E153A]"
                                  />
                                )}
                              </div>
                              <p className="text-[10px] text-gray-500 line-clamp-1 mt-0.5">
                                {preset.sublabel}
                              </p>
                            </div>
                            <span className="text-[9px] font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full w-fit">
                              {preset.defaultPieces}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fabric Weave Dropdown */}
                  <div className="space-y-1.5 pt-1">
                    <label className="font-bold text-gray-700">
                      Fabric Weave Type
                    </label>
                    <select
                      value={formFabricType}
                      onChange={(e) => setFormFabricType(e.target.value)}
                      className="w-full h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-800 capitalize"
                    >
                      {FABRIC_TYPES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Inventory & Pricing */}
              <div className="space-y-4">
                <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-2">
                  2. Pricing & Stock Units
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      Fabric Retail Price (PKR){' '}
                      <span className="text-[#7E153A]">*</span>
                    </label>
                    <Input
                      type="number"
                      placeholder="e.g. 4500"
                      value={formPrice}
                      onChange={(e) =>
                        setFormPrice(
                          e.target.value ? Number(e.target.value) : ''
                        )
                      }
                      className="h-10 text-xs rounded-xl font-mono font-bold"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      Pieces Included
                    </label>
                    <select
                      value={formPiecesCount}
                      onChange={(e) => setFormPiecesCount(e.target.value)}
                      className="w-full h-10 px-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-800"
                    >
                      <option value="3 Piece">3 Piece Suit</option>
                      <option value="2 Piece">2 Piece Suit</option>
                      <option value="1 Piece">1 Piece (Shirt Only)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      Available Stock Quantity
                    </label>
                    <Input
                      type="number"
                      placeholder="e.g. 10"
                      value={formStockQty}
                      onChange={(e) =>
                        setFormStockQty(
                          Math.max(0, parseInt(e.target.value) || 0)
                        )
                      }
                      className="h-10 text-xs rounded-xl font-mono font-bold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      SKU / Article Code
                    </label>
                    <Input
                      placeholder="e.g. SD-L26-001"
                      value={formSku}
                      onChange={(e) => setFormSku(e.target.value)}
                      className="h-10 text-xs rounded-xl font-mono uppercase"
                    />
                  </div>
                </div>

                {/* Per-Stock Stitching Prices (Default vs Customize) */}
                {(() => {
                  const previewTiers = getStitchingTiers(
                    formGender === 'male' ? 'male' : 'female',
                    formGarmentSubtype
                  );
                  const defBasic =
                    previewTiers.find((t) => t.key === 'basic')?.price ?? 0;
                  const defStd =
                    previewTiers.find((t) => t.key === 'standard')?.price ?? 0;
                  const defLux =
                    previewTiers.find((t) => t.key === 'luxury')?.price ?? 0;

                  return (
                    <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className="font-bold text-gray-800 block">
                            Stitching Prices for This Stock
                          </label>
                          <p className="text-[11px] text-gray-500">
                            Use category defaults or customize Basic, Standard
                            &amp; Luxury rates for this article only.
                          </p>
                        </div>
                        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 gap-1">
                          <button
                            type="button"
                            onClick={() => setFormStitchingPriceMode('default')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              formStitchingPriceMode === 'default'
                                ? 'bg-[#7E153A] text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            Default
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (formCustomBasic === '')
                                setFormCustomBasic(defBasic);
                              if (formCustomStandard === '')
                                setFormCustomStandard(defStd);
                              if (formCustomLuxury === '')
                                setFormCustomLuxury(defLux);
                              setFormStitchingPriceMode('custom');
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              formStitchingPriceMode === 'custom'
                                ? 'bg-[#7E153A] text-white'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            Customize
                          </button>
                        </div>
                      </div>

                      {formStitchingPriceMode === 'default' ? (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-700 bg-white border border-gray-200/80 rounded-xl px-3.5 py-2.5">
                          <span className="font-semibold text-gray-500">
                            Default Rates:
                          </span>
                          <span className="font-mono font-bold">
                            Basic PKR {defBasic.toLocaleString()}
                          </span>
                          <span className="text-gray-300">·</span>
                          <span className="font-mono font-bold">
                            Standard PKR {defStd.toLocaleString()}
                          </span>
                          <span className="text-gray-300">·</span>
                          <span className="font-mono font-bold">
                            Luxury PKR {defLux.toLocaleString()}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-gray-700">
                                Basic Stitching (PKR) *
                              </label>
                              <Input
                                type="number"
                                min={0}
                                value={formCustomBasic}
                                onChange={(e) =>
                                  setFormCustomBasic(
                                    e.target.value === ''
                                      ? ''
                                      : Math.max(0, Number(e.target.value))
                                  )
                                }
                                className="h-9 text-xs rounded-xl font-mono font-bold bg-white"
                                required
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-gray-700">
                                Standard Stitching (PKR) *
                              </label>
                              <Input
                                type="number"
                                min={0}
                                value={formCustomStandard}
                                onChange={(e) =>
                                  setFormCustomStandard(
                                    e.target.value === ''
                                      ? ''
                                      : Math.max(0, Number(e.target.value))
                                  )
                                }
                                className="h-9 text-xs rounded-xl font-mono font-bold bg-white"
                                required
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-gray-700">
                                Luxury Designer (PKR) *
                              </label>
                              <Input
                                type="number"
                                min={0}
                                value={formCustomLuxury}
                                onChange={(e) =>
                                  setFormCustomLuxury(
                                    e.target.value === ''
                                      ? ''
                                      : Math.max(0, Number(e.target.value))
                                  )
                                }
                                className="h-9 text-xs rounded-xl font-mono font-bold bg-white"
                                required
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#7E153A] font-medium">
                            These custom stitching prices will show only for
                            this specific stock item.
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Color Tags */}
                <div className="space-y-2">
                  <label className="font-bold text-gray-700 block">
                    Color Palette Tags
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {formColorTags.map((tag) => (
                      <span
                        key={tag}
                        className="bg-red-50 text-[#7E153A] border border-red-100 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveColor(tag)}
                          className="hover:text-red-800 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <div className="flex items-center gap-1.5">
                      <Input
                        placeholder="Add color (e.g. Pastel Green)"
                        value={colorInput}
                        onChange={(e) => setColorInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddColor();
                          }
                        }}
                        className="h-8 w-44 text-xs rounded-xl"
                      />
                      <Button
                        type="button"
                        onClick={handleAddColor}
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs rounded-xl border-gray-200"
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fabric Specifications */}
              <div className="space-y-4">
                <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-2">
                  3. Fabric Cuts & Specification Breakdown
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      {formGarmentSubtype === 'frock_maxi'
                        ? 'Frock / Flare Fabric Cut'
                        : formGarmentSubtype === 'waistcoat'
                          ? 'Outer Waistcoat Fabric Cut'
                          : formGarmentSubtype === 'pant_coat'
                            ? 'Coat & Suit Fabric Cut'
                            : formGarmentSubtype === 'kameez_only'
                              ? 'Shirt / Kurti Cut'
                              : formGarmentSubtype === 'trouser_only'
                                ? 'Trouser Cut'
                                : 'Shirt / Kameez Cut'}
                    </label>
                    <Input
                      placeholder={
                        formGarmentSubtype === 'waistcoat'
                          ? 'e.g. Jamawar / Tropical Wool 1.5 Meters'
                          : formGarmentSubtype === 'pant_coat'
                            ? 'e.g. Fine Tropical Wool 3.5 Meters'
                            : 'e.g. Embroidered Lawn 3.0 Meters'
                      }
                      value={formShirtFabric}
                      onChange={(e) => setFormShirtFabric(e.target.value)}
                      className="h-10 text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      {formGarmentSubtype === 'waistcoat' ||
                      formGarmentSubtype === 'pant_coat'
                        ? 'Inner Lining Fabric'
                        : formGarmentSubtype === 'frock_maxi'
                          ? 'Dupatta / Flare Accents'
                          : 'Dupatta / Sadri Cut'}
                    </label>
                    <Input
                      placeholder={
                        formGarmentSubtype === 'waistcoat' ||
                        formGarmentSubtype === 'pant_coat'
                          ? 'e.g. Silk / Viscose Lining 1.5 Meters'
                          : 'e.g. Printed Chiffon 2.5 Meters'
                      }
                      value={formDupattaFabric}
                      onChange={(e) => setFormDupattaFabric(e.target.value)}
                      className="h-10 text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-gray-700">
                      {formGarmentSubtype === 'pant_coat'
                        ? 'Trouser Cut / Details'
                        : 'Trouser / Bottom Cut'}
                    </label>
                    <Input
                      placeholder="e.g. Dyed Cambric Cotton 2.5 Meters"
                      value={formTrouserFabric}
                      onChange={(e) => setFormTrouserFabric(e.target.value)}
                      className="h-10 text-xs rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-gray-700">
                    Description & Care Instructions
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Article highlights, texture description, shrink before wash guidelines..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full p-3 text-xs bg-white border border-gray-200 rounded-xl text-gray-800"
                  />
                </div>
              </div>

              {/* Availability Switch */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 border border-gray-100">
                <div>
                  <h4 className="font-extrabold text-gray-900 text-xs">
                    Visible on Customer Storefront
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    When active, customers can discover this article and order
                    bespoke tailoring.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formInStock}
                    onChange={(e) => setFormInStock(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#7E153A]"></div>
                </label>
              </div>

              {/* Modal Footer Actions */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border-gray-200 text-xs font-bold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl text-xs font-bold shadow-md shadow-[#7E153A]/20 px-6 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Saving to Database...
                    </>
                  ) : editingProduct ? (
                    actor.isSuperAdmin ? (
                      'Update Article & Photos'
                    ) : (
                      'Save & Re-submit for Approval'
                    )
                  ) : actor.isSuperAdmin ? (
                    'Upload & Publish to Stock'
                  ) : (
                    'Submit for Super Admin Approval'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminStockPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-3xl border border-gray-100 p-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#7E153A] mb-3" />
          <p className="text-sm font-bold text-gray-700">
            Loading Stock Studio...
          </p>
        </div>
      }
    >
      <AdminStockContent />
    </Suspense>
  );
}
