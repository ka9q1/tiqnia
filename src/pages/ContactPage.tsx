import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sanitizeSafeUrl, submitContactInquiry } from '../lib/cmsRepository';
import { trackAnalyticsEvent } from '../lib/analyticsClient';
import { buildWhatsAppChatUrl } from '../lib/whatsapp';
import { TechPattern, WaveDivider } from '../components/backgrounds/TechPatterns';

interface DirectContactErrors {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const ContactPage: React.FC = () => {
  const { lang, settings, quotePrefill, setQuotePrefill, isDark } = useApp();
  const isRtl = lang === 'ar';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<DirectContactErrors>({});
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    detail?: string;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const messageRef = useRef<HTMLTextAreaElement | null>(null);

  // If the user clicked "Send via Direct Contact" from the AI Advisor, prefill the message cleanly
  useEffect(() => {
    if (!quotePrefill?.summaryNote) return;
    setMessage(quotePrefill.summaryNote);
    setFeedback(null);
  }, [quotePrefill]);

  const safeFacebookUrl = sanitizeSafeUrl(settings.facebookUrl || '');

  const buildDirectWhatsAppHref = (customMessage?: string) => {
    const body =
      customMessage ||
      (isRtl
        ? `السلام عليكم فريق ${settings.companyNameAr}،\nالاسم: ${name.trim() || '-'}\nالهاتف: ${phone.trim() || '-'}\nالرسالة: ${message.trim() || 'أرغب في التواصل المباشر معكم حول مشروع جديد.'}`
        : `Hello ${settings.companyNameEn} team,\nName: ${name.trim() || '-'}\nPhone: ${phone.trim() || '-'}\nMessage: ${message.trim() || 'I would like to connect directly regarding a new project.'}`);
    return buildWhatsAppChatUrl(settings.phone, body);
  };

  const directWhatsAppHref = buildDirectWhatsAppHref();

