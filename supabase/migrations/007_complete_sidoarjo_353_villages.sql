-- ============================================================================
-- MIGRATION 007: MELENGKAPI DATA RESMI 322 DESA & 31 KELURAHAN SIDOARJO (353)
-- Idempoten & aman dijalankan ulang di Supabase SQL Editor.
-- ============================================================================

with extra_villages (district_code, village_name, village_type) as (
  values
    -- 35.15.04 Porong (+3 Kelurahan, +1 Desa -> 6 Kelurahan + 13 Desa = 19)
    ('35.15.04', 'Jatirejo', 'KELURAHAN'::public.village_type),
    ('35.15.04', 'Mindi', 'KELURAHAN'::public.village_type),
    ('35.15.04', 'Siring', 'KELURAHAN'::public.village_type),
    ('35.15.04', 'Renokenongo', 'DESA'::public.village_type),

    -- 35.15.05 Jabon (+2 Desa -> 15 Desa)
    ('35.15.05', 'Besuki', 'DESA'::public.village_type),
    ('35.15.05', 'Pejarakan', 'DESA'::public.village_type),

    -- 35.15.06 Tanggulangin (+1 Desa -> 19 Desa)
    ('35.15.06', 'Kedungbendo', 'DESA'::public.village_type)
)
insert into public.villages (district_id, name, type)
select d.id, ev.village_name, ev.village_type
from extra_villages ev
join public.districts d on d.code = ev.district_code
on conflict (district_id, name) do update
  set type = excluded.type;
