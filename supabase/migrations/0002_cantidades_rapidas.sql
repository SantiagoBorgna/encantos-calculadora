-- Cantidades rápidas del simulador por defecto: 1, 5, 10, 15, 20 y 30 (antes 1, 30, 50, 70).
alter table public.configuracion
  alter column cantidades_rapidas set default '{1,5,10,15,20,30}';

-- Si ya existe una configuración con el valor viejo por defecto, se pasa al nuevo.
update public.configuracion
  set cantidades_rapidas = '{1,5,10,15,20,30}'
  where cantidades_rapidas = '{1,30,50,70}';
