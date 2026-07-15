-- 立可檢 地獄體質測驗 — Supabase schema
-- 用法：Supabase 主控台 → SQL Editor → 貼上整段 → Run。（不需要任何金鑰）
--
-- 安全模型：
--   前端網頁用「anon public key」寫入。兩張表都開 Row Level Security，
--   而且只給 anon 角色 INSERT，不給讀取／修改／刪除。
--   所以 anon key 放在網頁原始碼裡是安全的：外人最多只能新增一列，
--   看不到、也改不了任何既有資料。

-- 1) 作答紀錄：每完成一次測驗就一列（包含沒有預約的人）
create table if not exists public.quiz_responses (
  id           bigint generated always as identity primary key,  -- 自動流水號 = 「編號」
  created_at   timestamptz not null default now(),
  session_id   text,          -- 一次造訪一組，用來把「預約」對回這筆作答
  gender       text,
  result_type  text,          -- 體質代碼，如 bed / god / fairy…
  result_name  text,          -- 體質中文名，如 大床守護神
  answers      jsonb,         -- 每題選的選項 index（0–3）
  news         boolean default false,
  email        text
);

-- 2) 預約名單：每送出一次預約就一列
create table if not exists public.bookings (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  session_id   text,
  name         text,
  phone        text,
  email        text,
  result_type  text,
  result_name  text
);

-- 開啟 Row Level Security
alter table public.quiz_responses enable row level security;
alter table public.bookings       enable row level security;

-- 只允許匿名角色「新增」，不開讀／改／刪
drop policy if exists "anon insert quiz_responses" on public.quiz_responses;
drop policy if exists "anon insert bookings"       on public.bookings;
create policy "anon insert quiz_responses"
  on public.quiz_responses for insert to anon with check (true);
create policy "anon insert bookings"
  on public.bookings for insert to anon with check (true);

-- 明確授與 INSERT（RLS 仍會把關；identity 主鍵由系統產生，不需序列權限）
grant insert on public.quiz_responses to anon, authenticated;
grant insert on public.bookings       to anon, authenticated;
