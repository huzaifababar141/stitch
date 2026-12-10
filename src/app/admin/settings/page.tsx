'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAdminActor } from '@/components/admin/AdminActorContext';

interface EmailAuditLog {
  id: string;
  templateKey: string | null;
  subject: string | null;
  status: string;
  sentAt: string | null;
  failedAt: string | null;
  failureReason: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
}

interface EmailHealthPayload {
  configured: boolean;
  senderEmail: string;
  supportEmail: string;
  adminAlertEmail: string;
  siteUrl: string;
  recentLogs: EmailAuditLog[];
}

export default function SystemSettingsPage() {
  const actor = useAdminActor();
  const { toast } = useToast();

  const [health, setHealth] = useState<EmailHealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [recipient, setRecipient] = useState(actor.email || '');
  const [sending, setSending] = useState(false);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/email/test', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json?.data) {
        setHealth(json.data as EmailHealthPayload);
      }
    } catch {
      toast({
        title: 'Failed to load email settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (actor.isSuperAdmin) {
      void loadHealth();
    }
  }, [actor.isSuperAdmin, loadHealth]);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/admin/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: recipient.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Could not send test email');
      }

      const data = json.data;
      if (data?.success) {
        toast({
          title: 'Test Email Delivered',
          description: `Sent to ${data.recipient} via Resend (ID: ${data.id || 'ok'}).`,
          variant: 'success',
        });
      } else if (data?.simulated) {
        toast({
          title: 'Simulated (RESEND_API_KEY Not Set)',
          description:
            'Add RESEND_API_KEY in Vercel / .env.local to send live emails.',
          variant: 'info',
        });
      } else {
        toast({
          title: 'Resend Delivery Failed',
          description:
            data?.error || data?.reason || 'Check Resend domain DNS.',
          variant: 'destructive',
        });
      }
      await loadHealth();
    } catch (err) {
      toast({
        title: 'Test Email Error',
        description: err instanceof Error ? err.message : 'Request failed',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  if (!actor.isSuperAdmin) {
    return (
      <Card className="p-8 text-center space-y-2">
        <ShieldCheck className="mx-auto h-8 w-8 text-[#7E153A]" />
        <h2 className="text-base font-extrabold text-gray-900">
          Super Admin Access Required
        </h2>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#7E153A]" />
            System &amp; Email Configuration
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Verify Resend transactional email delivery, inspect sender identity,
            and review recent email dispatch logs.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadHealth()}
          disabled={loading}
          className="rounded-xl text-xs gap-1.5"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          Refresh Status
        </Button>
      </div>

      {/* Email Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              Resend Provider Status
            </span>
            {loading ? (
              <Badge variant="secondary">Checking...</Badge>
            ) : health?.configured ? (
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3 w-3" /> Live Connected
              </Badge>
            ) : (
              <Badge variant="warning" className="gap-1">
                <AlertTriangle className="h-3 w-3" /> Simulation Mode
              </Badge>
            )}
          </div>

          <div className="space-y-2 text-xs pt-1 border-t border-gray-100">
            <div className="flex justify-between gap-3">
              <span className="text-gray-500">Sender Identity</span>
              <span className="font-mono font-semibold text-gray-900 truncate">
                {health?.senderEmail || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-gray-500">Support / Reply-To</span>
              <span className="font-mono font-semibold text-gray-900 truncate">
                {health?.supportEmail || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-gray-500">HQ Alert Inbox</span>
              <span className="font-mono font-semibold text-gray-900 truncate">
                {health?.adminAlertEmail || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-gray-500">Public Site URL</span>
              <span className="font-mono font-semibold text-gray-900 truncate">
                {health?.siteUrl || '—'}
              </span>
            </div>
          </div>
        </Card>

        {/* Live Test Dispatcher */}
        <Card className="p-5 space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-gray-900">
              Send Live Diagnostic Email
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Tests our dark-mode-safe Sui Dhagaa editorial template and Resend
              API credentials end to end.
            </p>
          </div>
          <form onSubmit={handleSendTest} className="space-y-3">
            <Input
              type="email"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="recipient@example.com"
              className="text-xs"
            />
            <Button
              type="submit"
              disabled={sending}
              className="w-full bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold rounded-xl gap-1.5"
            >
              {sending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" /> Send Diagnostic Email
                </>
              )}
            </Button>
          </form>
        </Card>
      </div>

      {/* Recent Email Audit Log */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-gray-900">
          Recent Email Dispatch Log
        </h2>
        {loading ? (
          <p className="text-xs text-gray-400 py-4">Loading delivery log...</p>
        ) : !health?.recentLogs?.length ? (
          <p className="text-xs text-gray-400 py-4">
            No email dispatches recorded yet. Send a diagnostic email above or
            place a test order to populate the log.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] uppercase tracking-wider text-gray-400">
                  <th className="py-2 pr-3">Template</th>
                  <th className="py-2 pr-3">Recipient</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {health.recentLogs.map((log) => {
                  const meta = (log.metadata || {}) as Record<string, unknown>;
                  const to = Array.isArray(meta.to)
                    ? meta.to.join(', ')
                    : String(meta.to || '—');
                  const simulated = Boolean(meta.simulated);
                  return (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-gray-700 whitespace-nowrap">
                        {log.templateKey || 'GENERIC'}
                      </td>
                      <td className="py-2.5 pr-3 text-gray-700 max-w-[180px] truncate">
                        {to}
                      </td>
                      <td className="py-2.5 pr-3 text-gray-900 max-w-[260px] truncate">
                        {log.subject || '—'}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <Badge
                          variant={
                            log.status === 'sent'
                              ? 'success'
                              : simulated
                                ? 'warning'
                                : 'destructive'
                          }
                        >
                          {simulated ? 'Simulated' : log.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right text-gray-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
