-- Advanced Technology | تقنية متقدمة
-- PostgreSQL & Row Level Security (RLS) Migration Script for Supabase
-- Run this script inside your Supabase SQL Editor before connecting the live site.

create extension if not exists "pgcrypto";

-- 1. Admin Profiles & Roles (Owner cannot be self-assigned via public signup)
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('Owner', 'Admin', 'Editor')) default 'Editor',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Security helper to verify current user role without RLS recursion
create or replace function public.current_admin_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.admin_profiles
  where id = auth.uid() and is_active = true
  limit 1;
$$;

-- Prevent public signup from creating Owner/Admin accounts directly
create or replace function public.prevent_public_owner_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'Owner' and exists (select 1 from public.admin_profiles where role = 'Owner') then
    if coalesce(public.current_admin_role(), '') <> 'Owner' then
      raise exception 'Only an existing Owner can assign Owner role.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_public_owner on public.admin_profiles;
create trigger trg_prevent_public_owner
  before insert or update on public.admin_profiles
  for each row execute function public.prevent_public_owner_insert();

-- 2. Site Settings
create table if not exists public.site_settings (
  id text primary key default 'default',
  company_name_ar text not null,
  company_name_en text not null,
  tagline_ar text not null,
  tagline_en text not null,
  email text not null,
  phone text default '',
  location_ar text not null,
  location_en text not null,
  facebook_url text default '',
  logo_url text not null,
  default_lang text not null default 'ar' check (default_lang in ('ar', 'en')),
  updated_at timestamptz not null default now()
);

-- 3. Pages Content (structured JSON payload for editable copy)
create table if not exists public.pages_content (
  id text primary key default 'main',
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- 4. Services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('software', 'infrastructure', 'intelligence')),
  title_ar text not null,
  title_en text not null,
  short_desc_ar text not null,
  short_desc_en text not null,
  problem_ar text not null,
  problem_en text not null,
  solution_ar text not null,
  solution_en text not null,
  benefits_ar jsonb not null default '[]'::jsonb,
  benefits_en jsonb not null default '[]'::jsonb,
  image_url text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);
create index if not exists idx_services_published_order on public.services(is_published, sort_order);

-- 5. Projects (Real projects only, empty by default)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_ar text not null,
  title_en text not null,
  summary_ar text not null,
  summary_en text not null,
  challenge_ar text not null default '',
  challenge_en text not null default '',
  solution_ar text not null default '',
  solution_en text not null default '',
  category_ar text not null,
  category_en text not null,
  category_slug text default 'software',
  client_name text default '',
  completion_year text default '',
  image_url text not null,
  gallery_urls jsonb not null default '[]'::jsonb,
  deliverables_ar jsonb not null default '[]'::jsonb,
  deliverables_en jsonb not null default '[]'::jsonb,
  impact_summary_ar text default '',
  impact_summary_en text default '',
  is_featured boolean not null default false,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.projects add column if not exists category_slug text default 'software';
alter table public.projects add column if not exists gallery_urls jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists deliverables_ar jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists deliverables_en jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists impact_summary_ar text default '';
alter table public.projects add column if not exists impact_summary_en text default '';
alter table public.projects add column if not exists is_featured boolean not null default false;
create index if not exists idx_projects_published on public.projects(is_published, is_featured desc, updated_at desc);

-- 6. FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question_ar text not null,
  question_en text not null,
  answer_ar text not null,
  answer_en text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true
);

-- 7. Inquiries (Strict privacy: public can INSERT only, never SELECT)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 160),
  phone text default '',
  company text default '',
  service_slug text default '',
  message text not null check (char_length(message) between 5 and 3000),
  status text not null default 'new' check (status in ('new', 'in_review', 'resolved', 'archived')),
  created_at timestamptz not null default now()
);
create index if not exists idx_inquiries_status_created on public.inquiries(status, created_at desc);

