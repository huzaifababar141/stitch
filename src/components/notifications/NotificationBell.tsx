'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Loader2, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface NotificationMetadata {
  href?: string;
  orderNumber?: string;
  status?: string;
}

interface NotificationItem {
  id: string;
  orderId?: string | null;
  channel: string;
  status: string;
  templateKey?: string | null;
  subject?: string | null;
  body: string;
  metadata?: NotificationMetadata | null;
  readAt?: string | null;
  createdAt: string;
}

interface NotificationBellProps {
  portal: 'admin' | 'customer';
  onOpen?: () => void;
}

function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(isoDate).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

function normalizeRealtimeRow(row: Record<string, any>): NotificationItem {
  return {
    id: String(row.id),
    orderId: row.orderId ?? row.order_id ?? null,
    channel: String(row.channel || 'in_app'),
    status: String(row.status || 'sent'),
    templateKey: row.templateKey ?? row.template_key ?? null,
    subject: row.subject ?? 'Notification',
    body: String(row.body || ''),
    metadata:
      row.metadata && typeof row.metadata === 'object'
        ? (row.metadata as NotificationMetadata)
        : null,
    readAt: row.readAt ?? row.read_at ?? null,
    createdAt: String(
      row.createdAt ?? row.created_at ?? new Date().toISOString()
    ),
  };
}

export function NotificationBell({ portal, onOpen }: NotificationBellProps) {
  const router = useRouter();
  const { user, supabase } = useAuth();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const fetchNotifications = useCallback(
    async (showLoader = false) => {
      if (!user?.id) return;
      if (showLoader) setLoading(true);
      try {
        const res = await fetch('/api/notifications?limit=20', {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = await res.json();
        const data = json.data || {};
        if (Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
        }
        if (typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        // Non-blocking UI poll
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [user?.id]
  );

  const fetchUnreadCount = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch('/api/notifications/unread-count', {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = await res.json();
      const count = json.data?.count;
      if (typeof count === 'number') {
        setUnreadCount((prev) => {
          if (count > prev && openRef.current) {
            void fetchNotifications(false);
          }
          return count;
        });
      }
    } catch {
      // Ignore background poll error
    }
  }, [user?.id, fetchNotifications]);

  // Initial load & window focus refresh
  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    void fetchNotifications(false);

    const handleFocus = () => {
      void fetchNotifications(false);
    };
    window.addEventListener('focus', handleFocus);
    const timer = setInterval(() => {
      void fetchUnreadCount();
    }, 30000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(timer);
    };
  }, [user?.id, fetchNotifications, fetchUnreadCount]);

  // Supabase Realtime listener for instant in-app notifications
  useEffect(() => {
    if (!user?.id || !supabase) return;

    const channel = supabase
      .channel(`in-app-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload: { new?: Record<string, any> }) => {
          if (!payload.new) return;
          const item = normalizeRealtimeRow(payload.new);
          if (item.channel !== 'in_app') return;

          let inserted = false;
          setNotifications((prev) => {
            if (prev.some((n) => n.id === item.id)) return prev;
            inserted = true;
            return [item, ...prev].slice(0, 20);
          });

          if (inserted && item.status !== 'read') {
            setUnreadCount((prev) => prev + 1);
            toast({
              title: item.subject || 'New Notification',
              description: item.body,
            });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, supabase, toast]);

  // Close popover on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      onOpen?.();
      void fetchNotifications(notifications.length === 0);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, status: 'read', readAt: n.readAt || nowIso }))
    );
    setUnreadCount(0);

    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
    } catch {
      void fetchNotifications(false);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    const isUnread = item.status !== 'read' && !item.readAt;
    if (isUnread) {
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, status: 'read', readAt: nowIso } : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      void fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: [item.id] }),
      }).catch(() => {});
    }

    setOpen(false);

    const targetHref =
      item.metadata?.href ||
      (item.orderId
        ? portal === 'admin'
          ? `/admin/orders/${item.orderId}`
          : `/orders/${item.orderId}`
        : null);

    if (targetHref) {
      router.push(targetHref);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="relative p-2 text-gray-500 hover:text-[#7E153A] hover:bg-red-50 rounded-xl transition-all cursor-pointer"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#7E153A] text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 top-16 bg-black/20 backdrop-blur-[1px] z-40 sm:hidden"
          />
          <div className="fixed inset-x-3 top-[4.5rem] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-96 sm:max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-gray-200/80 shadow-2xl sm:shadow-xl z-50 overflow-hidden flex flex-col max-h-[min(70dvh,460px)] sm:max-h-none">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2 bg-gray-50/70 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold text-gray-900">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-50 text-[#7E153A] border border-red-100 whitespace-nowrap">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={markingAll}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7E153A] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCheck size={13} />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="sm:hidden p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 transition-colors cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 sm:max-h-[380px] overflow-y-auto overscroll-contain divide-y divide-gray-100">
              {loading ? (
                <div className="py-10 flex flex-col items-center justify-center text-gray-400 gap-2">
                  <Loader2 size={20} className="animate-spin text-[#7E153A]" />
                  <span className="text-xs font-medium">
                    Loading notifications...
                  </span>
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
                    <Bell size={18} />
                  </div>
                  <p className="text-xs font-semibold text-gray-700">
                    You&apos;re all caught up
                  </p>
                  <p className="text-[11px] text-gray-400">
                    Order alerts and status updates will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const isUnread = item.status !== 'read' && !item.readAt;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-start gap-3 cursor-pointer ${
                        isUnread ? 'bg-red-50/25' : 'bg-white'
                      }`}
                    >
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          isUnread ? 'bg-[#7E153A]' : 'bg-transparent'
                        }`}
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-xs leading-snug break-words ${
                              isUnread
                                ? 'font-bold text-gray-900'
                                : 'font-semibold text-gray-700'
                            }`}
                          >
                            {item.subject || 'Order Update'}
                          </p>
                          <span className="text-[10px] text-gray-400 whitespace-nowrap shrink-0">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed break-words">
                          {item.body}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
