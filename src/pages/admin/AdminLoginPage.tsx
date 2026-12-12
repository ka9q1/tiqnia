import React, { useState } from 'react';
import { ExternalLink, Globe, Lock, Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabaseClient';
import { TechPattern } from '../../components/backgrounds/TechPatterns';
import type { AdminRole } from '../../types/cms';

export interface ActiveAdminSession {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  mode: 'supabase';
}

interface AdminLoginPageProps {
  onAuthenticated: (session: ActiveAdminSession) => void;
}

const INTERNAL_AUTH_DOMAIN = 'tiqnia.app';

function resolveAuthIdentifier(rawUsername: string): string | null {
  const clean = rawUsername.trim().toLowerCase();
  if (clean.length < 3 || clean.length > 120) return null;
  if (clean.includes('@')) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? clean : null;
  }
  if (!/^[a-z0-9._-]+$/.test(clean)) return null;
  return `${clean}@${INTERNAL_AUTH_DOMAIN}`;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onAuthenticated }) => {
  const { lang, toggleLang, settings, adminTheme, toggleAdminTheme } = useApp();
  const isDarkAdmin = adminTheme === 'dark';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const authEmail = resolveAuthIdentifier(username);
    if (!authEmail || password.length < 6) {
      setErrorMsg(
        lang === 'ar'
          ? 'اسم المستخدم أو كلمة المرور غير صحيحة.'
          : 'Invalid username or password.'
      );
      return;
    }

    const client = getSupabaseClient();
    if (!client || !isSupabaseConfigured()) {
      setErrorMsg(
        lang === 'ar' ? 'تعذر الاتصال بالخادم.' : 'Unable to connect to authentication service.'
      );
      return;
    }

    setLoading(true);
    const { data, error } = await client.auth.signInWithPassword({
      email: authEmail,
      password,
    });

    if (error || !data.user) {
      setLoading(false);
      setErrorMsg(
        lang === 'ar'
          ? 'اسم المستخدم أو كلمة المرور غير صحيحة.'
          : 'Invalid username or password.'
      );
      return;
    }

    let resolvedName =
      (data.user.user_metadata?.full_name as string | undefined) ||
      data.user.email?.split('@')[0] ||
      username.trim();
    let resolvedRole: AdminRole = 'Owner';

    try {
      const { data: profile, error: profErr } = await client
        .from('admin_profiles')
        .select('id, email, full_name, role, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (!profErr && profile) {
        if (!profile.is_active) {
          await client.auth.signOut();
          setLoading(false);
          setErrorMsg(
            lang === 'ar' ? 'الحساب غير مفعّل.' : 'This account is inactive.'
          );
          return;
        }
        resolvedName = profile.full_name || resolvedName;
        resolvedRole = (profile.role as AdminRole) || 'Admin';
      }
    } catch {
      // Proceed with authenticated session
    }

    setLoading(false);
    onAuthenticated({
      id: data.user.id,
      email: data.user.email || authEmail,
      fullName: resolvedName,
      role: resolvedRole,
      mode: 'supabase',
    });
  };

  return (
    <div className="relative overflow-hidden min-h-screen bg-[#F4F7FB] dark:bg-[#060A13] flex flex-col justify-between p-4 sm:p-8 text-[#0A1628] dark:text-[#F8FAFC] transition-colors">
      <TechPattern variant="circuit-conduit" tone={isDarkAdmin ? 'dark' : 'light'} intensity="quiet" />
      <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>{lang === 'ar' ? 'الموقع الرئيسي' : 'Public Website'}</span>
        </a>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAdminTheme}
            aria-label={lang === 'ar' ? 'تبديل المظهر' : 'Toggle theme'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F172A] dark:hover:border-white/25 cursor-pointer"
          >
            {isDarkAdmin ? (
              <Sun className="h-3.5 w-3.5 text-[#38BDF8]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#1D72E8]" />
            )}
            <span>{isDarkAdmin ? (lang === 'ar' ? 'فاتح' : 'Light') : lang === 'ar' ? 'ليلي' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F172A] dark:hover:border-white/25 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white/95 dark:bg-[#0E1523]/95 backdrop-blur-sm p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src={settings.logoUrl}
              alt={settings.companyNameEn}
              className="h-11 w-11 rounded-lg object-cover border border-[#E2E8F0] dark:border-white/10"
            />
            <div>
              <h1 className="text-lg font-bold text-[#0F172A] dark:text-white">
                {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 p-3 text-xs text-red-800 dark:text-red-200"
              >
                {errorMsg}
              </div>
            )}

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                {lang === 'ar' ? 'اسم المستخدم' : 'Username'}
              </span>
              <input
                type="text"
                required
                dir="ltr"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white focus:border-[#2D8CFF] focus:bg-white dark:focus:bg-[#060A13] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                {lang === 'ar' ? 'كلمة المرور' : 'Password'}
              </span>
              <input
                type="password"
                required
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white focus:border-[#2D8CFF] focus:bg-white dark:focus:bg-[#060A13] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#061322] dark:bg-[#1D72E8] py-3 text-sm font-semibold text-white hover:bg-[#0C213A] dark:hover:bg-[#155CC0] disabled:opacity-60 min-h-[44px] cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              <span>
                {loading
                  ? lang === 'ar'
                    ? 'جارٍ التحقق...'
                    : 'Signing in...'
                  : lang === 'ar'
                  ? 'دخول'
                  : 'Sign In'}
              </span>
            </button>
          </form>
        </div>
      </div>

      <div className="h-4" aria-hidden="true" />
    </div>
  );
};
