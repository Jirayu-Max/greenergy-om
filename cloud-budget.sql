-- ═══ 💰 Budget control (v1.41) — จำกัดคนที่อ่าน/แก้งบประมาณได้ ═══
-- วิธีใช้: Supabase → SQL Editor → วางทั้งไฟล์ → Run (ครั้งเดียว รันซ้ำได้ ไม่กระทบข้อมูลเดิม)
-- อ่านได้: ผู้ดูแลระบบ และผู้ใช้ที่ติ๊กแท็บ "Budget control" ใน 👥 จัดการผู้ใช้
-- เพิ่ม/แก้ได้: ผู้ดูแลระบบเท่านั้น
begin;

create or replace function public.can_budget() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'admin' or 'budget' = any(coalesce(tabs, '{}'::text[])) from public.profiles where id = auth.uid()), false) $$;
revoke all on function public.can_budget() from public, anon;
grant execute on function public.can_budget() to authenticated;

-- restrictive = ต้องผ่านเพิ่มจากนโยบายเดิม (รัน cloud-setup.sql ซ้ำก็ไม่หลุด)
drop policy if exists "budget_select" on public.app_data;
create policy "budget_select" on public.app_data as restrictive for select to authenticated using (key <> 'budget' or public.can_budget());
drop policy if exists "budget_insert" on public.app_data;
create policy "budget_insert" on public.app_data as restrictive for insert to authenticated with check (key <> 'budget' or public.my_role() = 'admin');
drop policy if exists "budget_update" on public.app_data;
create policy "budget_update" on public.app_data as restrictive for update to authenticated using (key <> 'budget' or public.my_role() = 'admin') with check (key <> 'budget' or public.my_role() = 'admin');

commit;

-- ตรวจผล: ต้องได้ 3 แถว และ permissive = RESTRICTIVE
select policyname, permissive, cmd from pg_policies where schemaname = 'public' and tablename = 'app_data' and policyname like 'budget_%' order by 1;
