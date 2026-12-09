# Calculadora Encantos — Especificación v1

> Documento guía para desarrollar la app. Está pensado para que Claude Code (u otra persona) lo lea y trabaje fase por fase.
> **Regla de trabajo:** antes de escribir código de una fase, revisar la sección "Supuestos y preguntas abiertas" y confirmar con Santi lo que siga pendiente.

---

## 1. Contexto

**Encantos** es una pyme que fabrica y vende velas artesanales. Hoy calcula costos y precios a mano. Necesita una app web chica que:

1. Guarde los precios de todos sus insumos y permita actualizarlos fácil (hay inflación, cambian seguido).
2. Calcule el costo de materiales de una vela a partir de los gramos de cera, la esencia y los demás insumos.
3. Sume la mano de obra (por defecto 50 % sobre materiales, editable) y dé el precio final.
4. Simule pedidos mayoristas (souvenirs / eventos) para distintas cantidades.
5. Permita guardar **plantillas** (recetas de vela reutilizables) que siempre usan los precios actuales.
6. Guarde un historial de cálculos y ventas para reutilizarlos.

**Usuaria:** una sola persona. La usa desde el celular y la PC, con los datos sincronizados.

### Fuera de alcance en v1
- Cálculo de cera **por molde/volumen** (solo por peso en gramos).
- KPIs, gráficos y reportes de ganancias.
- Control de stock de insumos.
- Múltiples usuarios o roles.
- Impuestos, comisiones de cobro y costos de envío.
- Costos por lote en pedidos mayoristas (todo se cuenta por vela).
- Merma o desperdicio de cera/esencia.
- Redondeo automático del precio (lo redondean a mano si hace falta).
- Descuentos por volumen automáticos (el % se ajusta a mano).
- Estado de cobro, seña o medio de pago en las ventas.

---

## 2. Stack propuesto

| Pieza | Elección | Motivo |
|---|---|---|
| Frontend | React + JavaScript + Vite | Simple, SPA, buen soporte. |
| Estilos | Tailwind CSS | Mobile-first rápido. |
| Base de datos + login | Supabase (Postgres + Auth), plan gratis | Sincroniza móvil/PC, login incluido, gratis. |
| Hosting | Vercel, plan Hobby (gratis) | Deploy automático desde GitHub. |
| Tests | Vitest para la lógica de cálculo | Los cálculos son el corazón de la app. |

Notas:
- Toda la lógica de cálculo va en un módulo puro (`src/lib/calculos.js` o similar), sin dependencias de UI ni de Supabase, con tests unitarios que reproduzcan el ejemplo de la sección 5.
- Supabase gratis **pausa el proyecto tras ~7 días sin uso**; se reactiva desde el panel. Para una app de uso frecuente no debería pasar, pero conviene saberlo.
- Moneda: pesos argentinos (ARS). Formato `$ 12.345,67` (locale `es-AR`).

---

## 3. Modelo de datos

Todas las tablas tienen `id uuid`, `user_id uuid` (dueño, para RLS), `created_at` y `updated_at`.

### 3.1 `insumos`

| Campo | Tipo | Descripción |
|---|---|---|
| `categoria` | enum | `cera`, `esencia`, `avio`, `contenedor`, `packaging`, `papeleria` |
| `nombre` | text | Ej. "Cera de soja común", "Esencia vainilla", "Frasco 200 cc" |
| `unidad_base` | enum | `g`, `ml` o `unidad`. Es la unidad en la que se usa en una vela. |
| `presentacion_cantidad` | numeric | Cuánto trae lo que se compra, **en unidad base**. Ej. 1 kg → 1000; 100 ml → 100; 1 frasco → 1. |
| `precio_presentacion` | numeric | Precio pagado por esa presentación. |
| `rendimiento` | numeric, nullable | Solo papelería por hoja: cuántas etiquetas/tarjetas entran por hoja. |
| `activo` | bool | Para "archivar" sin borrar (los cálculos viejos lo referencian). |
| `notas` | text, nullable | Proveedor, medida, etc. |

