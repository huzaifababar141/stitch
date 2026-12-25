'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { toast } from '@/hooks/use-toast';
import { adminKeys } from './keys';
import type { OrderDetail, OrdersListResponse } from '@/lib/admin/types';

export interface OrderFilters {
  page: number;
  limit: number;
  status?: string;
  search?: string;
  unitId?: string;
  date?: string;
}

function ordersUrl(f: OrderFilters) {
  const p = new URLSearchParams();
  p.set('page', String(f.page));
  p.set('limit', String(f.limit));
  if (f.status) p.set('status', f.status);
  if (f.search) p.set('search', f.search);
  if (f.unitId) p.set('unitId', f.unitId);
  if (f.date) p.set('date', f.date);
  return `/api/admin/orders?${p.toString()}`;
}

export function useOrders(filters: OrderFilters) {
  return useQuery({
    queryKey: adminKeys.orders(filters),
    queryFn: () => api.get<OrdersListResponse>(ordersUrl(filters)),
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: adminKeys.order(id),
    queryFn: () => api.get<OrderDetail>(`/api/admin/orders/${id}`),
    enabled: !!id,
  });
}

function invalidateOrder(qc: ReturnType<typeof useQueryClient>, id: string) {
  qc.invalidateQueries({ queryKey: adminKeys.order(id) });
  qc.invalidateQueries({ queryKey: adminKeys.ordersAll });
}

export function useAssignUnit(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      unitId,
      reason,
      suitIndex,
    }: {
      unitId: string;
      reason?: string;
      suitIndex?: number;
    }) =>
      api.patch(`/api/admin/orders/${orderId}/assign-unit`, {
        unitId,
        reason,
        suitIndex,
      }),
    onSuccess: async (_data, vars) => {
      invalidateOrder(qc, orderId);
      qc.removeQueries({ queryKey: adminKeys.tailorsAll });
      await Promise.all([
        qc.invalidateQueries({ queryKey: adminKeys.unitsAll }),
        qc.invalidateQueries({ queryKey: adminKeys.dashboard }),
      ]);
      toast({
        title: vars.suitIndex
          ? `Suit #${vars.suitIndex} assigned to tailoring unit`
          : 'Order assigned to tailoring unit',
        variant: 'success',
      });
    },
    onError: (e: Error) =>
      toast({
        title: 'Could not assign unit',
        description: e.message,
        variant: 'destructive',
      }),
  });
}

export function useAssignTailor(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      payload: string | { tailorId: string; suitIndex?: number }
    ) => {
      const body =
        typeof payload === 'string'
          ? { tailorId: payload }
          : { tailorId: payload.tailorId, suitIndex: payload.suitIndex };
      return api.patch(`/api/admin/orders/${orderId}/assign`, body);
    },
    onSuccess: async (_data, vars) => {
      invalidateOrder(qc, orderId);
      // Clear cached tailor list so navigating back to /admin/tailors always fetches fresh assigned suits
      qc.removeQueries({ queryKey: adminKeys.tailorsAll });
      await qc.invalidateQueries({ queryKey: adminKeys.dashboard });
      const suitIndex = typeof vars === 'string' ? undefined : vars.suitIndex;
      toast({
        title: suitIndex
          ? `Tailor assigned to Suit #${suitIndex}`
          : 'Tailor assigned',
        variant: 'success',
      });
    },
    onError: (e: Error) =>
      toast({
        title: 'Could not assign tailor',
        description: e.message,
        variant: 'destructive',
      }),
  });
}

export function useOverrideStatus(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: string) =>
      api.patch(`/api/admin/orders/${orderId}/status`, { status }),
    onSuccess: () => {
      invalidateOrder(qc, orderId);
      toast({ title: 'Status updated', variant: 'success' });
    },
    onError: (e: Error) =>
      toast({
        title: 'Could not update status',
        description: e.message,
        variant: 'destructive',
      }),
  });
}

export function useAddNote(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (note: string) =>
      api.patch(`/api/admin/orders/${orderId}/notes`, { note }),
    onSuccess: () => {
      invalidateOrder(qc, orderId);
      toast({ title: 'Note added', variant: 'success' });
    },
    onError: (e: Error) =>
      toast({
        title: 'Could not add note',
        description: e.message,
        variant: 'destructive',
      }),
  });
}

export function useSetPriority(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (priorityLevel: number) =>
      api.patch(`/api/admin/orders/${orderId}/priority`, { priorityLevel }),
    onSuccess: () => {
      invalidateOrder(qc, orderId);
      toast({ title: 'Priority updated', variant: 'success' });
    },
    onError: (e: Error) =>
      toast({
        title: 'Could not update priority',
        description: e.message,
        variant: 'destructive',
      }),
  });
}

export function useCancelOrder(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) =>
      api.patch(`/api/admin/orders/${orderId}/cancel`, { reason }),
    onSuccess: () => {
      invalidateOrder(qc, orderId);
      toast({ title: 'Order cancelled', variant: 'success' });
    },
    onError: (e: Error) =>
      toast({
        title: 'Could not cancel order',
        description: e.message,
        variant: 'destructive',
      }),
  });
}
