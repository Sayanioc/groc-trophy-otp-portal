-- Run once in Supabase SQL Editor. No public policies are created: the Next.js server uses the service-role key.
create table if not exists public.winner_results (
  result_id text primary key,
  category text not null,
  event text not null,
  event_type text not null,
  position text not null,
  participants jsonb not null check (jsonb_array_length(participants) between 1 and 2),
  guardians jsonb not null default '[]'::jsonb,
  primary_mobile_e164 text not null,
  required_photo_count integer not null check (required_photo_count in (1,2)),
  is_active boolean not null default false,
  source_row integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists winner_results_mobile_idx on public.winner_results(primary_mobile_e164) where is_active=true;

create table if not exists public.trophy_submissions (
  result_id text primary key references public.winner_results(result_id) on delete cascade,
  submission_id text unique not null,
  revision integer not null default 1,
  first_submitted_at timestamptz not null,
  submitted_at timestamptz not null,
  status text not null check (status in ('Received','Approved','Replacement Required','Rejected')),
  verified_phone text not null,
  uploader_name text not null,
  note text,
  consent_at timestamptz not null
);
create table if not exists public.submission_photos (
  id bigint generated always as identity primary key,
  result_id text not null references public.trophy_submissions(result_id) on delete cascade,
  participant_index integer not null check (participant_index in (0,1)),
  participant_name text not null,
  original_path text not null,
  print_path text not null,
  sha256 text not null,
  perceptual_hash text not null,
  width integer not null,
  height integer not null,
  unique(result_id,participant_index)
);
create table if not exists public.otp_audit (
  id bigint generated always as identity primary key,
  phone_hash text not null,
  ip_hash text not null,
  action text not null,
  created_at timestamptz not null default now()
);
create index if not exists otp_audit_phone_time_idx on public.otp_audit(phone_hash,created_at desc);
create index if not exists otp_audit_ip_time_idx on public.otp_audit(ip_hash,created_at desc);

alter table public.winner_results enable row level security;
alter table public.trophy_submissions enable row level security;
alter table public.submission_photos enable row level security;
alter table public.otp_audit enable row level security;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('trophy-photos','trophy-photos',false,10485760,array['image/jpeg']::text[]) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
