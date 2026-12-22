-- =========================================================================
-- RadClear PH — Supabase Schema & RA 10173 Row-Level Security (RLS)
-- NOTE: If your SQL Editor only permits one statement at a time, run each
-- statement below individually.
-- =========================================================================

-- 1. Cases Table
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  case_code text unique not null,
  tier text not null check (tier in ('tier1', 'tier2')),
  modality text not null,
  amount_php integer not null check (amount_php > 0),
  patient_email text not null,
  patient_mobile text,
  payment_method text not null default 'QR Ph',
  file_storage_key text,
  status text not null default 'pending_verification'
    check (status in ('pending_verification', 'under_review', 'delivered')),
  assigned_physician text,
  physician_creds text,
  report_pdf_key text,
  consent_privacy boolean not null default true,
  consent_ai boolean not null default true,
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  delivered_at timestamptz
);

-- 2. B2B Clinic Overflow Inquiries Table
create table if not exists public.b2b_inquiries (
  id uuid primary key default gen_random_uuid(),
  clinic_name text not null,
  work_email text not null,
  monthly_volume text not null,
  preferred_tat text not null default 'Under 24 hrs (Standard SLA)',
  contact_name text not null default '',
  contact_phone text not null default '',
  modality_mix text not null,
  created_at timestamptz not null default now()
);

-- 3. Enable Row-Level Security (RA 10173 Privacy)
alter table public.cases enable row level security;
alter table public.b2b_inquiries enable row level security;

-- Public INSERT only (NO public SELECT on cases or b2b_inquiries)
create policy "Public can submit cases"
  on public.cases
  for insert
  to anon, authenticated
  with check (consent_privacy = true and consent_ai = true);

create policy "Public can submit B2B inquiries"
  on public.b2b_inquiries
  for insert
  to anon, authenticated
  with check (true);

-- 4. RA 10173 Dual-Factor Case Lookup View (requires matching x-case-code AND x-patient-email headers)
create or replace view public.track_case_view as
select
  c.case_code,
  c.patient_email,
  c.tier,
  c.modality,
  c.amount_php,
  c.payment_method,
  c.status,
  case
    when (c.tier = 'tier2' and c.status in ('under_review', 'delivered'))
      or (c.tier = 'tier1' and c.status = 'delivered')
    then c.assigned_physician
    else null
  end as assigned_physician,
  case
    when (c.tier = 'tier2' and c.status in ('under_review', 'delivered'))
      or (c.tier = 'tier1' and c.status = 'delivered')
    then c.physician_creds
    else null
  end as physician_creds,
  c.report_pdf_key,
  c.created_at,
  c.verified_at,
  c.delivered_at
from public.cases c
where upper(c.case_code) = upper(trim(coalesce(json_extract_path_text(cast(nullif(current_setting('request.headers', true), '') as json), 'x-case-code'), '')))
  and lower(c.patient_email) = lower(trim(coalesce(json_extract_path_text(cast(nullif(current_setting('request.headers', true), '') as json), 'x-patient-email'), '')))
  and length(c.case_code) > 0
limit 1;

-- 5. Private Storage Bucket for Signed PDF Reports (15-min signed URLs)
insert into storage.buckets (id, name, public)
values ('radclear-reports', 'radclear-reports', false)
on conflict (id) do nothing;

-- =========================================================================
-- 6. Radiologist Admin RLS Policies (restricted to terenceburgo@gmail.com)
-- Replace email if you create your Supabase Auth user with a different address.
-- =========================================================================
create policy "Admin can read all cases"
  on public.cases
  for select
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com');

create policy "Admin can update cases"
  on public.cases
  for update
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com');

create policy "Admin can delete cases"
  on public.cases
  for delete
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com');

create policy "Admin can read B2B inquiries"
  on public.b2b_inquiries
  for select
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com');

create policy "Admin can delete B2B inquiries"
  on public.b2b_inquiries
  for delete
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com');

-- =========================================================================
-- 7. Storage Policies for Private `radclear-reports` Bucket
-- =========================================================================
create policy "Admin can upload report PDFs"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'radclear-reports'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com'
  );

create policy "Admin can read report PDFs"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'radclear-reports'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com'
  );

create policy "Admin can delete report PDFs"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'radclear-reports'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'terenceburgo@gmail.com'
  );

create policy "Patient can sign delivered report PDF"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'radclear-reports'
    and exists (
      select 1
      from public.track_case_view v
      where v.report_pdf_key = storage.objects.name
        and v.status = 'delivered'
    )
  );