**Costo unitario (derivado, no se guarda):**
- General: `costo_unitario = precio_presentacion / presentacion_cantidad` → $/g, $/ml o $/unidad.
- Papelería por hoja: `costo_unitario = precio_hoja / rendimiento` → $/etiqueta.

En la UI se ingresa la presentación en la unidad cómoda (kg, g, l, ml, unidad, hoja) y se convierte a unidad base al guardar (kg→×1000 g, l→×1000 ml).

Categorías y unidad base esperada:

| Categoría | Ejemplos | Unidad base |
|---|---|---|
| cera | Soja común, APF, endurecedor vegetal | g |
| esencia | Fragancias | ml o g (1 ml = 1 g) |
| avio | Pabilos, ojalillos, stickers de seguridad | unidad |
| contenedor | Frascos, vasos, bases | unidad |
| packaging | Cajas (ej. cubo 10×10×10), bolsas, papel seda, cintas | unidad |
| papeleria | Hoja A4 de etiquetas/tarjetas | unidad (= etiqueta), con `rendimiento` |

### 3.2 `configuracion` (una fila por usuario)

| Campo | Default |
|---|---|
| `porcentaje_mano_obra_default` | 50 |
| `cantidades_rapidas` | `[1, 5, 10, 15, 20, 30]` |

### 3.3 `plantillas` (recetas reutilizables, sin precios congelados)

| Campo | Tipo | Descripción |
|---|---|---|
| `nombre` | text | Ej. "Vela frasco 200 g" |
| `porcentaje_mano_obra` | numeric, nullable | Si es null, se usa el default de Ajustes. |
| `notas` | text, nullable | |

### 3.4 `plantilla_items`

| Campo | Tipo | Descripción |
|---|---|---|
| `plantilla_id` | uuid FK | |
| `insumo_id` | uuid FK | Insumo a usar. |
| `cantidad` | numeric | Gramos, ml o unidades por vela. |

Una plantilla **no guarda precios**: al cargarla, cada línea toma el costo unitario actual del insumo. Si un insumo de la plantilla está archivado, se avisa al cargarla.

**Plantilla vs. historial:** la plantilla es "cómo se hace esta vela" (siempre a precio de hoy). El historial es "cuánto costaba y a cuánto se vendió en ese momento" (precios congelados).

### 3.5 `calculos` (historial; un cálculo puede ser también una venta)

| Campo | Tipo | Descripción |
|---|---|---|
| `nombre` | text | Ej. "Vela frasco 200 g vainilla" |
| `tipo` | enum | `calculo` o `venta` |
| `porcentaje_mano_obra` | numeric | El % usado. |
| `precio_unitario_manual` | numeric, nullable | Si se probó un precio de venta en vez de un %. |
| `cantidad` | int | Unidades del lote (1 si es una sola vela). |
| `costo_materiales_unitario` | numeric | **Congelado** al guardar. |
| `precio_unitario` | numeric | Congelado. |
| `ganancia_unitaria` | numeric | Congelado. |
| `costo_total`, `precio_total`, `ganancia_total` | numeric | Congelados (unitario × cantidad). |
| `cliente` | text, nullable | Solo ventas. |
| `fecha_venta` | date, nullable | Solo ventas. |
| `plantilla_id` | uuid FK, nullable | Plantilla de origen, si se partió de una. |
| `notas` | text, nullable | |

### 3.6 `calculo_items` (líneas de cada cálculo, con precios congelados)

| Campo | Tipo | Descripción |
|---|---|---|
| `calculo_id` | uuid FK | |
| `insumo_id` | uuid FK, nullable | Referencia al insumo actual (puede quedar archivado). |
| `nombre_snapshot` | text | Nombre del insumo al momento de guardar. |
| `categoria_snapshot` | enum | |
| `unidad_snapshot` | enum | g / ml / unidad |
| `costo_unitario_snapshot` | numeric | $ por unidad base al momento de guardar. |
| `cantidad` | numeric | Gramos, ml o unidades usados **por vela**. |
| `subtotal` | numeric | `cantidad × costo_unitario_snapshot` |

