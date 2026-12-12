import {
  DEFAULT_ACTIVITY_LOGS,
  DEFAULT_ADMIN_PROFILES,
  DEFAULT_FAQS,
  DEFAULT_MEDIA_ASSETS,
  DEFAULT_PAGE_CONTENT,
  DEFAULT_PROJECTS,
  DEFAULT_SEO_META,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultSeed';
import type {
  ActivityLogItem,
  AdminProfile,
  AdminRole,
  FaqItem,
  InquiryItem,
  InquiryStatus,
  MediaAsset,
  PageContent,
  ProjectItem,
  SeoMetaItem,
  ServiceItem,
  SiteSettings,
  ThemeMode,
} from '../types/cms';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

const LOCAL_CACHE_KEY = 'at_cms_preview_store_v1';
const LOCAL_CACHE_VERSION = 7;
export const CMS_LIVE_EVENT = 'at-cms-live-update';
export const CMS_BROADCAST_CHANNEL = 'at_cms_live';

const LEGACY_HERO_TITLES_AR = new Set([
  'تقنية اليوم… تصنع نجاح الغد',
  'تقنية اليوم... تصنع نجاح الغد',
  'نبني حضورك الرقمي… ونؤسس بنيتك التقنية للمستقبل',
  'نصنع حضورك الرقمي باحترافية… ونبني بنيتك التقنية لتقود السوق.',
]);

const LEGACY_HERO_EYEBROWS_AR = new Set([
  'Advanced Technology · صنعاء، اليمن',
  'صنعاء، اليمن',
  'شريكك التقني المتكامل للنمو والتحول الرقمي',
  'شريكك الاستراتيجي في التحول الرقمي والبنية التقنية',
]);

const LEGACY_INTRO_TITLES_AR = new Set([
  'بنية رقمية متكاملة ترتكز على الدقة والاستمرارية',
  'موقعك وبنيتك التقنية هما الانطباع الأول… والركيزة التي تحسم قرار عميلك',
]);

const LEGACY_WHY_US_TITLES_AR = new Set([
  'لماذا تعتمد المؤسسات على تقنية متقدمة',
  'أربع مزايا حقيقية تصنع الفارق بين مشروع عادي واستثمار تقني رابح',
]);

const LEGACY_APPROACH_TITLES_AR = new Set([
  'منهجية التنفيذ الهندسي',
  'أربع خطوات واضحة تنقلك من الفكرة إلى نظام يعمل بكفاءة منذ اليوم الأول',
]);

const LEGACY_CTA_TITLES_AR = new Set([
  'هل تخطط لتطوير منظومتك التقنية؟',
  'جاهز لنقلة تقنية تضع مؤسستك في الصدارة؟',
]);

const LEGACY_VISION_AR = new Set([
  'أن نكون الشريك التقني الأول الذي تعتمد عليه المؤسسات الطموحة لتحويل التقنية إلى ميزة تنافسية ونمو مستدام.',
]);

export interface CmsSnapshot {
  settings: SiteSettings;
  content: PageContent;
  services: ServiceItem[];
  projects: ProjectItem[];
  faqs: FaqItem[];
  inquiries: InquiryItem[];
  media: MediaAsset[];
  seo: SeoMetaItem[];
  admins: AdminProfile[];
  logs: ActivityLogItem[];
}

interface StoredCmsPayload extends Partial<CmsSnapshot> {
  _version?: number;
}

export interface RepositoryResult<T> {
  data: T;
  source: 'supabase' | 'server_live' | 'local_preview';
  error?: string;
}

const ALLOWED_UPLOAD_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

function normalizeThemeMode(val: unknown): ThemeMode {
  if (val === 'always-dark' || val === 'system' || val === 'always-light') {
    return val;
  }
  return DEFAULT_SITE_SETTINGS.themeMode;
}

export function notifyLiveCmsUpdate(snapshot: CmsSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent<CmsSnapshot>(CMS_LIVE_EVENT, { detail: snapshot }));
  } catch {
    // Ignore event dispatch errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CMS_BROADCAST_CHANNEL);
      ch.postMessage({ type: 'cms-snapshot', snapshot });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

async function fetchServerCmsState(): Promise<StoredCmsPayload | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/cms/state', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; state?: StoredCmsPayload | null };
    if (json?.ok && json.state && typeof json.state === 'object') {
      return json.state;
    }
    return null;
  } catch {
    return null;
  }
}

async function persistServerCmsState(next: CmsSnapshot): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const payload: StoredCmsPayload = { ...next, _version: LOCAL_CACHE_VERSION };
    const res = await fetch('/api/cms/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: payload }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function getDefaultSnapshot(): CmsSnapshot {
  return {
    settings: DEFAULT_SITE_SETTINGS,
    content: DEFAULT_PAGE_CONTENT,
    services: DEFAULT_SERVICES,
    projects: DEFAULT_PROJECTS,
    faqs: DEFAULT_FAQS,
    inquiries: [],
    media: DEFAULT_MEDIA_ASSETS,
    seo: DEFAULT_SEO_META,
    admins: DEFAULT_ADMIN_PROFILES,
    logs: DEFAULT_ACTIVITY_LOGS,
  };
}

