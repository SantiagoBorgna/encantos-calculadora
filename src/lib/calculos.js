// Lógica pura de cálculo de una vela (spec, sección 5). Sin dependencias de UI ni de Supabase.
// Se calcula con precisión completa; el redondeo se hace solo al mostrar.

// Una línea es { categoria, cantidad, costoUnitario }. Cantidad en g, ml o unidades por vela.
export function subtotalLinea(linea) {
  const cantidad = Number(linea.cantidad)
  const costo = Number(linea.costoUnitario)
  if (!Number.isFinite(cantidad) || !Number.isFinite(costo) || cantidad <= 0) return 0
  return cantidad * costo
}

export function costoMateriales(lineas) {
  return lineas.reduce((total, l) => total + subtotalLinea(l), 0)
}

// Ayuda informativa: total de cera (g), total de esencia (cm³) y % de esencia sobre la cera.
export function resumenCera(lineas) {
  const sumar = (categoria) =>
    lineas
      .filter((l) => l.categoria === categoria)
      .reduce((t, l) => t + (Number(l.cantidad) > 0 ? Number(l.cantidad) : 0), 0)
  const gramosCera = sumar('cera')
  const esencia = sumar('esencia')
  return {
    gramosCera,
    esencia,
    porcentajeEsencia: gramosCera > 0 ? (esencia / gramosCera) * 100 : null,
  }
}

// Precio por vela (spec, sección 5). La mano de obra ES la ganancia: no hay margen aparte.
// modo 'porcentaje': se parte del % de mano de obra.
// modo 'precio': se parte de un precio de venta escrito a mano y se calcula el % resultante.
export function calcularPrecio({ costoMateriales: costo, modo = 'porcentaje', porcentaje, precioManual }) {
  const c = Number.isFinite(Number(costo)) ? Number(costo) : 0

  if (modo === 'precio') {
    const precio = Number(precioManual)
    if (precioManual === null || precioManual === undefined || precioManual === '' || !Number.isFinite(precio)) {
      return { precioUnitario: null, gananciaUnitaria: null, porcentaje: null, debajoDelCosto: false }
    }
    const ganancia = precio - c
    return {
      precioUnitario: precio,
      gananciaUnitaria: ganancia,
      // Con costo 0 no se calcula el % (división por cero).
      porcentaje: c > 0 ? (ganancia / c) * 100 : null,
      debajoDelCosto: ganancia < 0,
    }
  }

  const p = Number(porcentaje)
  if (porcentaje === null || porcentaje === undefined || porcentaje === '' || !Number.isFinite(p)) {
    return { precioUnitario: null, gananciaUnitaria: null, porcentaje: null, debajoDelCosto: false }
  }
  const manoObra = c * (p / 100)
  return {
    precioUnitario: c + manoObra,
    gananciaUnitaria: manoObra,
    porcentaje: p,
    debajoDelCosto: manoObra < 0,
  }
}

// Lote de N velas: todo se cuenta por vela (sin costos extra por lote).
export function calcularLote({ costoMateriales: costo, precioUnitario, gananciaUnitaria }, cantidad) {
  const n = Number(cantidad)
  const valido = (v) => v !== null && v !== undefined && Number.isFinite(Number(v))
  const por = (v) => (valido(v) ? Number(v) * n : null)
  return {
    cantidad: n,
    costoUnitario: valido(costo) ? Number(costo) : null,
    costoLote: por(costo),
    precioUnitario: valido(precioUnitario) ? Number(precioUnitario) : null,
    precioTotal: por(precioUnitario),
    gananciaUnitaria: valido(gananciaUnitaria) ? Number(gananciaUnitaria) : null,
    gananciaTotal: por(gananciaUnitaria),
  }
}

// Cantidad libre del simulador: entero mayor a 0, o null.
export function parsearCantidad(texto) {
  const s = String(texto ?? '').trim().replace(/\./g, '')
  if (!/^\d+$/.test(s)) return null
  const n = Number(s)
  return n > 0 ? n : null
}

// "1, 5, 10" → { cantidades: [1, 5, 10] }. Entre 1 y 6 enteros mayores a 0, ordenados y sin repetir.
export const MAX_CANTIDADES_RAPIDAS = 6
export function parsearCantidadesRapidas(texto) {
  const partes = String(texto ?? '').split(/[,;\s]+/).filter(Boolean)
  const numeros = partes.map(parsearCantidad)
  if (partes.length === 0) return { cantidades: null, error: 'Escribí al menos una cantidad.' }
  if (numeros.some((n) => n === null)) return { cantidades: null, error: 'Usá solo números enteros mayores a 0, separados por coma.' }
  const cantidades = [...new Set(numeros)].sort((a, b) => a - b)
  if (cantidades.length > MAX_CANTIDADES_RAPIDAS) {
    return { cantidades: null, error: `Como máximo ${MAX_CANTIDADES_RAPIDAS} cantidades.` }
  }
  return { cantidades, error: null }
}

// Esencia automática: cm³ de esencia por cada kg de cera (ej. 15 cm³/kg), repartidos en partes iguales
// entre las esencias que están en modo automático. Redondeado a 2 decimales (es lo que se muestra y se guarda).
export function cantidadEsenciaAutomatica(gramosCera, cm3PorKg, esenciasAutomaticas = 1) {
  const g = Number(gramosCera)
  const r = Number(cm3PorKg)
  const n = Number(esenciasAutomaticas)
  if (!(g > 0) || !(r > 0) || !(n > 0)) return 0
  return Math.round(((g / 1000) * r * 100) / n) / 100
}