-- 8. Media Library
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  category text not null default 'general',
  mime_type text not null,
  size_bytes integer default 0,
  license_note text default '',
  created_at timestamptz not null default now()
);

-- 9. SEO Metadata
create table if not exists public.seo_meta (
  id uuid primary key default gen_random_uuid(),
  route_path text not null unique,
  title_ar text not null,
  title_en text not null,
  description_ar text not null,
  description_en text not null,
  og_image_url text default '',
  updated_at timestamptz not null default now()
);

-- 10. Activity Logs (Append-only audit trail for admins)
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text default '',
  details text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_logs_created on public.activity_logs(created_at desc);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.pages_content enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.faqs enable row level security;
alter table public.inquiries enable row level security;
alter table public.media_assets enable row level security;
alter table public.seo_meta enable row level security;
alter table public.activity_logs enable row level security;

-- Public read access for published corporate content
create policy "Public read site_settings" on public.site_settings for select using (true);
create policy "Public read pages_content" on public.pages_content for select using (true);
create policy "Public read published services" on public.services for select using (is_published = true or public.current_admin_role() is not null);
create policy "Public read published projects" on public.projects for select using (is_published = true or public.current_admin_role() is not null);
create policy "Public read published faqs" on public.faqs for select using (is_published = true or public.current_admin_role() is not null);
create policy "Public read media_assets" on public.media_assets for select using (true);
create policy "Public read seo_meta" on public.seo_meta for select using (true);

-- Public write access ONLY for validated contact inquiries (zero read access!)
create policy "Public submit inquiry" on public.inquiries for insert with check (true);

-- Admin read/write access (Owner, Admin, Editor)
create policy "Admins manage site_settings" on public.site_settings for all
  using (public.current_admin_role() in ('Owner', 'Admin'))
  with check (public.current_admin_role() in ('Owner', 'Admin'));

create policy "Staff manage pages_content" on public.pages_content for all
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'))
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));

create policy "Staff manage services" on public.services for all
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'))
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));

create policy "Staff manage projects" on public.projects for all
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'))
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));

create policy "Staff manage faqs" on public.faqs for all
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'))
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));

create policy "Staff manage media_assets" on public.media_assets for all
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'))
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));

create policy "Staff manage seo_meta" on public.seo_meta for all
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'))
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));

create policy "Staff read/update inquiries" on public.inquiries for select
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));
create policy "Admins update/delete inquiries" on public.inquiries for update
  using (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));
create policy "Admins delete inquiries" on public.inquiries for delete
  using (public.current_admin_role() in ('Owner', 'Admin'));

-- Activity logs: Staff can insert & read, nobody can edit/delete
create policy "Staff insert activity_logs" on public.activity_logs for insert
  with check (public.current_admin_role() in ('Owner', 'Admin', 'Editor'));
create policy "Admins read activity_logs" on public.activity_logs for select
  using (public.current_admin_role() in ('Owner', 'Admin'));

-- Admin profiles: Users read own profile, Owner/Admin manage non-Owner profiles
create policy "Users read own profile or Owner/Admin read all" on public.admin_profiles for select
  using (auth.uid() = id or public.current_admin_role() in ('Owner', 'Admin'));
create policy "Owner manage admin_profiles" on public.admin_profiles for all
  using (public.current_admin_role() = 'Owner')
  with check (public.current_admin_role() = 'Owner');

-- ==========================================
-- STORAGE BUCKET FOR MEDIA LIBRARY
-- ==========================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do nothing;

create policy "Public read media bucket" on storage.objects for select
  using (bucket_id = 'media');
create policy "Staff upload media bucket" on storage.objects for insert
  with check (bucket_id = 'media' and public.current_admin_role() in ('Owner', 'Admin', 'Editor'));
create policy "Admins delete media bucket" on storage.objects for delete
  using (bucket_id = 'media' and public.current_admin_role() in ('Owner', 'Admin'));
