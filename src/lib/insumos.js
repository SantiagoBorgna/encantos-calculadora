// Lógica pura de insumos: unidades, conversión y costo unitario.
// Sin dependencias de UI ni de Supabase.

export const CATEGORIAS = [
  { id: 'cera', nombre: 'Ceras' },
  { id: 'esencia', nombre: 'Esencias' },
  { id: 'avio', nombre: 'Otros' },
  { id: 'contenedor', nombre: 'Contenedores' },
  { id: 'packaging', nombre: 'Packaging' },
  { id: 'papeleria', nombre: 'Papelería' },
]

// Unidades "cómodas" para cargar la presentación: a qué unidad base van y por cuánto se multiplican.
export const UNIDADES = {
  kg: { base: 'g', factor: 1000, nombre: 'kg' },
  g: { base: 'g', factor: 1, nombre: 'g' },
  l: { base: 'ml', factor: 1000, nombre: 'litros' },
  ml: { base: 'ml', factor: 1, nombre: 'cm³' }, // 1 ml = 1 cm³; en pantalla se muestra cm³
  metro: { base: 'cm', factor: 100, nombre: 'metros' },
  unidad: { base: 'unidad', factor: 1, nombre: 'unidades' },
  hoja: { base: 'unidad', factor: 1, nombre: 'hojas' },
}

// Unidades que se ofrecen al cargar un insumo nuevo, por categoría.
const MEDIDAS_VARIAS = ['unidad', 'metro', 'kg', 'g', 'l', 'ml']
export const UNIDADES_POR_CATEGORIA = {
  cera: ['kg', 'g'],
  esencia: ['ml', 'l'],
  avio: MEDIDAS_VARIAS,
  contenedor: ['unidad'],
  packaging: MEDIDAS_VARIAS,
  papeleria: ['hoja'],
}

// Unidades que se siguen aceptando (ej. esencias viejas cargadas en g o kg).
const UNIDADES_ACEPTADAS = { ...UNIDADES_POR_CATEGORIA, esencia: ['ml', 'l', 'g', 'kg'] }

// Unidades a mostrar en el formulario: las de la categoría, más la actual si es una vieja.
export function unidadesParaFormulario(categoria, unidadActual) {
  const lista = UNIDADES_POR_CATEGORIA[categoria] ?? []
  if (unidadActual && !lista.includes(unidadActual) && (UNIDADES_ACEPTADAS[categoria] ?? []).includes(unidadActual)) {
    return [...lista, unidadActual]
  }
  return lista
}

// Cantidad con la que arranca una línea nueva en la vela: 1 si se cuenta por unidad.
export function cantidadInicial(insumo) {
  return insumo.unidad_base === 'unidad' ? '1' : ''
}

export function esPapeleria(categoria) {
  return categoria === 'papeleria'
}

// Convierte la presentación cargada (ej. 1 kg) a unidad base (1000 g).
export function aUnidadBase(cantidad, unidad) {
  const u = UNIDADES[unidad]
  if (!u) throw new Error(`Unidad desconocida: ${unidad}`)
  return { cantidad: Number(cantidad) * u.factor, unidadBase: u.base }
}

// Inversa: la cantidad guardada en unidad base, expresada en la unidad en que se cargó.
export function desdeUnidadBase(cantidadBase, unidad) {
  const u = UNIDADES[unidad]
  if (!u) throw new Error(`Unidad desconocida: ${unidad}`)
  return Number(cantidadBase) / u.factor
}

// $ por unidad base (g, ml, unidad). En papelería: $ por etiqueta.
// Devuelve null si los datos no alcanzan para calcularlo.
export function costoUnitario(insumo) {
  const precio = Number(insumo.precio_presentacion)
  const cantidad = Number(insumo.presentacion_cantidad)
  if (!Number.isFinite(precio) || !Number.isFinite(cantidad) || cantidad <= 0) return null
  if (esPapeleria(insumo.categoria)) {
    const rendimiento = Number(insumo.rendimiento)
    if (!Number.isFinite(rendimiento) || rendimiento <= 0) return null
    return precio / (cantidad * rendimiento)
  }
  return precio / cantidad
}