function migrateLegacyContent(
  stored: Partial<PageContent> | undefined,
  defaults: PageContent,
  storedVersion: number
): PageContent {
  const merged: PageContent = { ...defaults, ...(stored || {}) };
  if (storedVersion < LOCAL_CACHE_VERSION) {
    if (!merged.heroTitleAr || LEGACY_HERO_TITLES_AR.has(merged.heroTitleAr.trim())) {
      merged.heroTitleAr = defaults.heroTitleAr;
      merged.heroSubtitleAr = defaults.heroSubtitleAr;
      merged.heroTitleEn = defaults.heroTitleEn;
      merged.heroSubtitleEn = defaults.heroSubtitleEn;
      merged.heroPrimaryCtaAr = defaults.heroPrimaryCtaAr;
      merged.heroPrimaryCtaEn = defaults.heroPrimaryCtaEn;
      merged.heroSecondaryCtaAr = defaults.heroSecondaryCtaAr;
      merged.heroSecondaryCtaEn = defaults.heroSecondaryCtaEn;
    }
    if (
      !merged.heroEyebrowAr ||
      LEGACY_HERO_EYEBROWS_AR.has(merged.heroEyebrowAr.trim()) ||
      /صنعاء/.test(merged.heroEyebrowAr)
    ) {
      merged.heroEyebrowAr = defaults.heroEyebrowAr;
      merged.heroEyebrowEn = defaults.heroEyebrowEn;
    }
    if (!merged.heroEyebrowEn || /Sana['’]?a/i.test(merged.heroEyebrowEn)) {
      merged.heroEyebrowEn = defaults.heroEyebrowEn;
    }
    if (
      !merged.heroBackdropUrl ||
      merged.heroBackdropUrl === '/assets/aistudio/IMG_6327_a93c8cd8.jpeg'
    ) {
      merged.heroBackdropUrl = defaults.heroBackdropUrl;
    }
    if (
      !merged.techShowcaseImageUrl ||
      merged.techShowcaseImageUrl === '/src/assets/images/service_ai_infrastructure_1796781055834.jpg'
    ) {
      merged.techShowcaseImageUrl = defaults.techShowcaseImageUrl;
    }
    if (!merged.introTitleAr || LEGACY_INTRO_TITLES_AR.has(merged.introTitleAr.trim())) {
      merged.introTitleAr = defaults.introTitleAr;
      merged.introTitleEn = defaults.introTitleEn;
      merged.introBodyAr = defaults.introBodyAr;
      merged.introBodyEn = defaults.introBodyEn;
    }
    if (!merged.aboutVisionAr || LEGACY_VISION_AR.has(merged.aboutVisionAr.trim())) {
      merged.aboutVisionAr = defaults.aboutVisionAr;
      merged.aboutVisionEn = defaults.aboutVisionEn;
      merged.aboutMissionAr = defaults.aboutMissionAr;
      merged.aboutMissionEn = defaults.aboutMissionEn;
      merged.aboutValuesAr = defaults.aboutValuesAr;
      merged.aboutValuesEn = defaults.aboutValuesEn;
    }
    if (!merged.whyUsTitleAr || LEGACY_WHY_US_TITLES_AR.has(merged.whyUsTitleAr.trim())) {
      merged.whyUsTitleAr = defaults.whyUsTitleAr;
      merged.whyUsTitleEn = defaults.whyUsTitleEn;
      merged.whyUsItems = defaults.whyUsItems;
    }
    if (!merged.approachTitleAr || LEGACY_APPROACH_TITLES_AR.has(merged.approachTitleAr.trim())) {
      merged.approachTitleAr = defaults.approachTitleAr;
      merged.approachTitleEn = defaults.approachTitleEn;
      merged.approachSteps = defaults.approachSteps;
    }
    if (!merged.ctaTitleAr || LEGACY_CTA_TITLES_AR.has(merged.ctaTitleAr.trim())) {
      merged.ctaTitleAr = defaults.ctaTitleAr;
      merged.ctaTitleEn = defaults.ctaTitleEn;
      merged.ctaSubtitleAr = defaults.ctaSubtitleAr;
      merged.ctaSubtitleEn = defaults.ctaSubtitleEn;
      merged.ctaButtonAr = defaults.ctaButtonAr;
      merged.ctaButtonEn = defaults.ctaButtonEn;
    }
  }
  return merged;
}

function normalizeStoredSnapshot(parsed: StoredCmsPayload): CmsSnapshot {
  const defaults = getDefaultSnapshot();
  const storedVersion = typeof parsed._version === 'number' ? parsed._version : 1;

  let migratedServices: ServiceItem[] =
    Array.isArray(parsed.services) && parsed.services.length > 0
      ? parsed.services
      : defaults.services;

  if (storedVersion < 6) {
    const customUserServices = migratedServices.filter(
      (srv) =>
        !srv.id.startsWith('srv-') ||
        (srv.updatedAt !== '2026-12-08T00:00:00.000Z' &&
          srv.updatedAt !== '2026-12-10T00:00:00.000Z')
    );
    const customIds = new Set(customUserServices.map((s) => s.id));
    migratedServices = [
      ...defaults.services.filter((d) => !customIds.has(d.id)),
      ...customUserServices,
    ].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  const mergedSettings: SiteSettings = {
    ...defaults.settings,
    ...(parsed.settings || {}),
    themeMode: normalizeThemeMode(parsed.settings?.themeMode),
    showThemeToggle: parsed.settings?.showThemeToggle !== false,
  };
  if (storedVersion < 6) {
    if (
      !mergedSettings.logoUrl ||
      mergedSettings.logoUrl === '/assets/aistudio/IMG_6326_164a8d55.jpeg'
    ) {
      mergedSettings.logoUrl = defaults.settings.logoUrl;
    }
    if (
      !mergedSettings.facebookUrl ||
      mergedSettings.facebookUrl.includes('facebook.com/share/1AKd4v5Sbf')
    ) {
      mergedSettings.facebookUrl = defaults.settings.facebookUrl;
    }
  }

  let mergedMedia: MediaAsset[] =
    Array.isArray(parsed.media) && parsed.media.length > 0 ? parsed.media : defaults.media;
  if (storedVersion < 6) {
    const existingMediaUrls = new Set(mergedMedia.map((m) => m.url));
    const missingDefaults = defaults.media.filter((m) => !existingMediaUrls.has(m.url));
    if (missingDefaults.length > 0) {
      mergedMedia = [...missingDefaults, ...mergedMedia];
    }
  }

  const migratedProjects: ProjectItem[] =
    Array.isArray(parsed.projects) && parsed.projects.length > 0
      ? parsed.projects
      : storedVersion < 6
      ? defaults.projects
      : [];

  return {
    settings: mergedSettings,
    content: migrateLegacyContent(parsed.content, defaults.content, storedVersion),
    services: migratedServices,
    projects: migratedProjects,
    faqs:
      storedVersion < 6
        ? defaults.faqs
        : Array.isArray(parsed.faqs)
        ? parsed.faqs
        : defaults.faqs,
    inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : defaults.inquiries,
    media: mergedMedia,
    seo:
      storedVersion < 6
        ? defaults.seo
        : Array.isArray(parsed.seo) && parsed.seo.length > 0
        ? parsed.seo
        : defaults.seo,
    admins: Array.isArray(parsed.admins) ? parsed.admins : defaults.admins,
    logs: Array.isArray(parsed.logs) ? parsed.logs : defaults.logs,
  };
}

function readLocalStore(): CmsSnapshot {
  const defaults = getDefaultSnapshot();
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as StoredCmsPayload;
    const storedVersion = typeof parsed._version === 'number' ? parsed._version : 1;
    const migrated = normalizeStoredSnapshot(parsed);
    if (storedVersion < LOCAL_CACHE_VERSION) {
      writeLocalStore(migrated);
    }
    return migrated;
  } catch {
    return defaults;
  }
}

function writeLocalStore(next: CmsSnapshot): void {
  try {
    const payload: StoredCmsPayload = { ...next, _version: LOCAL_CACHE_VERSION };
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Retry without bulky inline base64 media entries so core settings/content always cache cleanly
    try {
      const compactMedia = next.media.filter((m) => !m.url.startsWith('data:'));
      const payload: StoredCmsPayload = { ...next, media: compactMedia, _version: LOCAL_CACHE_VERSION };
      window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in browser storage; server state remains authoritative
    }
  }
}

async function commitCmsMutation(next: CmsSnapshot): Promise<boolean> {
  writeLocalStore(next);
  notifyLiveCmsUpdate(next);
  return await persistServerCmsState(next);
}

const SAFE_RASTER_DATA_URI = /^data:image\/(jpeg|jpg|png|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizeSafeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeSafeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (SAFE_RASTER_DATA_URI.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export async function fetchPublicCmsData(): Promise<RepositoryResult<CmsSnapshot>> {
  const client = getSupabaseClient();
  const local = readLocalStore();

  if (!client || !isSupabaseConfigured()) {
    const serverPayload = await fetchServerCmsState();
    if (serverPayload) {
      const normalized = normalizeStoredSnapshot(serverPayload);
      writeLocalStore(normalized);
      return { data: normalized, source: 'server_live' };
    }
    return { data: local, source: 'server_live' };
  }

  try {
    const [settingsRes, contentRes, servicesRes, projectsRes, faqsRes, mediaRes, seoRes] =
      await Promise.all([
        client.from('site_settings').select('*').eq('id', 'default').maybeSingle(),
        client.from('pages_content').select('*').eq('id', 'main').maybeSingle(),
        client.from('services').select('*').order('sort_order', { ascending: true }),
        client.from('projects').select('*').order('updated_at', { ascending: false }),
        client.from('faqs').select('*').order('sort_order', { ascending: true }),
        client.from('media_assets').select('*').order('created_at', { ascending: false }),
        client.from('seo_meta').select('*'),
      ]);

    const hasTableError =
      settingsRes.error ||
      contentRes.error ||
      servicesRes.error ||
      projectsRes.error ||
      faqsRes.error;

    if (hasTableError) {
      return {
        data: local,
        source: 'local_preview',
        error: hasTableError.message,
      };
    }

    const mappedSettings: SiteSettings = settingsRes.data
      ? {
          id: settingsRes.data.id,
          companyNameAr: settingsRes.data.company_name_ar,
          companyNameEn: settingsRes.data.company_name_en,
          taglineAr: settingsRes.data.tagline_ar,
          taglineEn: settingsRes.data.tagline_en,
          email: settingsRes.data.email,
          phone: settingsRes.data.phone || '',
          locationAr: settingsRes.data.location_ar,
          locationEn: settingsRes.data.location_en,
          facebookUrl: settingsRes.data.facebook_url || '',
          logoUrl: settingsRes.data.logo_url,
          defaultLang: settingsRes.data.default_lang === 'en' ? 'en' : 'ar',
          themeMode: normalizeThemeMode(settingsRes.data.theme_mode ?? local.settings.themeMode),
          showThemeToggle:
            typeof settingsRes.data.show_theme_toggle === 'boolean'
              ? settingsRes.data.show_theme_toggle
              : local.settings.showThemeToggle !== false,
          updatedAt: settingsRes.data.updated_at,
        }
      : local.settings;

    const mappedContent: PageContent = contentRes.data?.payload
      ? { ...local.content, ...(contentRes.data.payload as Partial<PageContent>) }
      : local.content;

    const mappedServices: ServiceItem[] =
      servicesRes.data && servicesRes.data.length > 0
        ? servicesRes.data.map((row) => ({
            id: row.id,
            slug: row.slug,
            category: row.category,
            titleAr: row.title_ar,
            titleEn: row.title_en,
            shortDescAr: row.short_desc_ar,
            shortDescEn: row.short_desc_en,
            problemAr: row.problem_ar,
            problemEn: row.problem_en,
            solutionAr: row.solution_ar,
            solutionEn: row.solution_en,
            benefitsAr: Array.isArray(row.benefits_ar) ? row.benefits_ar : [],
            benefitsEn: Array.isArray(row.benefits_en) ? row.benefits_en : [],
            imageUrl: row.image_url,
            sortOrder: row.sort_order,
            isPublished: row.is_published,
            updatedAt: row.updated_at,
          }))
        : local.services;

    const mappedProjects: ProjectItem[] = (projectsRes.data || []).map((row) => ({
      id: row.id,
      slug: row.slug,
      titleAr: row.title_ar,
      titleEn: row.title_en,
      summaryAr: row.summary_ar,
      summaryEn: row.summary_en,
      challengeAr: row.challenge_ar || '',
      challengeEn: row.challenge_en || '',
      solutionAr: row.solution_ar || '',
      solutionEn: row.solution_en || '',
      categoryAr: row.category_ar,
      categoryEn: row.category_en,
      categorySlug: row.category_slug || 'software',
      clientName: row.client_name || '',
      completionYear: row.completion_year || '',
      imageUrl: row.image_url,
      galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
      deliverablesAr: Array.isArray(row.deliverables_ar) ? row.deliverables_ar : [],
      deliverablesEn: Array.isArray(row.deliverables_en) ? row.deliverables_en : [],
      impactSummaryAr: row.impact_summary_ar || '',
      impactSummaryEn: row.impact_summary_en || '',
      isFeatured: Boolean(row.is_featured),
      isPublished: row.is_published,
      updatedAt: row.updated_at,
    }));

    const mappedFaqs: FaqItem[] =
      faqsRes.data && faqsRes.data.length > 0
        ? faqsRes.data.map((row) => ({
            id: row.id,
            questionAr: row.question_ar,
            questionEn: row.question_en,
            answerAr: row.answer_ar,
            answerEn: row.answer_en,
            sortOrder: row.sort_order,
            isPublished: row.is_published,
          }))
        : local.faqs;

    const mappedMedia: MediaAsset[] =
      mediaRes.data && mediaRes.data.length > 0
        ? mediaRes.data.map((row) => ({
            id: row.id,
            name: row.name,
            url: row.url,
            category: row.category,
            mimeType: row.mime_type,
            sizeBytes: row.size_bytes,
            licenseNote: row.license_note || '',
            createdAt: row.created_at,
          }))
        : local.media;

    const mappedSeo: SeoMetaItem[] =
      seoRes.data && seoRes.data.length > 0
        ? seoRes.data.map((row) => ({
            id: row.id,
            routePath: row.route_path,
            titleAr: row.title_ar,
            titleEn: row.title_en,
            descriptionAr: row.description_ar,
            descriptionEn: row.description_en,
            ogImageUrl: row.og_image_url || '',
            updatedAt: row.updated_at,
          }))
        : local.seo;

    return {
      data: {
        ...local,
        settings: mappedSettings,
        content: mappedContent,
        services: mappedServices,
        projects: mappedProjects,
        faqs: mappedFaqs,
        media: mappedMedia,
        seo: mappedSeo,
      },
      source: 'supabase',
    };
  } catch (err) {
    return {
      data: local,
      source: 'local_preview',
      error: err instanceof Error ? err.message : 'Failed to connect to Supabase',
    };
  }
}

export async function fetchAdminPrivateData(): Promise<{
  inquiries: InquiryItem[];
  admins: AdminProfile[];
  logs: ActivityLogItem[];
  source: 'supabase' | 'server_live' | 'local_preview';
  error?: string;
}> {
  const client = getSupabaseClient();
  const local = readLocalStore();

  if (!client || !isSupabaseConfigured()) {
    const serverPayload = await fetchServerCmsState();
    const resolved = serverPayload ? normalizeStoredSnapshot(serverPayload) : local;
    return {
      inquiries: resolved.inquiries,
      admins: resolved.admins,
      logs: resolved.logs,
      source: 'server_live',
    };
  }

  try {
    const [inqRes, admRes, logRes] = await Promise.all([
      client.from('inquiries').select('*').order('created_at', { ascending: false }),
      client.from('admin_profiles').select('*').order('created_at', { ascending: true }),
      client.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
    ]);

    if (inqRes.error) {
      return {
        inquiries: local.inquiries,
        admins: local.admins,
        logs: local.logs,
        source: 'local_preview',
        error: inqRes.error.message,
      };
    }

    return {
      inquiries: (inqRes.data || []).map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone || '',
        company: row.company || '',
        serviceSlug: row.service_slug || '',
        message: row.message,
        status: row.status as InquiryStatus,
        createdAt: row.created_at,
      })),
      admins: (admRes.data || []).map((row) => ({
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        role: row.role as AdminRole,
        isActive: row.is_active,
        createdAt: row.created_at,
      })),
      logs: (logRes.data || []).map((row) => ({
        id: row.id,
        actorEmail: row.actor_email,
        actorRole: row.actor_role as AdminRole,
        action: row.action,
        entityType: row.entity_type,
        entityId: row.entity_id || '',
        details: row.details || '',
        createdAt: row.created_at,
      })),
      source: 'supabase',
    };
  } catch (err) {
    return {
      inquiries: local.inquiries,
      admins: local.admins,
      logs: local.logs,
      source: 'local_preview',
      error: err instanceof Error ? err.message : 'Admin query failed',
    };
  }
}

