-- Ajustes del 9-dic:
-- 1) Nueva unidad base "cm" para insumos que se compran por metro (cintas, cordones…).
alter type public.unidad_base add value if not exists 'cm';

-- 2) Proporción de esencia: cm³ por cada kg de cera (por defecto 15).
alter table public.configuracion
  add column if not exists esencia_cm3_por_kg numeric not null default 15
  check (esencia_cm3_por_kg >= 0);
