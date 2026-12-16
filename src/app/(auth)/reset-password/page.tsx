'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { AuthBackground } from '@/components/auth/AuthBackground';
import { BrandLogo } from '@/components/brand/BrandLogo';

function ResetPasswordContent() {
  const { supabase } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;

    async function initRecovery() {
      try {
        const tokenHash = searchParams.get('token_hash');
        const tokenType = searchParams.get('type');
        if (tokenHash && tokenType === 'recovery') {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (!error && active) {
            setReady(true);
            setInitializing(false);
            return;
          }
        }

        const code = searchParams.get('code');
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && active) {
            setReady(true);
            setInitializing(false);
            return;
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session && active) {
          setReady(true);
        }
      } catch {
        // Handled by invalid/expired link state below
      } finally {
        if (active) setInitializing(false);
      }
    }

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (event: string) => {
        if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
          if (active) {
            setReady(true);
            setInitializing(false);
          }
        }
      }
    );

    void initRecovery();

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [supabase, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast({
        title: 'Password Too Short',
        description: 'Please enter at least 8 characters.',
        variant: 'destructive',
      });
      return;
    }
    if (password !== confirmPassword) {
      toast({
        title: 'Passwords Do Not Match',
        description: 'Please make sure both password fields match.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      setDone(true);
      toast({
        title: 'Password Updated',
        description: 'Your password has been updated. Redirecting to login...',
        variant: 'success',
      });
      setTimeout(() => router.push('/login'), 1600);
    } catch (err: any) {
      toast({
        title: 'Reset Failed',
        description:
          err.message || 'Recovery link may have expired. Request a new one.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative flex min-h-screen min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-hidden px-4 py-6 font-sans isolate">
      <AuthBackground />

      <div className="relative z-10 w-full flex flex-col items-center my-auto">
        <div className="w-full flex justify-center items-center mb-5">
          <BrandLogo variant="full" size="xl" href="/" />
        </div>

        <div className="relative mx-auto w-full max-w-[440px]">
          <div className="relative w-full overflow-clip rounded-3xl border border-gray-100 bg-white p-6 sm:p-9 shadow-[0_12px_45px_rgba(0,0,0,0.06)]">
            <div className="absolute inset-x-0 top-0 h-1.5 rounded-t-3xl bg-gradient-to-r from-[#7E153A] via-[#9B1B4A] to-[#7E153A]" />

            {initializing ? (
              <div className="py-10 flex flex-col items-center text-center gap-3">
                <Loader2 className="h-7 w-7 animate-spin text-[#7E153A]" />
                <p className="text-xs font-semibold text-gray-500">
                  Verifying your recovery link...
                </p>
              </div>
            ) : done ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h1 className="text-xl font-extrabold text-gray-900">
                  Password Updated
                </h1>
                <p className="text-xs text-gray-500">
                  Redirecting you to Sign In...
                </p>
              </div>
            ) : !ready ? (
              <div className="py-4 text-center space-y-4">
                <h1 className="text-xl font-extrabold text-gray-900">
                  Invalid or Expired Link
                </h1>
                <p className="text-xs text-gray-500 leading-relaxed">
                  This password reset link is invalid or has already expired.
                  Please request a fresh link from the Sign In page.
                </p>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-[#7E153A] px-6 text-xs font-semibold text-white hover:bg-[#630f2d]"
                >
                  Back to Sign In
                </Link>
              </div>
            ) : (
              <>
                <div className="text-center space-y-1">
                  <h1 className="text-xl font-extrabold tracking-tight text-gray-900 sm:text-[24px]">
                    Choose a new password
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Enter a strong password of at least 8 characters
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      New Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="new-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        disabled={saving}
                        className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 pr-11 text-sm text-gray-900 focus:border-[#7E153A] focus:outline-none focus:ring-4 focus:ring-[#7E153A]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="block text-xs font-semibold text-gray-700"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      disabled={saving}
                      className="mt-1.5 h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 focus:border-[#7E153A] focus:outline-none focus:ring-4 focus:ring-[#7E153A]/10"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7E153A] to-[#9B1B4A] text-sm font-semibold text-white shadow-md shadow-[#7E153A]/20 hover:brightness-105 disabled:opacity-70 cursor-pointer"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Updating password...</span>
                      </>
                    ) : (
                      'Update Password'
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