export async function recordActivityLog(
  actorEmail: string,
  actorRole: AdminRole | 'System',
  action: string,
  entityType: string,
  details: string,
  entityId = ''
): Promise<void> {
  const entry: ActivityLogItem = {
    id: crypto.randomUUID(),
    actorEmail,
    actorRole,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  };

  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    await client.from('activity_logs').insert({
      actor_email: entry.actorEmail,
      actor_role: entry.actorRole,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      details: entry.details,
    });
    return;
  }

  const local = readLocalStore();
  local.logs = [entry, ...local.logs].slice(0, 100);
  await commitCmsMutation(local);
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  phone: string;
  company?: string;
  serviceSlug: string;
  message: string;
}): Promise<{ ok: boolean; persistedTo: 'supabase' | 'local_preview'; error?: string }> {
  const cleanName = payload.name.trim();
  const cleanEmail = payload.email.trim();
  const cleanPhone = payload.phone.trim();
  const cleanCompany = (payload.company || '').trim();
  const cleanMessage = payload.message.trim();

  if (cleanName.length < 2 || cleanName.length > 120) {
    return { ok: false, persistedTo: 'local_preview', error: 'Invalid name length' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, persistedTo: 'local_preview', error: 'Invalid email address' };
  }
  if (cleanMessage.length < 5 || cleanMessage.length > 3000) {
    return { ok: false, persistedTo: 'local_preview', error: 'Message must be 5–3000 characters' };
  }

  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('inquiries').insert({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      company: cleanCompany,
      service_slug: payload.serviceSlug,
      message: cleanMessage,
      status: 'new',
    });

    if (error) {
      return { ok: false, persistedTo: 'supabase', error: error.message };
    }
    return { ok: true, persistedTo: 'supabase' };
  }

  // Persist to live server + local cache so admin sees inquiries immediately
  const local = readLocalStore();
  const newItem: InquiryItem = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    company: cleanCompany,
    serviceSlug: payload.serviceSlug,
    message: cleanMessage,
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  local.inquiries = [newItem, ...local.inquiries];
  await commitCmsMutation(local);
  return { ok: true, persistedTo: 'local_preview' };
}

