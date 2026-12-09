-- Calculadora Encantos: esquema inicial (todas las tablas del spec v1).
-- Correr una sola vez en Supabase > SQL Editor.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.categoria_insumo as enum
  ('cera', 'esencia', 'avio', 'contenedor', 'packaging', 'papeleria');

create type public.unidad_base as enum ('g', 'ml', 'unidad');

create type public.tipo_calculo as enum ('calculo', 'venta');

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- insumos
-- ---------------------------------------------------------------------------
create table public.insumos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria public.categoria_insumo not null,
  nombre text not null check (length(trim(nombre)) > 0),
  unidad_base public.unidad_base not null,
  -- Cuánto trae la presentación, en unidad base (1 kg -> 1000 g). En papelería: cantidad de hojas.
  presentacion_cantidad numeric not null check (presentacion_cantidad > 0),
  -- Unidad en la que se cargó la presentación (kg, g, l, ml, unidad, hoja). Solo para mostrar/editar.
  presentacion_unidad text not null,
  precio_presentacion numeric not null check (precio_presentacion >= 0),
  -- Solo papelería: etiquetas/tarjetas por hoja.
  rendimiento numeric check (rendimiento is null or rendimiento > 0),
  activo boolean not null default true,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint papeleria_con_rendimiento
    check (categoria <> 'papeleria' or rendimiento is not null)
);

create index insumos_user_idx on public.insumos (user_id, categoria, nombre);

-- ---------------------------------------------------------------------------
-- configuracion (una fila por usuario)
-- ---------------------------------------------------------------------------
create table public.configuracion (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  porcentaje_mano_obra_default numeric not null default 50 check (porcentaje_mano_obra_default >= 0),
  cantidades_rapidas integer[] not null default '{1,30,50,70}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- plantillas + plantilla_items
-- ---------------------------------------------------------------------------
create table public.plantillas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  porcentaje_mano_obra numeric check (porcentaje_mano_obra is null or porcentaje_mano_obra >= 0),
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plantilla_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plantilla_id uuid not null references public.plantillas (id) on delete cascade,
  -- restrict: un insumo usado en una plantilla no se puede borrar (se archiva).
  insumo_id uuid not null references public.insumos (id) on delete restrict,
  cantidad numeric not null check (cantidad > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index plantilla_items_plantilla_idx on public.plantilla_items (plantilla_id);
create index plantilla_items_insumo_idx on public.plantilla_items (insumo_id);

-- ---------------------------------------------------------------------------
-- calculos (historial) + calculo_items (precios congelados)
-- ---------------------------------------------------------------------------
create table public.calculos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  tipo public.tipo_calculo not null default 'calculo',
  porcentaje_mano_obra numeric not null,
  precio_unitario_manual numeric,
  cantidad integer not null default 1 check (cantidad > 0),
  costo_materiales_unitario numeric not null,
  precio_unitario numeric not null,
  ganancia_unitaria numeric not null,
  costo_total numeric not null,
  precio_total numeric not null,
  ganancia_total numeric not null,
  cliente text,
  fecha_venta date,
  plantilla_id uuid references public.plantillas (id) on delete set null,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index calculos_user_idx on public.calculos (user_id, created_at desc);

create table public.calculo_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  calculo_id uuid not null references public.calculos (id) on delete cascade,
  -- restrict: un insumo usado en el historial no se puede borrar (se archiva).
  insumo_id uuid references public.insumos (id) on delete restrict,
  nombre_snapshot text not null,
  categoria_snapshot public.categoria_insumo not null,
  unidad_snapshot public.unidad_base not null,
  costo_unitario_snapshot numeric not null,
  cantidad numeric not null check (cantidad > 0),
  subtotal numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index calculo_items_calculo_idx on public.calculo_items (calculo_id);
create index calculo_items_insumo_idx on public.calculo_items (insumo_id);

-- ---------------------------------------------------------------------------
-- Triggers updated_at, permisos y RLS (user_id = auth.uid()) en todas las tablas
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'insumos', 'configuracion', 'plantillas', 'plantilla_items', 'calculos', 'calculo_items'
  ]
  loop
    execute format(
      'create trigger %1$s_updated_at before update on public.%1$I
         for each row execute function public.set_updated_at()', t);

    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);

    execute format('alter table public.%I enable row level security', t);

    execute format(
      'create policy "%1$s: solo la dueña" on public.%1$I
         for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;
