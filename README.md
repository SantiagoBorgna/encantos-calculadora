# Calculadora Encantos

App web para calcular costos y precios de las velas de Encantos. La especificación completa está en [SPEC.md](SPEC.md).

Stack: React + Vite + JavaScript, Tailwind CSS, Supabase (base de datos y login) y Vercel.

## Correr en local

```bash
npm install
cp .env.example .env.local   # y completar VITE_SUPABASE_ANON_KEY con la publishable key
npm run dev
```

- `npm test`: tests de la lógica de cálculo (Vitest).
- `npm run build`: build de producción en `dist/`.

## Base de datos (Supabase)

Las migraciones están en `supabase/migrations/` y se corren a mano, en orden, desde **Supabase > SQL Editor**.

- `0001_esquema_inicial.sql`: todas las tablas del spec, con RLS (cada usuaria solo ve sus datos).
- `supabase/seed_ejemplo.sql` (opcional): carga los 9 insumos del ejemplo del spec para probar.

El registro público está deshabilitado: las cuentas se crean a mano desde **Authentication > Users**.

## Estructura

```
src/
  lib/          lógica pura (insumos.js, formato.js) + acceso a Supabase
  components/   piezas de UI reutilizables
  pages/        una por sección (Insumos, Ajustes, Login…)
supabase/       migraciones SQL y datos de ejemplo
```