export async function saveSiteSettings(
  settings: SiteSettings,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  const safeLogo = sanitizeSafeImageUrl(settings.logoUrl) || DEFAULT_SITE_SETTINGS.logoUrl;
  const safeFacebook = sanitizeSafeUrl(settings.facebookUrl);
  const nextSettings: SiteSettings = {
    ...settings,
    logoUrl: safeLogo,
    facebookUrl: safeFacebook,
    themeMode: normalizeThemeMode(settings.themeMode),
    showThemeToggle: settings.showThemeToggle !== false,
    updatedAt: new Date().toISOString(),
  };

  if (client && isSupabaseConfigured()) {
    const corePayload = {
      id: 'default',
      company_name_ar: nextSettings.companyNameAr,
      company_name_en: nextSettings.companyNameEn,
      tagline_ar: nextSettings.taglineAr,
      tagline_en: nextSettings.taglineEn,
      email: nextSettings.email,
      phone: nextSettings.phone,
      location_ar: nextSettings.locationAr,
      location_en: nextSettings.locationEn,
      facebook_url: nextSettings.facebookUrl,
      logo_url: nextSettings.logoUrl,
      default_lang: nextSettings.defaultLang,
      updated_at: nextSettings.updatedAt,
    };
    const { error } = await client.from('site_settings').upsert({
      ...corePayload,
      theme_mode: nextSettings.themeMode,
      show_theme_toggle: nextSettings.showThemeToggle,
    });
    if (error && /column .* does not exist/i.test(error.message)) {
      const { error: fallbackErr } = await client.from('site_settings').upsert(corePayload);
      if (fallbackErr) return { ok: false, error: fallbackErr.message };
    } else if (error) {
      return { ok: false, error: error.message };
    }
    const local = readLocalStore();
    local.settings = nextSettings;
    writeLocalStore(local);
    notifyLiveCmsUpdate(local);
    await recordActivityLog(actor.email, actor.role, 'UPDATE_SETTINGS', 'site_settings', `Updated site settings (theme: ${nextSettings.themeMode})`, 'default');
    return { ok: true };
  }

  const local = readLocalStore();
  local.settings = nextSettings;
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPDATE_SETTINGS', 'site_settings', `Updated site settings (theme: ${nextSettings.themeMode})`, 'default');
  return { ok: true };
}

