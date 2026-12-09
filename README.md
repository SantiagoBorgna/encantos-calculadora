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
- `npm run verificar-rls`: comprueba que sin iniciar sesión no se pueda leer ni escribir nada en Supabase y que el registro público esté deshabilitado.

## Base de datos (Supabase)

Las migraciones están en `supabase/migrations/` y se corren a mano, en orden, desde **Supabase > SQL Editor**.

- `0001_esquema_inicial.sql`: todas las tablas del spec, con RLS (cada usuaria solo ve sus datos).
- `0002_cantidades_rapidas.sql`: cantidades rápidas por defecto 1, 5, 10, 15, 20 y 30.
- `0003_esencia_y_unidades.sql`: unidad "cm" (insumos por metro) y cm³ de esencia por kg de cera en Ajustes.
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
