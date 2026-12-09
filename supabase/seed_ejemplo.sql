-- OPCIONAL: carga los 9 insumos del ejemplo del spec (precios inventados, solo para probar).
-- 1. Reemplazá el email de abajo por el de la cuenta con la que vas a probar.
-- 2. Corré el script en Supabase > SQL Editor.
-- Para borrarlos después: ver el final del archivo.

with u as (
  select id from auth.users where email = 'REEMPLAZAR@EJEMPLO.COM'
)
insert into public.insumos
  (user_id, categoria, nombre, unidad_base, presentacion_cantidad, presentacion_unidad, precio_presentacion, rendimiento, notas)
select u.id, v.categoria::public.categoria_insumo, v.nombre, v.unidad_base::public.unidad_base,
       v.cantidad, v.unidad, v.precio, v.rendimiento, '[ejemplo]'
from u, (values
  ('cera',       'Cera de soja común',   'g',      1000, 'kg',     12000, null::numeric),
  ('cera',       'Cera APF',             'g',      1000, 'kg',     18000, null),
  ('esencia',    'Esencia vainilla',     'ml',     100,  'ml',     9000,  null),
  ('avio',       'Pabilo',               'unidad', 1,    'unidad', 150,   null),
  ('avio',       'Ojalillo',             'unidad', 1,    'unidad', 50,    null),
  ('avio',       'Sticker de seguridad', 'unidad', 1,    'unidad', 40,    null),
  ('contenedor', 'Frasco 200 cc',        'unidad', 1,    'unidad', 1200,  null),
  ('packaging',  'Caja cubo 10×10×10',   'unidad', 1,    'unidad', 800,   null),
  ('papeleria',  'Hoja A4 etiquetas',    'unidad', 1,    'hoja',   300,   12)
) as v(categoria, nombre, unidad_base, cantidad, unidad, precio, rendimiento);

-- Para borrar los insumos de ejemplo:
-- delete from public.insumos where notas = '[ejemplo]';