  const validateFields = (): DirectContactErrors => {
    const errs: DirectContactErrors = {};
    if (name.trim().length < 2) {
      errs.name = isRtl
        ? 'يرجى إدخال اسمك الكامل.'
        : 'Please enter your full name.';
    }
    if (phone.replace(/[^\d]/g, '').length < 7) {
      errs.phone = isRtl
        ? 'يرجى إدخال رقم هاتف أو واتساب صحيح.'
        : 'Please enter a valid phone or WhatsApp number.';
    }
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
      errs.email = isRtl
        ? 'يرجى إدخال بريد إلكتروني صحيح أو تركه فارغاً.'
        : 'Please enter a valid email address or leave it blank.';
    }
    if (message.trim().length < 5) {
      errs.message = isRtl
        ? 'يرجى كتابة رسالتك باختصار (5 أحرف على الأقل).'
        : 'Please write a short message (at least 5 characters).';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const nextErrors = validateFields();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.phone) phoneRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.message) messageRef.current?.focus();
      return;
    }

    setSubmitting(true);

    const res = await submitContactInquiry({
      name: name.trim(),
      email: email.trim() || `${phone.replace(/[^\d]/g, '')}@direct-contact.local`,
      phone: phone.trim(),
      company: '',
      serviceSlug: 'direct-contact',
      message: message.trim(),
    });

    setSubmitting(false);

    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: isRtl
          ? 'تعذر إرسال الرسالة حالياً. يمكنك التواصل معنا مباشرة عبر واتساب.'
          : 'Unable to send your message right now. You can reach us directly on WhatsApp.',
        detail: res.error,
      });
      return;
    }

    void trackAnalyticsEvent({
      type: 'inquiry_submit',
      path: '/contact',
      label: 'direct-contact',
      lang,
    });
    setLastWhatsappUrl(buildDirectWhatsAppHref());
    setQuotePrefill(null);
    setFieldErrors({});
    setName('');
    setPhone('');
    setEmail('');
    setMessage('');

    setFeedback({
      type: 'success',
      text: isRtl
        ? 'تم استلام رسالتك بنجاح! سيتواصل معك فريقنا مباشرة في أقرب وقت.'
        : 'Your message has been received! Our team will contact you directly very soon.',
    });
  };

  return (
    <div>
      {/* Clean Executive Header */}
      <section className="relative overflow-hidden bg-[#040E1A] dark:bg-[#060A13] py-20 text-white">
        <TechPattern variant="neural-waves" tone="dark" intensity="rich" mask="corners" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-semibold text-[#38BDF8]">
            {isRtl ? 'التواصل المباشر' : 'Direct Contact'}
          </p>
          <h1 className="text-[clamp(2rem,3.6vw,3rem)] font-bold">
            {isRtl ? 'تواصل معنا مباشرة' : 'Get in Touch Directly'}
          </h1>
          <p className="max-w-2xl text-base text-[#CBD5E1] dark:text-[#94A3B8]">
            {isRtl
              ? 'بدون نماذج معقدة — تواصل مع فريقنا فوراً عبر واتساب أو الهاتف أو البريد الإلكتروني، أو أرسل رسالتك المباشرة أدناه.'
              : 'No complicated forms—reach our team instantly via WhatsApp, phone, or email, or send a direct message below.'}
          </p>
        </div>
      </section>

      <WaveDivider
        topColor={isDark ? '#060A13' : '#040E1A'}
        bottomColor={isDark ? '#0E1523' : '#F4F7FB'}
        accentColor="#38BDF8"
        flip={isRtl}
      />

      {/* Direct Contact Channels + Simple Direct Message Form */}
      <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0E1523] py-16 sm:py-22 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <TechPattern variant="emblem-blueprint" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="edges" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Left: Instant Direct Contact Channels */}
            <div className="lg:col-span-5 space-y-6">
              {/* Primary Direct WhatsApp Card */}
              <div className="rounded-2xl border border-[#1D72E8]/30 dark:border-[#2580F5]/40 bg-[#081B33] dark:bg-gradient-to-b dark:from-[#0B1B36] dark:to-[#071124] p-7 text-white shadow-[0_18px_46px_rgba(4,14,26,0.16)] space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#38BDF8]">
                    {isRtl ? 'أسرع وسيلة تواصل' : 'Fastest Response Channel'}
                  </p>
                  <h2 className="text-xl font-bold text-white">
                    {isRtl ? 'محادثة واتساب مباشرة مع فريقنا' : 'Direct WhatsApp Chat With Our Team'}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#CBD5E1]">
                    {isRtl
                      ? 'اضغط للانتقال فوراً إلى محادثة واتساب مباشرة ومناقشة فكرتك أو استفسارك مع فريق التنفيذ.'
                      : 'Jump straight into a live WhatsApp conversation with our engineering team.'}
                  </p>
                </div>

                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    void trackAnalyticsEvent({
                      type: 'whatsapp_click',
                      path: '/contact',
                      label: 'contact-whatsapp-card',
                      lang,
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#7DD3FC]/45 bg-gradient-to-b from-[#2580F5] to-[#1354B5] px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_28px_rgba(29,114,232,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 min-h-[48px]"
                >
                  <MessageCircle className="h-5 w-5 shrink-0 text-[#BAE6FD]" aria-hidden="true" />
                  <span>{isRtl ? 'ابدأ المحادثة على واتساب الآن' : 'Chat on WhatsApp Now'}</span>
                </a>
              </div>

              {/* Verified Contact Details */}
              <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-7 space-y-5">
                <h2 className="text-lg font-bold text-[#0A1628] dark:text-white">
                  {isRtl ? 'قنوات التواصل الرسمية' : 'Official Contact Channels'}
                </h2>

                <div className="space-y-4 text-sm text-[#3B4D63] dark:text-[#CBD5E1]">
                  {settings.phone && (
                    <div className="flex items-start gap-3">
                      <Phone className="h-5 w-5 text-[#1D72E8] dark:text-[#56B4FF] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#0A1628] dark:text-white">
                          {isRtl ? 'الهاتف / واتساب' : 'Phone / WhatsApp'}
                        </p>
                        <a
                          href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                          className="font-mono-tabular text-[#1D72E8] dark:text-[#56B4FF] hover:underline"
                          dir="ltr"
                        >
                          {settings.phone}
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-[#1D72E8] dark:text-[#56B4FF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#0A1628] dark:text-white">
                        {isRtl ? 'البريد الإلكتروني' : 'Email'}
                      </p>
                      <a
                        href={`mailto:${settings.email}`}
                        className="text-[#1D72E8] dark:text-[#56B4FF] hover:underline break-all"
                      >
                        {settings.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-[#1D72E8] dark:text-[#56B4FF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#0A1628] dark:text-white">
                        {isRtl ? 'الموقع' : 'Location'}
                      </p>
                      <p className="text-[#3B4D63] dark:text-[#CBD5E1]">
                        {isRtl ? settings.locationAr : settings.locationEn}
                      </p>
                    </div>
                  </div>

                  {safeFacebookUrl && (
                    <div className="pt-4 border-t border-[#DFE7F1] dark:border-white/10">
                      <a
                        href={safeFacebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D72E8] dark:text-[#56B4FF] hover:underline"
                      >
                        <span>
                          {isRtl
                            ? 'زيارة الصفحة الرسمية على Facebook'
                            : 'Visit Official Facebook Page'}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Simple Direct Message Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-7 sm:p-9 space-y-6"
              >
                <div className="space-y-1.5 border-b border-[#DFE7F1] dark:border-white/10 pb-5">
                  <p className="text-xs font-semibold text-[#1D72E8] dark:text-[#56B4FF]">
                    {isRtl ? 'رسالة سريعة' : 'Quick Message'}
                  </p>
                  <h2 className="text-xl font-bold text-[#0A1628] dark:text-white">
                    {isRtl ? 'أرسل لنا رسالتك مباشرة' : 'Send Us a Direct Message'}
                  </h2>
                </div>

                {feedback && (
                  <div
                    role="alert"
                    className={`flex flex-col gap-3 rounded-xl border p-4 text-sm ${
                      feedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-red-200 bg-red-50 text-red-900'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {feedback.type === 'success' ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                      )}
                      <div>
                        <p className="font-medium">{feedback.text}</p>
                        {feedback.detail && (
                          <p className="text-xs mt-1 opacity-80">{feedback.detail}</p>
                        )}
                      </div>
                    </div>

                    {feedback.type === 'success' && lastWhatsappUrl && (
                      <div>
                        <a
                          href={lastWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {isRtl ? 'المتابعة عبر واتساب الآن' : 'Continue on WhatsApp Now'}
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-[#0A1628] dark:text-[#E2E8F0]">
                      {isRtl ? 'الاسم الكامل *' : 'Full Name *'}
                    </span>
                    <input
                      ref={nameRef}
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      aria-invalid={Boolean(fieldErrors.name)}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder={isRtl ? 'اكتب اسمك الكريم' : 'Enter your name'}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0A1628] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:bg-white dark:focus:bg-[#07152B] focus:outline-none min-h-[46px] ${
                        fieldErrors.name
                          ? 'border-red-400 bg-red-50/40 dark:bg-red-950/30 focus:border-red-500'
                          : 'border-[#DFE7F1] dark:border-slate-700/80 bg-[#F4F7FB] dark:bg-[#111827] focus:border-[#1D72E8] dark:focus:border-[#56B4FF]'
                      }`}
                    />
                    {fieldErrors.name && (
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">{fieldErrors.name}</p>
                    )}
                  </label>

                  <label className="block space-y-1.5 text-sm">
                    <span className="font-medium text-[#0A1628] dark:text-[#E2E8F0]">
                      {isRtl ? 'رقم الهاتف / واتساب *' : 'Phone / WhatsApp *'}
                    </span>
                    <input
                      ref={phoneRef}
                      type="tel"
                      required
                      aria-invalid={Boolean(fieldErrors.phone)}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder={isRtl ? 'مثال: 77XXXXXXX' : 'e.g., +967 77XXXXXXX'}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0A1628] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:bg-white dark:focus:bg-[#07152B] focus:outline-none min-h-[46px] ${
                        fieldErrors.phone
                          ? 'border-red-400 bg-red-50/40 dark:bg-red-950/30 focus:border-red-500'
                          : 'border-[#DFE7F1] dark:border-slate-700/80 bg-[#F4F7FB] dark:bg-[#111827] focus:border-[#1D72E8] dark:focus:border-[#56B4FF]'
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">{fieldErrors.phone}</p>
                    )}
                  </label>
                </div>

                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-[#0A1628] dark:text-[#E2E8F0]">
                    {isRtl ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)'}
                  </span>
                  <input
                    ref={emailRef}
                    type="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="name@company.com"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0A1628] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:bg-white dark:focus:bg-[#07152B] focus:outline-none min-h-[46px] ${
                      fieldErrors.email
                        ? 'border-red-400 bg-red-50/40 dark:bg-red-950/30 focus:border-red-500'
                        : 'border-[#DFE7F1] dark:border-slate-700/80 bg-[#F4F7FB] dark:bg-[#111827] focus:border-[#1D72E8] dark:focus:border-[#56B4FF]'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                  )}
                </label>

                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium text-[#0A1628] dark:text-[#E2E8F0]">
                    {isRtl ? 'رسالتك *' : 'Your Message *'}
                  </span>
                  <textarea
                    ref={messageRef}
                    required
                    rows={5}
                    minLength={5}
                    maxLength={3000}
                    aria-invalid={Boolean(fieldErrors.message)}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (fieldErrors.message) setFieldErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    placeholder={
                      isRtl
                        ? 'اكتب استفسارك أو تفاصيل طلبك وسنعود إليك مباشرة...'
                        : 'Write your message or inquiry and we will get right back to you...'
                    }
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0A1628] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:bg-white dark:focus:bg-[#07152B] focus:outline-none ${
                      fieldErrors.message
                        ? 'border-red-400 bg-red-50/40 dark:bg-red-950/30 focus:border-red-500'
                        : 'border-[#DFE7F1] dark:border-slate-700/80 bg-[#F4F7FB] dark:bg-[#111827] focus:border-[#1D72E8] dark:focus:border-[#56B4FF]'
                    }`}
                  />
                  {fieldErrors.message && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">{fieldErrors.message}</p>
                  )}
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D72E8] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#155CC0] disabled:opacity-60 min-h-[46px] cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? isRtl
                          ? 'جارٍ الإرسال...'
                          : 'Sending...'
                        : isRtl
                        ? 'إرسال الرسالة'
                        : 'Send Message'}
                    </span>
                  </button>

                  <a
                    href={directWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1D72E8]/40 dark:border-[#56B4FF]/40 bg-[#F4F7FB] dark:bg-[#061326] px-5 py-3 text-sm font-semibold text-[#0A1628] dark:text-white transition-colors hover:border-[#1D72E8] hover:bg-[#1D72E8]/10 dark:hover:bg-[#1D72E8]/20 min-h-[46px]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#1D72E8] dark:text-[#56B4FF]" aria-hidden="true" />
                    <span>{isRtl ? 'إرسال عبر واتساب' : 'Send on WhatsApp'}</span>
                  </a>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
