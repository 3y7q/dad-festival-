-- =============================================================
-- مهرجان الضاد – مخطط قاعدة بيانات Supabase
-- شغّلي هذا الملف كاملًا من: Supabase → SQL Editor → New query → Run
-- =============================================================

-- 1) المعلمات المصرّح لهن بدخول لوحة التحكم (بالبريد الإلكتروني)
create table if not exists public.admins (
  email text primary key
);

-- دالة تتحقق أن المستخدمة الحالية معلمة مصرّح لها
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) إعدادات الموقع وبنك الأسئلة (صف واحد)
create table if not exists public.app_config (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 3) نتائج الطالبات
create table if not exists public.results (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 4) قائمة أسماء الطالبات (خاصة بالمعلمة)
create table if not exists public.roster (
  id bigint generated always as identity primary key,
  name text not null,
  grade int not null check (grade between 1 and 6)
);

alter table public.admins     enable row level security;
alter table public.app_config enable row level security;
alter table public.results    enable row level security;
alter table public.roster     enable row level security;

-- الإعدادات: يقرؤها الجميع (الطالبات يحتجن الأسئلة والهوية)، وتعدّلها المعلمة فقط
drop policy if exists "config read" on public.app_config;
create policy "config read" on public.app_config for select using (true);
drop policy if exists "config write" on public.app_config;
create policy "config write" on public.app_config for all
  using (public.is_admin()) with check (public.is_admin());

-- النتائج: لا يقرؤها ولا يحذفها إلا المعلمة (لا تُعرض أسماء الطالبات للعامة)
drop policy if exists "results admin read" on public.results;
create policy "results admin read" on public.results for select using (public.is_admin());
drop policy if exists "results admin delete" on public.results;
create policy "results admin delete" on public.results for delete using (public.is_admin());

-- القائمة: للمعلمة فقط
drop policy if exists "roster admin" on public.roster;
create policy "roster admin" on public.roster for all
  using (public.is_admin()) with check (public.is_admin());

-- admins: للمعلمة فقط (القراءة)
drop policy if exists "admins read" on public.admins;
create policy "admins read" on public.admins for select using (public.is_admin());

-- الطالبات يرسلن نتائجهن عبر هذه الدالة فقط (إدراج أو تحديث سجلها بمعرّفه العشوائي السري)
create or replace function public.submit_result(payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  rid text := payload ->> 'id';
begin
  if rid is null or length(rid) < 16 or length(rid) > 64 then
    raise exception 'invalid id';
  end if;
  if length(payload::text) > 20000 then
    raise exception 'payload too large';
  end if;
  insert into public.results (id, data, updated_at)
  values (rid, payload, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
end;
$$;
revoke all on function public.submit_result(jsonb) from public;
grant execute on function public.submit_result(jsonb) to anon, authenticated;

-- =============================================================
-- بعد التشغيل:
-- 1) Authentication → Users → Add user: أنشئي حساب المعلمة (بريد + كلمة مرور)
-- 2) أضيفي بريدها هنا (غيّري البريد):
--    insert into public.admins (email) values ('teacher@example.com');
-- 3) Authentication → Sign In / Providers: عطّلي "Allow new users to sign up"
-- =============================================================