export async function savePageContent(
  content: PageContent,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const sanitizedContent: PageContent = {
    ...content,
    heroBackdropUrl: sanitizeSafeImageUrl(content.heroBackdropUrl || '') || DEFAULT_PAGE_CONTENT.heroBackdropUrl,
    introImageUrl: sanitizeSafeImageUrl(content.introImageUrl || '') || DEFAULT_PAGE_CONTENT.introImageUrl,
    approachBackdropUrl: sanitizeSafeImageUrl(content.approachBackdropUrl || '') || DEFAULT_PAGE_CONTENT.approachBackdropUrl,
    techShowcaseImageUrl: sanitizeSafeImageUrl(content.techShowcaseImageUrl || '') || DEFAULT_PAGE_CONTENT.techShowcaseImageUrl,
    ctaBackdropUrl: sanitizeSafeImageUrl(content.ctaBackdropUrl || '') || DEFAULT_PAGE_CONTENT.ctaBackdropUrl,
  };
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('pages_content').upsert({
      id: 'main',
      payload: sanitizedContent,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false, error: error.message };
    const local = readLocalStore();
    local.content = sanitizedContent;
    writeLocalStore(local);
    notifyLiveCmsUpdate(local);
    await recordActivityLog(actor.email, actor.role, 'UPDATE_CONTENT', 'pages_content', 'Updated bilingual page copy & imagery', 'main');
    return { ok: true };
  }

  const local = readLocalStore();
  local.content = sanitizedContent;
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPDATE_CONTENT', 'pages_content', 'Updated bilingual page copy & imagery', 'main');
  return { ok: true };
}

export async function upsertService(
  service: ServiceItem,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  const safeImg = sanitizeSafeImageUrl(service.imageUrl) || '/src/assets/images/service_web_systems_1796781053832.jpg';
  const next: ServiceItem = {
    ...service,
    imageUrl: safeImg,
    updatedAt: new Date().toISOString(),
  };

  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('services').upsert({
      id: next.id.startsWith('srv-') ? undefined : next.id,
      slug: next.slug,
      category: next.category,
      title_ar: next.titleAr,
      title_en: next.titleEn,
      short_desc_ar: next.shortDescAr,
      short_desc_en: next.shortDescEn,
      problem_ar: next.problemAr,
      problem_en: next.problemEn,
      solution_ar: next.solutionAr,
      solution_en: next.solutionEn,
      benefits_ar: next.benefitsAr,
      benefits_en: next.benefitsEn,
      image_url: next.imageUrl,
      sort_order: next.sortOrder,
      is_published: next.isPublished,
      updated_at: next.updatedAt,
    }, { onConflict: 'slug' });
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'UPSERT_SERVICE', 'services', `Saved service: ${next.slug}`, next.id);
    return { ok: true };
  }

  const local = readLocalStore();
  const idx = local.services.findIndex((s) => s.id === next.id || s.slug === next.slug);
  if (idx >= 0) {
    local.services[idx] = next;
  } else {
    local.services.push(next);
  }
  local.services.sort((a, b) => a.sortOrder - b.sortOrder);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPSERT_SERVICE', 'services', `Saved service: ${next.slug}`, next.id);
  return { ok: true };
}

export async function deleteService(
  id: string,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('services').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'DELETE_SERVICE', 'services', 'Deleted service', id);
    return { ok: true };
  }

  const local = readLocalStore();
  local.services = local.services.filter((s) => s.id !== id);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'DELETE_SERVICE', 'services', 'Deleted service', id);
  return { ok: true };
}