**Regla clave:** al guardar, se copian nombre y costo unitario de cada insumo. Si después cambia el precio de la cera, los cálculos viejos **no cambian**.

### 3.7 Seguridad
- Row Level Security activado en todas las tablas: `user_id = auth.uid()`.
- Registro público deshabilitado en Supabase; la cuenta de la usuaria se crea a mano desde el panel.

---

## 4. Pantallas

Navegación mobile-first: barra inferior en celular, lateral en PC. Cinco secciones: **Calcular**, **Plantillas**, **Historial**, **Insumos**, **Ajustes**.

### 4.1 Login
- Email + contraseña. Sesión persistente (no pedir login cada vez).
- Botón "Cerrar sesión" en Ajustes.

### 4.2 Insumos
- Lista agrupada por categoría (pestañas o secciones plegables), con buscador.
- Cada fila: nombre, precio de la presentación, y costo unitario calculado (ej. "$ 12,00 / g").
- Alta/edición en formulario: categoría, nombre, presentación (cantidad + unidad cómoda), precio, y para papelería "etiquetas por hoja".
- Edición rápida de precio desde la lista (es lo que más se va a usar).
- Archivar en lugar de borrar si el insumo se usó en algún cálculo.
- Mostrar "actualizado el dd/mm" para saber qué precios están viejos.

### 4.3 Calcular (calculadora de vela + mano de obra + simulador)
Una sola pantalla con tres bloques, recalculando en vivo:

**Bloque A — Materiales por vela**
- Botón "Cargar plantilla": llena las líneas con la receta elegida y los precios actuales. Se puede editar después sin modificar la plantilla.
- Agregar líneas eligiendo insumo (selector con búsqueda, filtrado por categoría) y cantidad:
  - Ceras: gramos (se pueden combinar varias, ej. soja + APF + endurecedor).
  - Esencia: ml/g por vela.
  - Avíos, contenedor, packaging, etiquetas: unidades.
- Cada línea muestra su subtotal. Abajo: **Costo de materiales por vela**.
- Ayuda opcional: mostrar total de gramos de cera y % de esencia sobre la cera (informativo).

**Bloque B — Mano de obra y precio**
- Campo "% mano de obra" con el default de Ajustes (50 %).
- Muestra: mano de obra $ por vela, **precio final por vela**.
- Alternativa: escribir un **precio de venta** y que calcule el % resultante y la ganancia. Los dos campos están vinculados (cambiar uno actualiza el otro).

**Bloque C — Simulador mayorista**
- Botones rápidos 1 / 5 / 10 / 15 / 20 / 30 (editables en Ajustes) + campo de cantidad libre.
- Tabla con la cantidad elegida (o las cuatro a la vez en PC):
  costo del lote, costo por unidad, precio al cliente (unitario y total), ganancia neta (unitaria y total).

**Acciones:** "Guardar en historial" (pide nombre), "Registrar como venta" (pide además cliente, fecha y cantidad) y "Guardar como plantilla" (guarda líneas y cantidades, sin precios; si se partió de una plantilla, ofrece actualizarla o crear una nueva).

### 4.4 Plantillas
- Lista con nombre y **costo de materiales y precio a valores de hoy** (calculados en vivo).
- Ver/editar líneas y cantidades, renombrar, duplicar, borrar con confirmación.
- "Usar": abre la calculadora con la plantilla cargada.

