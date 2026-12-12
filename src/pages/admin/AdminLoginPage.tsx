import React, { useState } from 'react';
import {
  Database,
  ExternalLink,
  Globe,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getSupabaseClient,
  getSupabaseConfig,
  isSupabaseConfigured,
  saveSupabaseRuntimeConfig,
} from '../../lib/supabaseClient';
import { TechPattern } from '../../components/backgrounds/TechPatterns';
import type { AdminRole } from '../../types/cms';

export interface ActiveAdminSession {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  mode: 'supabase' | 'preview';
}

interface AdminLoginPageProps {
  onAuthenticated: (session: ActiveAdminSession) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onAuthenticated }) => {
  const { lang, toggleLang, settings, adminTheme, toggleAdminTheme } = useApp();
  const isDarkAdmin = adminTheme === 'dark';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Optional Supabase connection form inside login if not yet configured
  const existingCfg = getSupabaseConfig();
  const [showDbSetup, setShowDbSetup] = useState(false);
  const [sbUrl, setSbUrl] = useState(existingCfg.url);
  const [sbKey, setSbKey] = useState(existingCfg.anonKey);
  const [dbFeedback, setDbFeedback] = useState('');

  const configured = isSupabaseConfigured();

  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    setDbFeedback('');
    const res = saveSupabaseRuntimeConfig(sbUrl, sbKey);
    if (!res.ok) {
      setDbFeedback(res.error || 'Invalid configuration');
      return;
    }
    setDbFeedback(
      lang === 'ar'
        ? 'تم حفظ اتصال Supabase. يمكنك الآن تسجيل الدخول بحساب المدير المسجل في مشروعك.'
        : 'Supabase connection saved. Sign in with your registered admin account.'
    );
    setShowDbSetup(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(lang === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Enter a valid email address.');
      return;
    }

    const client = getSupabaseClient();
    if (!client || !isSupabaseConfigured()) {
      setErrorMsg(
        lang === 'ar'
          ? 'لم يتم ربط مشروع Supabase بعد. يمكنك ربطه من زر "إعداد الربط" أدناه أو استخدام جلسة المعاينة المحلية.'
          : 'Supabase is not connected yet. Connect your project below or start a local preview session.'
      );
      return;
    }

    setLoading(true);
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      setLoading(false);
      setErrorMsg(error?.message || (lang === 'ar' ? 'بيانات الدخول غير صحيحة.' : 'Invalid credentials.'));
      return;
    }

    const { data: profile, error: profErr } = await client
      .from('admin_profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', data.user.id)
      .maybeSingle();

    setLoading(false);

    if (profErr || !profile || !profile.is_active) {
      await client.auth.signOut();
      setErrorMsg(
        lang === 'ar'
          ? 'هذا الحساب غير مفعّل ضمن جدول admin_profiles أو لا يملك صلاحيات إدارية.'
          : 'Account is not active in admin_profiles or lacks administrative privileges.'
      );
      return;
    }

    onAuthenticated({
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role as AdminRole,
      mode: 'supabase',
    });
  };

  const handleEnterPreviewAdmin = () => {
    const previewEmail = email.trim() || settings.email;
    onAuthenticated({
      id: 'preview-owner',
      email: previewEmail,
      fullName: lang === 'ar' ? 'مدير المعاينة (Owner)' : 'Preview Owner',
      role: 'Owner',
      mode: 'preview',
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
          <span>{lang === 'ar' ? 'فتح الموقع الرئيسي' : 'Open Public Website'}</span>
        </a>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAdminTheme}
            aria-label={lang === 'ar' ? 'تبديل مظهر لوحة التحكم' : 'Toggle admin theme'}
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

      <div className="relative z-10 mx-auto my-8 w-full max-w-md space-y-6">
        <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white/95 dark:bg-[#0E1523]/95 backdrop-blur-sm p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src={settings.logoUrl}
              alt={settings.companyNameEn}
              className="h-11 w-11 rounded-lg object-cover border border-[#E2E8F0] dark:border-white/10"
            />
            <div>
              <h1 className="text-lg font-bold text-[#0F172A] dark:text-white">
                {lang === 'ar' ? 'بوابة الإدارة المستقلة' : 'Standalone Admin Portal'}
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn} ·{' '}
                <span className="font-mono-tabular">/admin</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] p-3.5 text-xs text-[#475569] dark:text-[#CBD5E1] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <Database className="h-4 w-4 text-[#2D8CFF] dark:text-[#38BDF8] shrink-0" />
              <span>
                {configured
                  ? lang === 'ar'
                    ? 'حالة الربط: Supabase متصل'
                    : 'Status: Supabase Connected'
                  : lang === 'ar'
                  ? 'حالة الربط: بانتظار بيانات Supabase'
                  : 'Status: Supabase Not Connected Yet'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowDbSetup((v) => !v)}
              className="font-semibold text-[#2D8CFF] dark:text-[#38BDF8] hover:underline shrink-0 cursor-pointer"
            >
              {lang === 'ar' ? 'إعداد الربط' : 'Configure'}
            </button>
          </div>

          {dbFeedback && (
            <p className="rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 px-3 py-2 text-xs text-blue-900 dark:text-blue-200">
              {dbFeedback}
            </p>
          )}

          {showDbSetup && (
            <form
              onSubmit={handleSaveSupabase}
              className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] p-4 bg-[#F8FAFC] dark:bg-[#141D2E]"
            >
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                {lang === 'ar' ? 'ربط مشروع Supabase الخاص بك' : 'Connect Your Supabase Project'}
              </p>
              <input
                type="url"
                required
                placeholder="https://your-project.supabase.co"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#060A13] px-3 py-2 text-xs font-mono-tabular text-[#0F172A] dark:text-white"
              />
              <input
                type="password"
                required
                placeholder="Supabase Anon / Publishable Key"
                value={sbKey}
                onChange={(e) => setSbKey(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#060A13] px-3 py-2 text-xs font-mono-tabular text-[#0F172A] dark:text-white"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#061322] dark:bg-[#1D72E8] py-2 text-xs font-semibold text-white hover:bg-[#0C213A] dark:hover:bg-[#155CC0] cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ الاتصال' : 'Save Connection'}
              </button>
            </form>
          )}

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
                {lang === 'ar' ? 'البريد الإلكتروني الإداري' : 'Administrator Email'}
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={settings.email}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white focus:border-[#2D8CFF] focus:bg-white dark:focus:bg-[#060A13] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                {lang === 'ar' ? 'كلمة المرور' : 'Password'}
              </span>
              <input
                type="password"
                required={configured}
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
                    : 'Verifying...'
                  : lang === 'ar'
                  ? 'دخول آمن عبر Supabase'
                  : 'Sign In via Supabase Auth'}
              </span>
            </button>
          </form>

          {!configured && (
            <div className="border-t border-[#E2E8F0] dark:border-white/[0.08] pt-4 space-y-2.5">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'ar'
                  ? 'قبل ربط Supabase، يمكنك فتح لوحة التحكم في وضع المعاينة لتجربة جميع الشاشات والتحليلات الحية:'
                  : 'Before connecting Supabase, preview and manage all admin modules and live analytics locally:'}
              </p>
              <button
                type="button"
                onClick={handleEnterPreviewAdmin}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2D8CFF] dark:border-[#38BDF8]/50 bg-[#2D8CFF]/5 dark:bg-[#1D72E8]/15 py-2.5 text-xs font-semibold text-[#2D8CFF] dark:text-[#7DD3FC] hover:bg-[#2D8CFF]/10 dark:hover:bg-[#1D72E8]/25 min-h-[40px] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {lang === 'ar' ? 'فتح لوحة التحكم (وضع المعاينة المحلية)' : 'Open Admin (Local Preview Mode)'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="relative z-10 text-center text-xs text-[#5C6F87] dark:text-[#64748B]">
        {lang === 'ar'
          ? 'لوحة التحكم مفصولة بالكامل عن الموقع العام على الرابط المستقل /admin'
          : 'Standalone Admin Portal strictly isolated from the public storefront at /admin'}
      </p>
    </div>
  );
};

