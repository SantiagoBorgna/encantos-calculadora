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

// Ayuda informativa: total de cera (g), total de esencia (ml/g, 1 ml = 1 g) y % de esencia sobre la cera.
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