export async function upsertProject(
  project: ProjectItem,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  const safeImg = sanitizeSafeImageUrl(project.imageUrl) || '/src/assets/images/service_network_datacenter_1796781054805.jpg';
  const safeGallery = (project.galleryUrls || [])
    .map((u) => sanitizeSafeImageUrl(u))
    .filter(Boolean);
  const next: ProjectItem = {
    ...project,
    imageUrl: safeImg,
    galleryUrls: safeGallery,
    deliverablesAr: (project.deliverablesAr || []).map((d) => d.trim()).filter(Boolean),
    deliverablesEn: (project.deliverablesEn || []).map((d) => d.trim()).filter(Boolean),
    updatedAt: new Date().toISOString(),
  };

  if (client && isSupabaseConfigured()) {
    const corePayload = {
      id: next.id || undefined,
      slug: next.slug,
      title_ar: next.titleAr,
      title_en: next.titleEn,
      summary_ar: next.summaryAr,
      summary_en: next.summaryEn,
      challenge_ar: next.challengeAr,
      challenge_en: next.challengeEn,
      solution_ar: next.solutionAr,
      solution_en: next.solutionEn,
      category_ar: next.categoryAr,
      category_en: next.categoryEn,
      client_name: next.clientName || '',
      completion_year: next.completionYear || '',
      image_url: next.imageUrl,
      is_published: next.isPublished,
      updated_at: next.updatedAt,
    };

    const extendedPayload = {
      ...corePayload,
      category_slug: next.categorySlug || 'software',
      gallery_urls: next.galleryUrls || [],
      deliverables_ar: next.deliverablesAr || [],
      deliverables_en: next.deliverablesEn || [],
      impact_summary_ar: next.impactSummaryAr || '',
      impact_summary_en: next.impactSummaryEn || '',
      is_featured: Boolean(next.isFeatured),
    };

    const { error } = await client.from('projects').upsert(extendedPayload, { onConflict: 'slug' });
    if (error && /column .* does not exist/i.test(error.message)) {
      const { error: fallbackErr } = await client.from('projects').upsert(corePayload, { onConflict: 'slug' });
      if (fallbackErr) return { ok: false, error: fallbackErr.message };
    } else if (error) {
      return { ok: false, error: error.message };
    }

    await recordActivityLog(actor.email, actor.role, 'UPSERT_PROJECT', 'projects', `Saved project: ${next.slug}`, next.id);
    return { ok: true };
  }

  const local = readLocalStore();
  const idx = local.projects.findIndex((p) => p.id === next.id || p.slug === next.slug);
  if (idx >= 0) local.projects[idx] = next;
  else local.projects.unshift(next);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPSERT_PROJECT', 'projects', `Saved project: ${next.slug}`, next.id);
  return { ok: true };
}

export async function insertProjectDraftTemplates(
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; count: number; error?: string }> {
  const year = String(new Date().getFullYear());
  const templates: ProjectItem[] = [
    {
      id: crypto.randomUUID(),
      slug: `draft-enterprise-web-erp-${Date.now().toString().slice(-4)}`,
      titleAr: 'قالب: منصة مؤسسية وبوابة إدارة موحدة',
      titleEn: 'Template: Enterprise Portal & Unified Admin Suite',
      summaryAr: 'مسودة قابلة للتعديل — استبدل العنوان والتفاصيل ببيانات مشروعك الحقيقي قبل النشر.',
      summaryEn: 'Editable draft template — replace title, client, and operational specifics before publishing.',
      challengeAr: 'توحيد بوابات التواصل المؤسسي ولوحات متابعة العمليات اليومية في نظام واحد ثنائي اللغة.',
      challengeEn: 'Consolidating corporate presence and daily workflow management under a single bilingual platform.',
      solutionAr: 'بناء واجهة أمامية سريعة مع لوحة تحكم بصلاحيات متدرجة وأرشفة آمنة للطلبات.',
      solutionEn: 'Engineered a fast frontend paired with role-scoped administrative controls and encrypted inquiry archiving.',
      categoryAr: 'المواقع والأنظمة',
      categoryEn: 'Web & Systems',
      categorySlug: 'software',
      clientName: '',
      completionYear: year,
      imageUrl: '/src/assets/images/service_web_systems_1796781053832.jpg',
      galleryUrls: [
        '/src/assets/images/service_web_systems_1796781053832.jpg',
        '/src/assets/images/intro_workspace_arch_1796781054206.jpg',
      ],
      deliverablesAr: ['واجهة ويب متجاوبة', 'لوحة إدارة ثنائية اللغة', 'قاعدة بيانات مؤمنة RLS'],
      deliverablesEn: ['Responsive Web Platform', 'Bilingual Admin Console', 'RLS-Secured Database'],
      impactSummaryAr: 'جاهز للتخصيص بأرقام ومخرجات المشروع المعتمدة لدى الشركة.',
      impactSummaryEn: 'Ready to customize with verified operational outcomes before going live.',
      isFeatured: true,
      isPublished: false,
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      slug: `draft-network-datacenter-${Date.now().toString().slice(-4)}`,
      titleAr: 'قالب: هيكلة شبكة مؤسسية وغرفة خوادم مركزية',
      titleEn: 'Template: Structured Enterprise Network & Server Room',
      summaryAr: 'مسودة قابلة للتعديل لمشاريع الشبكات والكابلات المنظمة وتقسيم VLAN.',
      summaryEn: 'Editable draft template for structured cabling, VLAN segmentation, and core routing projects.',
      challengeAr: 'تحديث البنية الشبكية لضمان استقرار الاتصال وتقليل نقاط التوقف بين الأقسام.',
      challengeEn: 'Modernizing physical cabling and switching layers to maintain uptime across departments.',
      solutionAr: 'تصميم راكات معيارية، ربط ألياف ضوئية احتياطية، وعزل شبكي محكم للصلاحيات.',
      solutionEn: 'Deployed modular rack layouts, redundant uplinks, and strict network segmentation.',
      categoryAr: 'الشبكات والبنية التحتية',
      categoryEn: 'Networks & Infrastructure',
      categorySlug: 'infrastructure',
      clientName: '',
      completionYear: year,
      imageUrl: '/src/assets/images/service_network_datacenter_1796781054805.jpg',
      galleryUrls: ['/src/assets/images/service_network_datacenter_1796781054805.jpg'],
      deliverablesAr: ['تصميم راكات السيرفرات', 'تمديد كابلات الألياف والبيانات', 'تفعيل جدار حماية وسياسات وصول'],
      deliverablesEn: ['Server Rack Architecture', 'Structured Fiber & Cat6A Cabling', 'Firewall & Access Policies'],
      impactSummaryAr: 'توثيق هندسي كامل للمخططات قبل النشر العام.',
      impactSummaryEn: 'Full physical and logical topology ready for documentation.',
      isFeatured: false,
      isPublished: false,
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      slug: `draft-surveillance-iot-${Date.now().toString().slice(-4)}`,
      titleAr: 'قالب: منظومة مراقبة IP ذكية ومستشعرات IoT',
      titleEn: 'Template: Smart IP Surveillance & IoT Telemetry Array',
      summaryAr: 'مسودة قابلة للتعديل لمشاريع كاميرات المراقبة عالية الدقة والربط الميداني الذكي.',
      summaryEn: 'Editable draft template for smart IP camera deployments and environmental IoT monitoring.',
      challengeAr: 'تأمين التغطية البصرية المستمرة مع تنبيهات فورية لغرفة المتابعة المركزية.',
      challengeEn: 'Ensuring continuous visual coverage with automated central monitoring alerts.',
      solutionAr: 'توزيع كاميرات IP ليلية مع مسجلات NVR احتياطية وحساسات حرارة وطاقة ذكية.',
      solutionEn: 'Installed night-vision IP arrays, redundant NVR storage, and thermal/power telemetry nodes.',
      categoryAr: 'أنظمة المراقبة وIoT',
      categoryEn: 'Surveillance & IoT',
      categorySlug: 'surveillance',
      clientName: '',
      completionYear: year,
      imageUrl: '/src/assets/images/service_surveillance_smart_1796781055204.jpg',
      galleryUrls: ['/src/assets/images/service_surveillance_smart_1796781055204.jpg'],
      deliverablesAr: ['توزيع كاميرات IP داخلية وخارجية', 'تجهيز NVR وأرشفة ذكية', 'تنبيهات مستشعرات IoT'],
      deliverablesEn: ['Indoor/Outdoor IP Optics', 'Redundant NVR Retention', 'IoT Sensor Alerting'],
      impactSummaryAr: 'جاهز لإضافة تفاصيل المنشأة عند النشر.',
      impactSummaryEn: 'Ready for verified deployment details.',
      isFeatured: false,
      isPublished: false,
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      slug: `draft-cloud-ai-security-${Date.now().toString().slice(-4)}`,
      titleAr: 'قالب: بنية سحابية هجينة وأتمتة بالذكاء الاصطناعي',
      titleEn: 'Template: Hybrid Cloud Architecture & AI Automation',
      summaryAr: 'مسودة قابلة للتعديل لمشاريع السحابة والأمن السيبراني ووكلاء التحليل الذكي.',
      summaryEn: 'Editable draft template for cloud migration, security hardening, and applied AI workflows.',
      challengeAr: 'رفع موثوقية النسخ الاحتياطي وتسريع استخلاص التقارير الإدارية.',
      challengeEn: 'Strengthening backup resilience and accelerating executive reporting.',
      solutionAr: 'تهيئة بيئة سحابية مشفرة مع أتمتة تلخيص البيانات ومراقبة الوصول.',
      solutionEn: 'Configured encrypted cloud nodes with automated summarization pipelines and audit logs.',
      categoryAr: 'السحابة والأمن والذكاء',
      categoryEn: 'Cloud, Security & AI',
      categorySlug: 'cloud-security',
      clientName: '',
      completionYear: year,
      imageUrl: '/src/assets/images/service_ai_infrastructure_1796781055834.jpg',
      galleryUrls: ['/src/assets/images/service_ai_infrastructure_1796781055834.jpg'],
      deliverablesAr: ['نسخ احتياطي سحابي مشفر', 'تحصين نقاط الدخول والأمان', 'أتمتة تقارير بالذكاء الاصطناعي'],
      deliverablesEn: ['Encrypted Cloud Backups', 'Access Hardening', 'AI Workflow Automation'],
      impactSummaryAr: 'مسودة داخلية — لن تظهر للزوار إلا بعد المراجعة وتفعيل النشر.',
      impactSummaryEn: 'Internal draft — hidden from public until reviewed and published.',
      isFeatured: false,
      isPublished: false,
      updatedAt: new Date().toISOString(),
    },
  ];

  for (const tpl of templates) {
    const res = await upsertProject(tpl, actor);
    if (!res.ok) return { ok: false, count: 0, error: res.error };
  }
  return { ok: true, count: templates.length };
}

