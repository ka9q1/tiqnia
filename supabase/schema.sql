-- ============================================================================
-- Advanced Technology | تقنية متقدمة
-- Unified Supabase Full CMS, Visual Theme Engine, RLS & Storage SQL Script
-- Safe to run multiple times (Idempotent: IF NOT EXISTS / DROP POLICY IF EXISTS / ON CONFLICT DO NOTHING)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. CORE & FULL CMS TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY DEFAULT 'default',
  company_name_ar text NOT NULL,
  company_name_en text NOT NULL,
  tagline_ar text NOT NULL,
  tagline_en text NOT NULL,
  email text NOT NULL,
  phone text DEFAULT '',
  location_ar text NOT NULL,
  location_en text NOT NULL,
  facebook_url text DEFAULT '',
  logo_url text NOT NULL,
  favicon_url text DEFAULT '',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  section_visibility jsonb NOT NULL DEFAULT '{
    "hero": true,
    "about": true,
    "services": true,
    "whyUs": true,
    "approach": true,
    "projects": true,
    "systems": true,
    "faq": true,
    "startProject": true
  }'::jsonb,
  default_lang text NOT NULL DEFAULT 'ar' CHECK (default_lang IN ('ar', 'en')),
  theme_mode text NOT NULL DEFAULT 'always-light' CHECK (theme_mode IN ('always-light', 'always-dark', 'system')),
  show_theme_toggle boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure columns exist if site_settings was created by an older version
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS favicon_url text DEFAULT '';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS social_links jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS section_visibility jsonb NOT NULL DEFAULT '{
  "hero": true,
  "about": true,
  "services": true,
  "whyUs": true,
  "approach": true,
  "projects": true,
  "systems": true,
  "faq": true,
  "startProject": true
}'::jsonb;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS theme_mode text NOT NULL DEFAULT 'always-light';
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS show_theme_toggle boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.page_contents (
  id text PRIMARY KEY DEFAULT 'main',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  category text NOT NULL CHECK (category IN ('software', 'infrastructure', 'intelligence')),
  title_ar text NOT NULL,
  title_en text NOT NULL,
  short_desc_ar text NOT NULL,
  short_desc_en text NOT NULL,
  problem_ar text NOT NULL DEFAULT '',
  problem_en text NOT NULL DEFAULT '',
  solution_ar text NOT NULL DEFAULT '',
  solution_en text NOT NULL DEFAULT '',
  benefits_ar jsonb NOT NULL DEFAULT '[]'::jsonb,
  benefits_en jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 1,
  is_published boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  summary_ar text NOT NULL,
  summary_en text NOT NULL,
  challenge_ar text NOT NULL DEFAULT '',
  challenge_en text NOT NULL DEFAULT '',
  solution_ar text NOT NULL DEFAULT '',
  solution_en text NOT NULL DEFAULT '',
  category_ar text NOT NULL DEFAULT 'عام',
  category_en text NOT NULL DEFAULT 'General',
  category_slug text NOT NULL DEFAULT 'software',
  client_name text NOT NULL DEFAULT '',
  completion_year text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  gallery_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  deliverables_ar jsonb NOT NULL DEFAULT '[]'::jsonb,
  deliverables_en jsonb NOT NULL DEFAULT '[]'::jsonb,
  impact_summary_ar text NOT NULL DEFAULT '',
  impact_summary_en text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS category_slug text NOT NULL DEFAULT 'software';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS client_name text NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS completion_year text NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS gallery_urls jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deliverables_ar jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deliverables_en jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS impact_summary_ar text NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS impact_summary_en text NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_ar text NOT NULL,
  question_en text NOT NULL,
  answer_ar text NOT NULL,
  answer_en text NOT NULL,
  sort_order integer NOT NULL DEFAULT 1,
  is_published boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text DEFAULT '',
  company text DEFAULT '',
  service_slug text DEFAULT 'general',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'resolved', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text NOT NULL,
  category text NOT NULL DEFAULT 'uploads',
  mime_type text NOT NULL DEFAULT 'image/webp',
  size_bytes integer DEFAULT 0,
  license_note text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_meta (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_path text UNIQUE NOT NULL,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  description_ar text NOT NULL,
  description_en text NOT NULL,
  og_image_url text DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL DEFAULT 'Administrator',
  role text NOT NULL DEFAULT 'Owner' CHECK (role IN ('Owner', 'Admin', 'Editor')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email text NOT NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text DEFAULT '',
  details text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. VISUAL THEME ENGINE TABLES (GLOBAL THEME, PER-PAGE OVERRIDES, PRESETS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.theme_settings (
  id text PRIMARY KEY DEFAULT 'default',
  is_customized boolean NOT NULL DEFAULT false,
  colors jsonb NOT NULL DEFAULT '{}'::jsonb,
  gradients jsonb NOT NULL DEFAULT '{}'::jsonb,
  active_preset_id text DEFAULT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.page_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_path text UNIQUE NOT NULL,
  label_ar text NOT NULL DEFAULT '',
  label_en text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT false,
  colors jsonb NOT NULL DEFAULT '{}'::jsonb,
  gradients jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.theme_presets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  colors jsonb NOT NULL DEFAULT '{}'::jsonb,
  gradients jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. SEED DATA (Matches Current Default Website 100% — ON CONFLICT DO NOTHING)
-- ============================================================================

INSERT INTO public.site_settings (
  id, company_name_ar, company_name_en, tagline_ar, tagline_en,
  email, phone, location_ar, location_en, facebook_url, logo_url, favicon_url,
  social_links, section_visibility, default_lang, theme_mode, show_theme_toggle
)
VALUES (
  'default',
  'تقنية متقدمة',
  'Advanced Technology',
  'تقنية اليوم… تصنع نجاح الغد',
  'Today''s Technology... Shapes Tomorrow''s Success',
  'advancedtechnology7710@gmail.com',
  '',
  'صنعاء، اليمن',
  'Sana''a, Yemen',
  'https://www.facebook.com/people/Advanced-Technology/61597042212999/',
  '/assets/facebook/61597042212999.jpg',
  '/assets/facebook/61597042212999.jpg',
  '{
    "facebook": "https://www.facebook.com/people/Advanced-Technology/61597042212999/",
    "instagram": "",
    "x": "",
    "linkedin": "",
    "youtube": "",
    "whatsapp": ""
  }'::jsonb,
  '{
    "hero": true,
    "about": true,
    "services": true,
    "whyUs": true,
    "approach": true,
    "projects": true,
    "systems": true,
    "faq": true,
    "startProject": true
  }'::jsonb,
  'ar',
  'always-light',
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.page_contents (id, payload)
VALUES (
  'main',
  '{
    "heroEyebrowAr": "بناء المستقبل الرقمي · ابتكار، اتصال، ريادة",
    "heroEyebrowEn": "Building the Digital Future · Innovation, Connection, Leadership",
    "heroTitleAr": "لا تكتفِ بحضور رقمي تقليدي… امتلك تقنية متقدمة تصنع نجاح الغد.",
    "heroTitleEn": "Go Beyond Ordinary Tech… Build Digital Systems That Shape Tomorrow.",
    "heroSubtitleAr": "نقدّم حلولاً تقنية متكاملة للشركات والأفراد: تصميم المواقع والمتاجر الإلكترونية التي تستقبل الطلبات على مدار الساعة، الأنظمة الإدارية، الشبكات وكاميرات المراقبة، والذكاء الاصطناعي — لنحوّل أفكارك الطموحة إلى نجاح عملي مستدام.",
    "heroSubtitleEn": "We deliver integrated technology solutions for organizations and entrepreneurs: modern responsive websites, 24/7 e-commerce stores, enterprise management systems, structured networks, surveillance, and applied AI—turning ambitious ideas into lasting success.",
    "heroPrimaryCtaAr": "ابدأ مشروعك الرقمي معنا",
    "heroPrimaryCtaEn": "Start Your Project Today",
    "heroSecondaryCtaAr": "استكشف خدماتنا التقنية",
    "heroSecondaryCtaEn": "Explore Our Services"
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.theme_settings (id, is_customized, colors, gradients, active_preset_id)
VALUES (
  'default',
  false,
  '{
    "primary": "#1D72E8",
    "secondary": "#081B33",
    "accent": "#56B4FF",
    "background": "#F4F7FB",
    "surface": "#FFFFFF",
    "textPrimary": "#0A1628",
    "textSecondary": "#3B4D63",
    "border": "#DFE7F1",
    "buttonBg": "#1D72E8",
    "buttonText": "#FFFFFF",
    "headerBg": "#FFFFFF",
    "headerText": "#0A1628",
    "footerBg": "#040E1A",
    "footerText": "#F8FAFC"
  }'::jsonb,
  '{
    "background": {
      "enabled": false,
      "type": "linear",
      "angle": 135,
      "stops": [
        {"id": "bg-1", "color": "#F4F7FB", "position": 0},
        {"id": "bg-2", "color": "#E8F1FC", "position": 100}
      ]
    },
    "hero": {
      "enabled": false,
      "type": "linear",
      "angle": 135,
      "stops": [
        {"id": "hero-1", "color": "#040E1A", "position": 0},
        {"id": "hero-2", "color": "#0D2544", "position": 55},
        {"id": "hero-3", "color": "#1D72E8", "position": 100}
      ]
    },
    "button": {
      "enabled": false,
      "type": "linear",
      "angle": 135,
      "stops": [
        {"id": "btn-1", "color": "#1D72E8", "position": 0},
        {"id": "btn-2", "color": "#0EA5E9", "position": 100}
      ]
    },
    "text": {
      "enabled": false,
      "type": "linear",
      "angle": 90,
      "stops": [
        {"id": "txt-1", "color": "#1D72E8", "position": 0},
        {"id": "txt-2", "color": "#38BDF8", "position": 100}
      ]
    }
  }'::jsonb,
  NULL
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.page_themes (route_path, label_ar, label_en, is_enabled, colors, gradients)
VALUES
  ('/', 'الصفحة الرئيسية', 'Home Page', false, '{}'::jsonb, '{}'::jsonb),
  ('/services', 'صفحة الخدمات', 'Services Page', false, '{}'::jsonb, '{}'::jsonb),
  ('/projects', 'صفحة المشاريع', 'Projects Page', false, '{}'::jsonb, '{}'::jsonb),
  ('/contact', 'صفحة التواصل وطلب الخدمة', 'Contact & Inquiry Page', false, '{}'::jsonb, '{}'::jsonb)
ON CONFLICT (route_path) DO NOTHING;

INSERT INTO public.seo_meta (route_path, title_ar, title_en, description_ar, description_en, og_image_url)
VALUES
  (
    '/',
    'تقنية متقدمة | Advanced Technology — حلول تقنية متكاملة',
    'Advanced Technology | Integrated Digital & IT Solutions',
    'تصميم وتطوير المواقع والمتاجر الإلكترونية، الأنظمة الإدارية، الشبكات وكاميرات المراقبة، السحابة، الأمن السيبراني والذكاء الاصطناعي.',
    'Enterprise websites, 24/7 e-commerce, management systems, structured networks, surveillance, cloud, cybersecurity, and applied AI.',
    '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg'
  ),
  (
    '/services',
    'الخدمات التقنية | تقنية متقدمة',
    'Technology Services | Advanced Technology',
    'استكشف خدماتنا المتكاملة في البرمجيات، البنية التحتية، الأمن السيبراني والذكاء الاصطناعي.',
    'Explore our integrated capabilities across software, infrastructure, cybersecurity, and AI.',
    '/src/assets/images/service_web_systems_1796781053832.jpg'
  ),
  (
    '/projects',
    'معرض المشاريع | تقنية متقدمة',
    'Projects Portfolio | Advanced Technology',
    'نماذج من الحلول الرقمية والبنية التحتية والأنظمة الإدارية التي ننفذها.',
    'Selected digital platforms, enterprise systems, and infrastructure projects.',
    '/src/assets/images/intro_workspace_arch_1796781054206.jpg'
  ),
  (
    '/contact',
    'تواصل معنا وابدأ مشروعك | تقنية متقدمة',
    'Contact Us & Start Your Project | Advanced Technology',
    'تواصل مع فريق تقنية متقدمة للحصول على استشارة تقنية وعرض فني لمشروعك.',
    'Connect with Advanced Technology for technical consulting and tailored project proposals.',
    '/src/assets/images/cta_tech_horizon_1796781055521.jpg'
  )
ON CONFLICT (route_path) DO NOTHING;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- Public SELECT for site tables; Public INSERT for inquiries; Full ALL for authenticated
-- ============================================================================

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- site_settings
DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings" ON public.site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage site_settings" ON public.site_settings;
CREATE POLICY "Authenticated manage site_settings" ON public.site_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- page_contents
DROP POLICY IF EXISTS "Public read page_contents" ON public.page_contents;
CREATE POLICY "Public read page_contents" ON public.page_contents FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage page_contents" ON public.page_contents;
CREATE POLICY "Authenticated manage page_contents" ON public.page_contents FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- theme_settings
DROP POLICY IF EXISTS "Public read theme_settings" ON public.theme_settings;
CREATE POLICY "Public read theme_settings" ON public.theme_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage theme_settings" ON public.theme_settings;
CREATE POLICY "Authenticated manage theme_settings" ON public.theme_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- page_themes
DROP POLICY IF EXISTS "Public read page_themes" ON public.page_themes;
CREATE POLICY "Public read page_themes" ON public.page_themes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage page_themes" ON public.page_themes;
CREATE POLICY "Authenticated manage page_themes" ON public.page_themes FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- theme_presets
DROP POLICY IF EXISTS "Public read theme_presets" ON public.theme_presets;
CREATE POLICY "Public read theme_presets" ON public.theme_presets FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage theme_presets" ON public.theme_presets;
CREATE POLICY "Authenticated manage theme_presets" ON public.theme_presets FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- services
DROP POLICY IF EXISTS "Public read services" ON public.services;
CREATE POLICY "Public read services" ON public.services FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage services" ON public.services;
CREATE POLICY "Authenticated manage services" ON public.services FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- projects
DROP POLICY IF EXISTS "Public read projects" ON public.projects;
CREATE POLICY "Public read projects" ON public.projects FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage projects" ON public.projects;
CREATE POLICY "Authenticated manage projects" ON public.projects FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- faqs
DROP POLICY IF EXISTS "Public read faqs" ON public.faqs;
CREATE POLICY "Public read faqs" ON public.faqs FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage faqs" ON public.faqs;
CREATE POLICY "Authenticated manage faqs" ON public.faqs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- media_assets
DROP POLICY IF EXISTS "Public read media_assets" ON public.media_assets;
CREATE POLICY "Public read media_assets" ON public.media_assets FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage media_assets" ON public.media_assets;
CREATE POLICY "Authenticated manage media_assets" ON public.media_assets FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- seo_meta
DROP POLICY IF EXISTS "Public read seo_meta" ON public.seo_meta;
CREATE POLICY "Public read seo_meta" ON public.seo_meta FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated manage seo_meta" ON public.seo_meta;
CREATE POLICY "Authenticated manage seo_meta" ON public.seo_meta FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- inquiries (Public can submit new inquiry; only authenticated admins can read/update/delete)
DROP POLICY IF EXISTS "Public submit inquiries" ON public.inquiries;
CREATE POLICY "Public submit inquiries" ON public.inquiries FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Authenticated manage inquiries" ON public.inquiries;
CREATE POLICY "Authenticated manage inquiries" ON public.inquiries FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- admin_profiles (Authenticated users only)
DROP POLICY IF EXISTS "Authenticated manage admin_profiles" ON public.admin_profiles;
CREATE POLICY "Authenticated manage admin_profiles" ON public.admin_profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- activity_logs (Authenticated users only)
DROP POLICY IF EXISTS "Authenticated manage activity_logs" ON public.activity_logs;
CREATE POLICY "Authenticated manage activity_logs" ON public.activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================================
-- 5. SUPABASE STORAGE BUCKET (site-assets) & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('site-assets', 'site-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read site-assets" ON storage.objects;
CREATE POLICY "Public read site-assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'site-assets');

DROP POLICY IF EXISTS "Authenticated upload site-assets" ON storage.objects;
CREATE POLICY "Authenticated upload site-assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'site-assets');

DROP POLICY IF EXISTS "Authenticated update site-assets" ON storage.objects;
CREATE POLICY "Authenticated update site-assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'site-assets')
WITH CHECK (bucket_id = 'site-assets');

DROP POLICY IF EXISTS "Authenticated delete site-assets" ON storage.objects;
CREATE POLICY "Authenticated delete site-assets"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'site-assets');