### 4.5 Historial
- Lista por fecha, filtros: todos / cálculos / ventas, y búsqueda por nombre o cliente.
- Cada fila: nombre, tipo, fecha, cantidad, precio total, ganancia total.
- Detalle: muestra todo **con los precios congelados**.
- **Guardar como plantilla**: crea una plantilla con las líneas y cantidades de este cálculo.
- **Duplicar**: abre la calculadora con las mismas líneas y cantidades, pero con **precios actuales** de los insumos. Si un insumo cambió, mostrar "antes $X → ahora $Y".
- **Convertir en venta**: desde un cálculo guardado, crear una venta (cliente, fecha, cantidad).
- Editar nombre/notas; borrar con confirmación.

### 4.6 Ajustes
- % mano de obra por defecto.
- Cantidades rápidas del simulador.
- Cerrar sesión.

---

## 5. Reglas de cálculo

Definiciones (por vela):

```
subtotal_linea       = cantidad × costo_unitario_insumo
costo_materiales     = Σ subtotal_linea
mano_obra            = costo_materiales × (porcentaje / 100)
precio_unitario      = costo_materiales + mano_obra
ganancia_unitaria    = mano_obra            # la mano de obra ES la ganancia (no hay margen aparte)

# si se ingresa un precio manual:
ganancia_unitaria    = precio_manual − costo_materiales
porcentaje_resultante = ganancia_unitaria / costo_materiales × 100

# lote de N unidades:
costo_lote   = costo_materiales × N
precio_total = precio_unitario × N
ganancia_total = ganancia_unitaria × N
```

- Calcular con precisión completa; redondear a 2 decimales **solo al mostrar**.
- Si el precio manual es menor al costo, mostrar la ganancia en rojo (negativa) y avisar.
- Costo de materiales = 0 → no calcular % (evitar división por cero).

### Ejemplo numérico (precios inventados, solo para tests)

**Insumos**

| Insumo | Presentación | Precio | Costo unitario |
|---|---|---|---|
| Cera de soja común | 1 kg | $ 12.000 | $ 12,00 / g |
| Cera APF | 1 kg | $ 18.000 | $ 18,00 / g |
| Esencia vainilla | 100 ml | $ 9.000 | $ 90,00 / ml |
| Pabilo | 1 u | $ 150 | $ 150,00 / u |
| Ojalillo | 1 u | $ 50 | $ 50,00 / u |
| Sticker de seguridad | 1 u | $ 40 | $ 40,00 / u |
| Frasco 200 cc | 1 u | $ 1.200 | $ 1.200,00 / u |
| Caja cubo 10×10×10 | 1 u | $ 800 | $ 800,00 / u |
| Hoja A4 etiquetas | 1 hoja, 12 etiquetas | $ 300 | $ 25,00 / etiqueta |

**Vela "Frasco 200 g vainilla"**

| Línea | Cantidad | Subtotal |
|---|---|---|
| Cera de soja | 180 g | $ 2.160 |
| Cera APF | 20 g | $ 360 |
| Esencia vainilla | 12 ml | $ 1.080 |
| Pabilo | 1 | $ 150 |
| Ojalillo | 1 | $ 50 |
| Sticker | 1 | $ 40 |
| Frasco | 1 | $ 1.200 |
| Caja | 1 | $ 800 |
| Etiqueta | 1 | $ 25 |
| **Costo de materiales** | | **$ 5.865** |

Con mano de obra 50 %: mano de obra = $ 2.932,50 → **precio por vela $ 8.797,50**, ganancia $ 2.932,50.

**Simulador mayorista (50 %)**

| Cantidad | Costo lote | Precio total | Ganancia total |
|---|---|---|---|
| 1 | $ 5.865 | $ 8.797,50 | $ 2.932,50 |
| 30 | $ 175.950 | $ 263.925 | $ 87.975 |
| 50 | $ 293.250 | $ 439.875 | $ 146.625 |
| 70 | $ 410.550 | $ 615.825 | $ 205.275 |

**Probando un precio manual de $ 9.500:** ganancia unitaria $ 3.635, % resultante ≈ 61,98 %. Para 50 unidades: precio total $ 475.000, ganancia total $ 181.750.

---

## 6. Plan de trabajo (fases en orden)