export async function deleteProject(
  id: string,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('projects').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'DELETE_PROJECT', 'projects', 'Deleted project', id);
    return { ok: true };
  }

  const local = readLocalStore();
  local.projects = local.projects.filter((p) => p.id !== id);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'DELETE_PROJECT', 'projects', 'Deleted project', id);
  return { ok: true };
}

export async function upsertFaq(
  faq: FaqItem,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('faqs').upsert({
      id: faq.id.startsWith('faq-') ? undefined : faq.id,
      question_ar: faq.questionAr,
      question_en: faq.questionEn,
      answer_ar: faq.answerAr,
      answer_en: faq.answerEn,
      sort_order: faq.sortOrder,
      is_published: faq.isPublished,
    });
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'UPSERT_FAQ', 'faqs', 'Updated FAQ item', faq.id);
    return { ok: true };
  }

  const local = readLocalStore();
  const idx = local.faqs.findIndex((f) => f.id === faq.id);
  if (idx >= 0) local.faqs[idx] = faq;
  else local.faqs.push(faq);
  local.faqs.sort((a, b) => a.sortOrder - b.sortOrder);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPSERT_FAQ', 'faqs', 'Updated FAQ item', faq.id);
  return { ok: true };
}

export async function deleteFaq(
  id: string,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('faqs').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'DELETE_FAQ', 'faqs', 'Deleted FAQ item', id);
    return { ok: true };
  }

  const local = readLocalStore();
  local.faqs = local.faqs.filter((f) => f.id !== id);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'DELETE_FAQ', 'faqs', 'Deleted FAQ item', id);
  return { ok: true };
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryStatus,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('inquiries').update({ status }).eq('id', id);
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'UPDATE_INQUIRY', 'inquiries', `Status -> ${status}`, id);
    return { ok: true };
  }

  const local = readLocalStore();
  local.inquiries = local.inquiries.map((inq) => (inq.id === id ? { ...inq, status } : inq));
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPDATE_INQUIRY', 'inquiries', `Status -> ${status}`, id);
  return { ok: true };
}

export async function deleteInquiry(
  id: string,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('inquiries').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'DELETE_INQUIRY', 'inquiries', 'Deleted inquiry', id);
    return { ok: true };
  }

  const local = readLocalStore();
  local.inquiries = local.inquiries.filter((inq) => inq.id !== id);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'DELETE_INQUIRY', 'inquiries', 'Deleted inquiry', id);
  return { ok: true };
}