// Cómo se nombra la unidad de uso en una vela.
export function unidadDeUso(insumo) {
  if (esPapeleria(insumo.categoria)) return 'etiqueta'
  if (insumo.unidad_base === 'unidad') return 'u'
  if (insumo.unidad_base === 'ml') return 'cm³'
  return insumo.unidad_base
}

// Texto de la presentación tal como se cargó, ej. "1 kg", "100 ml", "1 hoja (12 etiquetas)".
export function textoPresentacion(insumo, formatearNumero = String) {
  const cant = desdeUnidadBase(insumo.presentacion_cantidad, insumo.presentacion_unidad)
  const unidad = insumo.presentacion_unidad
  let nombre = unidad
  if (unidad === 'unidad') nombre = cant === 1 ? 'unidad' : 'unidades'
  if (unidad === 'hoja') nombre = cant === 1 ? 'hoja' : 'hojas'
  if (unidad === 'l') nombre = cant === 1 ? 'litro' : 'litros'
  if (unidad === 'ml') nombre = 'cm³'
  if (unidad === 'metro') nombre = cant === 1 ? 'metro' : 'metros'
  let texto = `${formatearNumero(cant)} ${nombre}`
  if (esPapeleria(insumo.categoria) && insumo.rendimiento) {
    texto += ` (${formatearNumero(Number(insumo.rendimiento))} etiquetas c/u)`
  }
  return texto
}

// Pasa los datos del formulario a una fila lista para guardar. Devuelve { fila, errores }.
export function filaDesdeFormulario(form) {
  const errores = {}
  const nombre = (form.nombre ?? '').trim()
  if (!nombre) errores.nombre = 'Poné un nombre.'

  if (!CATEGORIAS.some((c) => c.id === form.categoria)) errores.categoria = 'Elegí una categoría.'

  const unidadesValidas = UNIDADES_ACEPTADAS[form.categoria] ?? []
  if (!unidadesValidas.includes(form.presentacion_unidad)) {
    errores.presentacion_unidad = 'Elegí una unidad.'
  }

  const cantidad = parsearNumero(form.presentacion_cantidad)
  if (cantidad === null || cantidad <= 0) errores.presentacion_cantidad = 'Tiene que ser mayor a 0.'

  const precio = parsearNumero(form.precio_presentacion)
  if (precio === null || precio < 0) errores.precio_presentacion = 'Ingresá un precio válido.'

  let rendimiento = null
  if (esPapeleria(form.categoria)) {
    rendimiento = parsearNumero(form.rendimiento)
    if (rendimiento === null || rendimiento <= 0) errores.rendimiento = 'Indicá cuántas entran por hoja.'
  }

  if (Object.keys(errores).length > 0) return { fila: null, errores }

  const { cantidad: cantidadBase, unidadBase } = aUnidadBase(cantidad, form.presentacion_unidad)
  return {
    errores,
    fila: {
      categoria: form.categoria,
      nombre,
      unidad_base: unidadBase,
      presentacion_cantidad: cantidadBase,
      presentacion_unidad: form.presentacion_unidad,
      precio_presentacion: precio,
      rendimiento,
      notas: (form.notas ?? '').trim() || null,
    },
  }
}

// Acepta "12.000", "12000", "12000,50", "1.234,5", "0.5". Devuelve null si no es número.
export function parsearNumero(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  if (valor === null || valor === undefined) return null
  let s = String(valor).trim().replace(/\$/g, '').replace(/\s/g, '')
  if (!s) return null
  if (s.includes(',')) {
    // Formato es-AR: punto de miles, coma decimal.
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "12.000" o "1.234.567": puntos de miles.
    s = s.replace(/\./g, '')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
