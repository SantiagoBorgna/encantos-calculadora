// Lógica pura de plantillas: recetas sin precios, que siempre se valúan con los precios de hoy.
import { calcularPrecio, costoMateriales } from './calculos.js'
import { costoUnitario } from './insumos.js'

// Costo y precio de una plantilla a valores de hoy.
// items: [{ insumo_id, cantidad }]. insumos: lista actual. porcentajeDefault: el de Ajustes.
export function valuarPlantilla(plantilla, items, insumos, porcentajeDefault) {
  const porId = new Map(insumos.map((i) => [i.id, i]))
  const faltantes = []
  const archivados = []
  const lineas = []
  for (const it of items) {
    const insumo = porId.get(it.insumo_id)
    if (!insumo) {
      faltantes.push(it.insumo_id)
      continue
    }
    if (!insumo.activo) archivados.push(insumo.nombre)
    lineas.push({ cantidad: Number(it.cantidad), costoUnitario: costoUnitario(insumo) })
  }
  const costo = costoMateriales(lineas)
  const porcentaje = porcentajePlantilla(plantilla, porcentajeDefault)
  const precio = calcularPrecio({ costoMateriales: costo, porcentaje })
  return { costo, porcentaje, precio: precio.precioUnitario, ganancia: precio.gananciaUnitaria, archivados, faltantes }
}

export function porcentajePlantilla(plantilla, porcentajeDefault) {
  const propio = plantilla.porcentaje_mano_obra
  return propio === null || propio === undefined ? Number(porcentajeDefault) : Number(propio)
}

// Líneas del editor/calculadora → items de plantilla (sin precios). Descarta cantidades vacías o 0.
export function itemsDesdeLineas(lineas) {
  const vistos = new Set()
  const items = []
  for (const l of lineas) {
    const cantidad = Number(l.cantidad)
    if (!l.insumo_id || vistos.has(l.insumo_id) || !Number.isFinite(cantidad) || cantidad <= 0) continue
    vistos.add(l.insumo_id)
    items.push({ insumo_id: l.insumo_id, cantidad })
  }
  return items
}

export function validarPlantilla({ nombre, items }) {
  if (!(nombre ?? '').trim()) return 'Poné un nombre.'
  if (!items.length) return 'Agregá al menos un insumo con cantidad.'
  return null
}

// Estado de la calculadora al usar una plantilla.
export function estadoDesdePlantilla(plantilla, items, porcentajeDefault, cantidadesRapidas = []) {
  const aTexto = (n) => String(Number(n)).replace('.', ',')
  return {
    lineas: items.map((i) => ({ insumo_id: i.insumo_id, cantidad: aTexto(i.cantidad) })),
    modo: 'porcentaje',
    porcentaje: aTexto(porcentajePlantilla(plantilla, porcentajeDefault)),
    precioManual: '',
    cantidad: cantidadesRapidas[0] ?? 1,
    cantidadLibre: '',
    plantillaId: plantilla.id,
    plantillaNombre: plantilla.nombre,
  }
}
