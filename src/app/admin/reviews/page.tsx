'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  Star,
  Search,
  MessageSquare,
  Building2,
  Scissors,
  ExternalLink,
  Award,
  Ruler,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/admin/empty-state';
import { Pagination } from '@/components/admin/pagination';
import { useAdminActor } from '@/components/admin/AdminActorContext';
import { useUnits } from '@/hooks/admin/use-units';
import { api } from '@/lib/api-client';
import { formatDate, fullName } from '@/lib/admin/format';
import { formatGarmentDisplay } from '@/lib/utils/order-display';
import type { AdminReviewsResponse } from '@/lib/admin/types';

const LIMIT = 12;

function StarRow({
  rating,
  size = 14,
}: {
  rating: number | null;
  size?: number;
}) {
  const val = rating ?? 0;
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={
            i < val ? 'text-amber-500 fill-amber-400' : 'text-gray-200'
          }
        />
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const actor = useAdminActor();
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState('');
  const [unitId, setUnitId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const { data: units } = useUnits(actor.isSuperAdmin);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', String(LIMIT));
  if (rating) queryParams.set('rating', rating);
  if (search) queryParams.set('search', search);
  if (actor.isSuperAdmin && unitId) queryParams.set('unitId', unitId);

  const { data, isLoading, isError, isPlaceholderData } = useQuery({
    queryKey: [
      'admin',
      'reviews',
      {
        page,
        rating,
        search,
        unitId: actor.isSuperAdmin ? unitId : actor.unit?.id,
      },
    ],
    queryFn: () =>
      api.get<AdminReviewsResponse>(
        `/api/admin/reviews?${queryParams.toString()}`
      ),
    placeholderData: keepPreviousData,
  });

  const reviews = data?.reviews ?? [];
  const stats = data?.stats ?? {
    totalReviews: 0,
    avgOverall: 0,
    avgFit: 0,
    fiveStarCount: 0,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-gray-900 tracking-tight">
          {actor.isSuperAdmin
            ? 'Customer Reviews & Ratings'
            : `Unit Reviews — ${actor.unit?.name ?? 'My Unit'}`}
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          {actor.isSuperAdmin
            ? 'Verified tailoring reviews submitted by customers across all units.'
            : 'Verified customer ratings and fitting feedback for orders stitched by your unit.'}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">
              Total Reviews
            </span>
            <MessageSquare className="h-4 w-4 text-[#7E153A]" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900">
            {stats.totalReviews}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">
              Avg Overall Rating
            </span>
            <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900">
              {stats.totalReviews > 0 ? stats.avgOverall.toFixed(1) : '—'}
            </span>
            {stats.totalReviews > 0 && (
              <span className="text-xs text-gray-400">/ 5.0</span>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">
              Avg Fit &amp; Accuracy
            </span>
            <Ruler className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900">
              {stats.totalReviews > 0 ? stats.avgFit.toFixed(1) : '—'}
            </span>
            {stats.totalReviews > 0 && (
              <span className="text-xs text-gray-400">/ 5.0</span>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">
              5-Star Reviews
            </span>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-gray-900">
              {stats.fiveStarCount}
            </span>
            {stats.totalReviews > 0 && (
              <span className="text-xs text-emerald-600 font-semibold">
                ({Math.round((stats.fiveStarCount / stats.totalReviews) * 100)}
                %)
              </span>
            )}
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by order #, customer name, or review text..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>

        {actor.isSuperAdmin && (
          <div className="sm:w-56">
            <Select
              value={unitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All units</option>
              {(units ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.city})
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="sm:w-44">
          <Select
            value={rating}
            onChange={(e) => {
              setRating(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </Select>
        </div>
      </div>

      {/* Reviews List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-6">
          <EmptyState
            icon={Star}
            title="Couldn't load reviews"
            description="Something went wrong fetching customer reviews. Please retry."
          />
        </Card>
      ) : reviews.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Star}
            title="No reviews found"
            description={
              search || rating || unitId
                ? 'Try adjusting your search or rating filters.'
                : 'Customer reviews will appear here once dispatched orders are rated.'
            }
          />
        </Card>
      ) : (
        <>
          <div
            className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${
              isPlaceholderData ? 'opacity-60 transition-opacity' : ''
            }`}
          >
            {reviews.map((rev) => {
              const styleSnap = (rev.order.styleSnapshot || {}) as Record<
                string,
                unknown
              >;
              const garmentLabel = formatGarmentDisplay(
                styleSnap.waistcoatStyle === 'sherwani'
                  ? 'sherwani'
                  : styleSnap.garmentSubtype,
                rev.order.garmentType,
                styleSnap.gender
              );

              return (
                <Card
                  key={rev.id}
                  className="hover:border-[#7E153A]/30 transition-colors"
                >
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    {/* Top row: Customer + Order link */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">
                          {fullName(
                            rev.customer.firstName,
                            rev.customer.lastName
                          )}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {garmentLabel} · {formatDate(rev.createdAt)}
                        </p>
                      </div>
                      <Link
                        href={`/admin/orders/${rev.order.id}`}
                        className="shrink-0 inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-mono font-bold text-[#7E153A] hover:bg-[#7E153A] hover:text-white transition-colors"
                      >
                        {rev.order.orderNumber}
                        <ExternalLink size={11} />
                      </Link>
                    </div>

                    {/* Ratings */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="text-gray-500 font-medium">
                          Overall:
                        </span>
                        <StarRow rating={rev.overallRating} />
                        <span className="font-bold text-gray-900">
                          {rev.overallRating ?? '—'}/5
                        </span>
                      </div>
                      {rev.fitRating != null && (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-gray-500 font-medium">
                            Fit:
                          </span>
                          <StarRow rating={rev.fitRating} />
                          <span className="font-bold text-gray-900">
                            {rev.fitRating}/5
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Comment */}
                    {rev.comment ? (
                      <p className="rounded-lg bg-gray-50 border border-gray-100 px-3 py-2.5 text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    ) : (
                      <p className="text-xs italic text-gray-400">
                        No written comment provided.
                      </p>
                    )}

                    {/* Attribution chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {rev.order.assignedUnit && (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-[11px]"
                        >
                          <Building2 className="h-3 w-3 text-[#7E153A]" />
                          {rev.order.assignedUnit.name}
                        </Badge>
                      )}
                      {rev.order.assignedTailor && (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-[11px]"
                        >
                          <Scissors className="h-3 w-3 text-gray-500" />
                          {fullName(
                            rev.order.assignedTailor.firstName,
                            rev.order.assignedTailor.lastName
                          )}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {data?.pagination && data.pagination.totalPages > 1 && (
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              total={data.pagination.total}
              onPage={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