Cada fase termina con algo usable y se revisa antes de seguir.

1. **Setup + Insumos**
   - Proyecto Vite/React/JavaScript/Tailwind, conexión a Supabase, migraciones SQL de las tablas.
   - ABM de insumos por categoría con costo unitario calculado.
   - ✅ Se pueden cargar los 9 insumos del ejemplo y ver sus costos unitarios correctos.
2. **Calculadora de vela (materiales)**
   - Módulo de cálculo puro + tests. Bloque A de la pantalla Calcular.
   - ✅ El ejemplo da $ 5.865 de materiales.
3. **Mano de obra y precio final**
   - Bloque B, con % y precio manual vinculados. Default desde Ajustes.
   - ✅ 50 % → $ 8.797,50; precio $ 9.500 → 61,98 %.
4. **Simulador mayorista**
   - Bloque C con cantidades rápidas y libre.
   - ✅ La tabla del ejemplo coincide.
5. **Historial**
   - Guardar, listar, ver detalle congelado, duplicar con precios actuales, registrar/convertir en venta.
   - ✅ Cambiar el precio de la cera no modifica un cálculo guardado; duplicarlo sí usa el precio nuevo.
6. **Plantillas**
   - ABM de plantillas, cargar en la calculadora, guardar desde la calculadora o desde el historial.
   - ✅ Cambiar el precio de la cera cambia el costo que muestra la plantilla; un cálculo guardado del historial no cambia.
7. **Login + pulido mobile**
   - Supabase Auth email/contraseña, RLS, registro deshabilitado. Revisión en pantalla de celular (≈375 px) y PC.
   - ✅ Sin sesión no se ve ni se puede leer ningún dato.
8. **Deploy**
   - Proyecto en Vercel conectado al repo, variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, crear la cuenta de la usuaria.
   - ✅ La usuaria entra desde su celular y su PC y ve los mismos datos.

> Nota: el login (fase 7) puede adelantarse si se quiere probar con datos reales desde el principio; RLS conviene dejarlo armado desde la fase 1.

---

## 7. Decisiones tomadas (9-dic)

- Esencia: 1 ml = 1 g (sin densidad). Cada esencia se carga en ml o en g y en la vela se usa la misma unidad.
- Todo insumo se cuenta **por vela**; un lote es costo por vela × cantidad. Sin costos extra por lote.
- Si una misma hoja A4 se usa para etiquetas de distinto tamaño, se cargan como insumos distintos.
- Se incorporan **plantillas** (sección 3.3 y 4.4) además del historial.
- Una venta = un cálculo con cliente, fecha, cantidad y precio. Nada más.
- Sin merma, sin redondeo automático, sin impuestos ni comisiones. Descuentos mayoristas: se cambia el % a mano.
- Cantidades rápidas del simulador por defecto: 1, 5, 10, 15, 20 y 30 (cambio del 9-dic; antes 1/30/50/70).
- Esencia en cm³ (1 ml = 1 cm³). Regla: 15 cm³ de esencia por cada kg de cera (editable en Ajustes); al agregar una esencia la cantidad se calcula sola según la cera, y si se escribe a mano queda fija (cambio del 9-dic).
- Otros (antes "Avíos") y Packaging admiten unidades, metros (se usan en cm en la vela), g/kg y cm³/litros.
- Botón "Generar presupuesto" (Calcular y detalle del historial): imagen vertical 1080×1350 + mensaje para copiar; muestra producto, cantidad, precio unitario, total y validez (7 días por defecto), sin costos ni ganancia ni datos de contacto; un producto por presupuesto; no se guarda en el historial.
- Hosting en el subdominio gratuito de Vercel (`algo.vercel.app`).
- La cuenta de la usuaria se crea a mano en Supabase con el email que pase Santi (no se guarda en el repo).
- Lenguaje: JavaScript (sin TypeScript). La lógica de cálculo se cubre con tests.

## 8. Preguntas abiertas

Ninguna por ahora.