async function fileToOptimizedUploadDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة من الجهاز.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/gif' || file.size <= 450 * 1024) {
    return rawUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1920;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      if (scale === 1 && file.size <= 1.8 * 1024 * 1024) {
        resolve(rawUrl);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
      const compressed = canvas.toDataURL(outMime, 0.86);
      resolve(compressed.startsWith('data:image/') ? compressed : rawUrl);
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export async function uploadMediaFile(
  file: File,
  category: string,
  licenseNote: string,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; asset?: MediaAsset; error?: string }> {
  const inferredMime =
    file.type && ALLOWED_UPLOAD_MIME.has(file.type.toLowerCase())
      ? file.type.toLowerCase()
      : /\.(jpe?g)$/i.test(file.name)
      ? 'image/jpeg'
      : /\.png$/i.test(file.name)
      ? 'image/png'
      : /\.webp$/i.test(file.name)
      ? 'image/webp'
      : /\.avif$/i.test(file.name)
      ? 'image/avif'
      : /\.gif$/i.test(file.name)
      ? 'image/gif'
      : '';

  if (!inferredMime || !ALLOWED_UPLOAD_MIME.has(inferredMime)) {
    return {
      ok: false,
      error: 'صيغة الصورة غير مدعومة. الصيغ المدعومة: JPG, PNG, WebP, AVIF, GIF.',
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'حجم الصورة يتجاوز الحد الأقصى المسموح (12 ميجابايت).',
    };
  }

  const client = getSupabaseClient();
  const safeFileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  if (client && isSupabaseConfigured()) {
    const { error: uploadErr } = await client.storage
      .from('media')
      .upload(`${category}/${safeFileName}`, file, { contentType: inferredMime, upsert: false });

    if (uploadErr) {
      return { ok: false, error: uploadErr.message };
    }

    const { data: pubData } = client.storage.from('media').getPublicUrl(`${category}/${safeFileName}`);
    const asset: MediaAsset = {
      id: crypto.randomUUID(),
      name: file.name,
      url: pubData.publicUrl,
      category,
      mimeType: inferredMime,
      sizeBytes: file.size,
      licenseNote: licenseNote || 'Uploaded via Admin Studio Picker',
      createdAt: new Date().toISOString(),
    };

    await client.from('media_assets').insert({
      name: asset.name,
      url: asset.url,
      category: asset.category,
      mime_type: asset.mimeType,
      size_bytes: asset.sizeBytes,
      license_note: asset.licenseNote,
    });
    const local = readLocalStore();
    local.media = [asset, ...local.media];
    writeLocalStore(local);
    notifyLiveCmsUpdate(local);
    await recordActivityLog(actor.email, actor.role, 'UPLOAD_MEDIA', 'media_assets', asset.name, asset.id);
    return { ok: true, asset };
  }

  const dataUrl = await fileToOptimizedUploadDataUrl(file);
  let finalUrl = dataUrl;
  let finalMime = inferredMime;
  let finalSize = file.size;

  try {
    const res = await fetch('/api/cms/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        fileName: file.name,
        category,
      }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      url?: string;
      mimeType?: string;
      sizeBytes?: number;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.url) {
      return {
        ok: false,
        error: json.error || 'تعذر رفع الصورة إلى الخادم. يرجى المحاولة مرة أخرى.',
      };
    }
    finalUrl = json.url;
    finalMime = json.mimeType || inferredMime;
    finalSize = json.sizeBytes || file.size;
  } catch {
    return {
      ok: false,
      error: 'تعذر الاتصال بخدمة رفع الصور حالياً. يرجى المحاولة بعد لحظة.',
    };
  }

  const asset: MediaAsset = {
    id: crypto.randomUUID(),
    name: file.name,
    url: finalUrl,
    category,
    mimeType: finalMime,
    sizeBytes: finalSize,
    licenseNote: licenseNote || 'Studio direct upload',
    createdAt: new Date().toISOString(),
  };

  const local = readLocalStore();
  local.media = [asset, ...local.media];
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPLOAD_MEDIA', 'media_assets', asset.name, asset.id);
  return { ok: true, asset };
}

export async function saveSeoMeta(
  item: SeoMetaItem,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  const next: SeoMetaItem = { ...item, ogImageUrl: sanitizeSafeImageUrl(item.ogImageUrl), updatedAt: new Date().toISOString() };

  if (client && isSupabaseConfigured()) {
    const { error } = await client.from('seo_meta').upsert({
      route_path: next.routePath,
      title_ar: next.titleAr,
      title_en: next.titleEn,
      description_ar: next.descriptionAr,
      description_en: next.descriptionEn,
      og_image_url: next.ogImageUrl,
      updated_at: next.updatedAt,
    }, { onConflict: 'route_path' });
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'UPDATE_SEO', 'seo_meta', `Updated SEO for ${next.routePath}`, next.id);
    return { ok: true };
  }

  const local = readLocalStore();
  const idx = local.seo.findIndex((s) => s.routePath === next.routePath);
  if (idx >= 0) local.seo[idx] = next;
  else local.seo.push(next);
  await commitCmsMutation(local);
  await recordActivityLog(actor.email, actor.role, 'UPDATE_SEO', 'seo_meta', `Updated SEO for ${next.routePath}`, next.id);
  return { ok: true };
}

export async function updateAdminRole(
  targetId: string,
  role: AdminRole,
  isActive: boolean,
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  if (actor.role !== 'Owner') {
    return { ok: false, error: 'Only Owner can modify administrator roles.' };
  }
  const client = getSupabaseClient();
  if (client && isSupabaseConfigured()) {
    const { error } = await client
      .from('admin_profiles')
      .update({ role, is_active: isActive })
      .eq('id', targetId);
    if (error) return { ok: false, error: error.message };
    await recordActivityLog(actor.email, actor.role, 'UPDATE_ADMIN_ROLE', 'admin_profiles', `Role -> ${role} (${isActive})`, targetId);
    return { ok: true };
  }
  return { ok: false, error: 'Connect Supabase to manage live administrator accounts.' };
}

export async function seedInitialContentToSupabase(
  actor: { email: string; role: AdminRole }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const local = readLocalStore();
  const sErr = await saveSiteSettings(local.settings, actor);
  if (!sErr.ok) return sErr;
  const cErr = await savePageContent(local.content, actor);
  if (!cErr.ok) return cErr;
  for (const srv of local.services) {
    const res = await upsertService(srv, actor);
    if (!res.ok) return res;
  }
  for (const faq of local.faqs) {
    const res = await upsertFaq(faq, actor);
    if (!res.ok) return res;
  }
  for (const seo of local.seo) {
    const res = await saveSeoMeta(seo, actor);
    if (!res.ok) return res;
  }
  return { ok: true };
}
