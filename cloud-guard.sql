-- v1.38 กันข้อมูลหายฝั่งคลาวด์ (รันครั้งเดียวใน Supabase → SQL Editor)
-- ไม่ให้การบันทึกครั้งเดียวลบรายการทั้งหมด (หรือเกิน 80% ของชุดที่มี ≥ 50 รายการ)
-- ป้องกันกรณีเครื่องที่ยังเปิดเว็บเวอร์ชันเก่าค้างไว้ส่งข้อมูลว่างขึ้นมาทับ
create or replace function public.guard_wipe() returns trigger
language plpgsql as
$$ declare n int; m int;
begin
  if jsonb_typeof(old.value) = 'array' and jsonb_typeof(new.value) = 'array' then
    n := jsonb_array_length(old.value); m := jsonb_array_length(new.value);
    if (m = 0 and n >= 5) or (n >= 50 and m < n * 0.2) then
      raise exception 'guard_wipe: % จะเหลือ % จาก % รายการ — ไม่อนุญาต', old.key, m, n;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_wipe on public.app_data;
create trigger guard_wipe before update on public.app_data for each row execute function public.guard_wipe();
