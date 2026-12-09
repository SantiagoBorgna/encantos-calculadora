// Lógica pura del historial: arma lo que se guarda (con precios congelados) y lo vuelve a cargar.
import { calcularLote, calcularPrecio, costoMateriales, subtotalLinea } from './calculos.js'
import { costoUnitario } from './insumos.js'

// lineas: [{ insumo, cantidad (número) }] con el insumo actual.
// precio: { modo, porcentaje, precioManual } ya parseados a número.
// Devuelve { registro, items, error }.
export function armarRegistro({ lineas, modo = 'porcentaje', porcentaje, precioManual, cantidad, nombre, tipo = 'calculo', cliente, fechaVenta, notas, plantillaId }) {
  const validas = lineas.filter((l) => l.insumo && Number(l.cantidad) > 0 && costoUnitario(l.insumo) !== null)
  if (validas.length === 0) return { error: 'Agregá al menos un insumo con cantidad.' }
  const nombreLimpio = (nombre ?? '').trim()
  if (!nombreLimpio) return { error: 'Poné un nombre.' }
  const n = Number(cantidad)
  if (!Number.isInteger(n) || n <= 0) return { error: 'La cantidad tiene que ser un número entero mayor a 0.' }
  if (tipo === 'venta' && !fechaVenta) return { error: 'Indicá la fecha de la venta.' }

  const items = validas.map((l) => {
    const costo = costoUnitario(l.insumo)
    return {
      insumo_id: l.insumo.id,
      nombre_snapshot: l.insumo.nombre,
      categoria_snapshot: l.insumo.categoria,
      unidad_snapshot: l.insumo.unidad_base,
      costo_unitario_snapshot: costo,
      cantidad: Number(l.cantidad),
      subtotal: subtotalLinea({ cantidad: l.cantidad, costoUnitario: costo }),
    }
  })

  const costo = costoMateriales(items.map((i) => ({ cantidad: i.cantidad, costoUnitario: i.costo_unitario_snapshot })))
  const precio = calcularPrecio({ costoMateriales: costo, modo, porcentaje, precioManual })
  if (precio.precioUnitario === null) return { error: 'Falta el % de mano de obra o el precio.' }
  const lote = calcularLote({ costoMateriales: costo, ...precio }, n)

  return {
    error: null,
    items,
    registro: {
      nombre: nombreLimpio,
      tipo,
      porcentaje_mano_obra: precio.porcentaje ?? 0,
      precio_unitario_manual: modo === 'precio' ? precio.precioUnitario : null,
      cantidad: n,
      costo_materiales_unitario: costo,
      precio_unitario: precio.precioUnitario,
      ganancia_unitaria: precio.gananciaUnitaria,
      costo_total: lote.costoLote,
      precio_total: lote.precioTotal,
      ganancia_total: lote.gananciaTotal,
      cliente: tipo === 'venta' ? (cliente ?? '').trim() || null : null,
      fecha_venta: tipo === 'venta' ? fechaVenta : null,
      plantilla_id: plantillaId ?? null,
      notas: (notas ?? '').trim() || null,
    },
  }
}

// Venta nueva a partir de un cálculo guardado: mismos precios congelados, otra cantidad.
export function ventaDesdeCalculo(original, itemsOriginales, { cantidad, cliente, fechaVenta, nombre, notas }) {
  const n = Number(cantidad)
  if (!Number.isInteger(n) || n <= 0) return { error: 'La cantidad tiene que ser un número entero mayor a 0.' }
  if (!fechaVenta) return { error: 'Indicá la fecha de la venta.' }
  const lote = calcularLote(
    {
      costoMateriales: Number(original.costo_materiales_unitario),
      precioUnitario: Number(original.precio_unitario),
      gananciaUnitaria: Number(original.ganancia_unitaria),
    },
    n,
  )
  return {
    error: null,
    registro: {
      nombre: (nombre ?? original.nombre).trim() || original.nombre,
      tipo: 'venta',
      porcentaje_mano_obra: original.porcentaje_mano_obra,
      precio_unitario_manual: original.precio_unitario_manual,
      cantidad: n,
      costo_materiales_unitario: original.costo_materiales_unitario,
      precio_unitario: original.precio_unitario,
      ganancia_unitaria: original.ganancia_unitaria,
      costo_total: lote.costoLote,
      precio_total: lote.precioTotal,
      ganancia_total: lote.gananciaTotal,
      cliente: (cliente ?? '').trim() || null,
      fecha_venta: fechaVenta,
      plantilla_id: original.plantilla_id ?? null,
      notas: (notas ?? '').trim() || null,
    },
    items: itemsOriginales.map((i) => ({
      insumo_id: i.insumo_id,
      nombre_snapshot: i.nombre_snapshot,
      categoria_snapshot: i.categoria_snapshot,
      unidad_snapshot: i.unidad_snapshot,
      costo_unitario_snapshot: i.costo_unitario_snapshot,
      cantidad: i.cantidad,
      subtotal: i.subtotal,
    })),
  }
}

// Estado de la calculadora a partir de un registro guardado ("Duplicar").
// Las líneas recuerdan el costo de entonces para mostrar "antes → ahora".
export function estadoDesdeRegistro(registro, items, cantidadesRapidas = []) {
  const aTexto = (n) => String(Number(n)).replace('.', ',')
  const n = Number(registro.cantidad) || 1
  const enLista = cantidadesRapidas.includes(n)
  const manual = registro.precio_unitario_manual !== null && registro.precio_unitario_manual !== undefined
  return {
    lineas: items
      .filter((i) => i.insumo_id)
      .map((i) => ({ insumo_id: i.insumo_id, cantidad: aTexto(i.cantidad), costoAnterior: Number(i.costo_unitario_snapshot) })),
    modo: manual ? 'precio' : 'porcentaje',
    porcentaje: aTexto(Math.round(Number(registro.porcentaje_mano_obra) * 100) / 100),
    precioManual: manual ? aTexto(registro.precio_unitario_manual) : '',
    cantidad: enLista ? n : cantidadesRapidas[0] ?? 1,
    cantidadLibre: enLista ? '' : String(n),
    origen: { id: registro.id, nombre: registro.nombre },
    plantillaId: registro.plantilla_id ?? null,
  }
}

// Fecha con la que se muestra y ordena: la de venta, o la de guardado.
export function fechaDeRegistro(r) {
  return r.tipo === 'venta' && r.fecha_venta ? r.fecha_venta : r.created_at
}

// 'YYYY-MM-DD' en hora local (created_at viene en UTC).
export function diaLocal(fecha) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha
  const d = new Date(fecha)
  const dos = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

// Más nuevo primero; dentro del mismo día, el último guardado primero.
export function ordenarHistorial(registros) {
  return [...registros].sort((a, b) => {
    const fa = diaLocal(fechaDeRegistro(a))
    const fb = diaLocal(fechaDeRegistro(b))
    if (fa !== fb) return fa < fb ? 1 : -1
    return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0
  })
}
