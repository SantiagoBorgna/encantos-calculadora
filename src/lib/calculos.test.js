import { describe, it, expect } from 'vitest'
import { cantidadEsenciaAutomatica, calcularLote, calcularPrecio, costoMateriales, parsearCantidad, parsearCantidadesRapidas, resumenCera, subtotalLinea } from './calculos.js'

// Vela "Frasco 200 g vainilla" del spec (sección 5).
const velaEjemplo = [
  { nombre: 'Cera de soja', categoria: 'cera', cantidad: 180, costoUnitario: 12, subtotal: 2160 },
  { nombre: 'Cera APF', categoria: 'cera', cantidad: 20, costoUnitario: 18, subtotal: 360 },
  { nombre: 'Esencia vainilla', categoria: 'esencia', cantidad: 12, costoUnitario: 90, subtotal: 1080 },
  { nombre: 'Pabilo', categoria: 'avio', cantidad: 1, costoUnitario: 150, subtotal: 150 },
  { nombre: 'Ojalillo', categoria: 'avio', cantidad: 1, costoUnitario: 50, subtotal: 50 },
  { nombre: 'Sticker', categoria: 'avio', cantidad: 1, costoUnitario: 40, subtotal: 40 },
  { nombre: 'Frasco', categoria: 'contenedor', cantidad: 1, costoUnitario: 1200, subtotal: 1200 },
  { nombre: 'Caja', categoria: 'packaging', cantidad: 1, costoUnitario: 800, subtotal: 800 },
  { nombre: 'Etiqueta', categoria: 'papeleria', cantidad: 1, costoUnitario: 25, subtotal: 25 },
]

describe('vela del ejemplo', () => {
  for (const l of velaEjemplo) {
    it(`subtotal ${l.nombre} = ${l.subtotal}`, () => {
      expect(subtotalLinea(l)).toBeCloseTo(l.subtotal, 10)
    })
  }

  it('costo de materiales = $ 5.865', () => {
    expect(costoMateriales(velaEjemplo)).toBeCloseTo(5865, 10)
  })

  it('200 g de cera y 6 % de esencia', () => {
    expect(resumenCera(velaEjemplo)).toEqual({ gramosCera: 200, esencia: 12, porcentajeEsencia: 6 })
  })
})

describe('casos borde', () => {
  it('sin líneas el costo es 0', () => {
    expect(costoMateriales([])).toBe(0)
  })
  it('cantidades vacías, cero o inválidas no suman', () => {
    expect(subtotalLinea({ cantidad: '', costoUnitario: 12 })).toBe(0)
    expect(subtotalLinea({ cantidad: 0, costoUnitario: 12 })).toBe(0)
    expect(subtotalLinea({ cantidad: null, costoUnitario: 12 })).toBe(0)
    expect(subtotalLinea({ cantidad: 10, costoUnitario: null })).toBe(0)
  })
  it('acepta decimales', () => {
    expect(subtotalLinea({ cantidad: 12.5, costoUnitario: 90 })).toBe(1125)
  })
  it('sin cera no calcula % de esencia', () => {
    expect(resumenCera([{ categoria: 'esencia', cantidad: 10 }]).porcentajeEsencia).toBeNull()
  })
})

describe('mano de obra y precio (spec, sección 5)', () => {
  it('50 % sobre $ 5.865 → mano de obra $ 2.932,50 y precio $ 8.797,50', () => {
    const r = calcularPrecio({ costoMateriales: 5865, modo: 'porcentaje', porcentaje: 50 })
    expect(r.gananciaUnitaria).toBeCloseTo(2932.5, 10)
    expect(r.precioUnitario).toBeCloseTo(8797.5, 10)
    expect(r.porcentaje).toBe(50)
    expect(r.debajoDelCosto).toBe(false)
  })

  it('precio manual $ 9.500 → ganancia $ 3.635 y ≈ 61,98 %', () => {
    const r = calcularPrecio({ costoMateriales: 5865, modo: 'precio', precioManual: 9500 })
    expect(r.precioUnitario).toBe(9500)
    expect(r.gananciaUnitaria).toBeCloseTo(3635, 10)
    expect(r.porcentaje).toBeCloseTo(61.98, 2)
  })

  it('el % resultante vuelve a dar el mismo precio (campos vinculados)', () => {
    const { porcentaje } = calcularPrecio({ costoMateriales: 5865, modo: 'precio', precioManual: 9500 })
    const r = calcularPrecio({ costoMateriales: 5865, modo: 'porcentaje', porcentaje })
    expect(r.precioUnitario).toBeCloseTo(9500, 8)
  })

  it('precio menor al costo → ganancia negativa y aviso', () => {
    const r = calcularPrecio({ costoMateriales: 5865, modo: 'precio', precioManual: 5000 })
    expect(r.gananciaUnitaria).toBe(-865)
    expect(r.debajoDelCosto).toBe(true)
  })

  it('costo 0 → no calcula % (sin división por cero)', () => {
    const r = calcularPrecio({ costoMateriales: 0, modo: 'precio', precioManual: 1000 })
    expect(r.porcentaje).toBeNull()
    expect(r.gananciaUnitaria).toBe(1000)
  })

  it('0 % → precio igual al costo', () => {
    const r = calcularPrecio({ costoMateriales: 5865, porcentaje: 0 })
    expect(r.precioUnitario).toBe(5865)
    expect(r.gananciaUnitaria).toBe(0)
  })

  it('campo vacío → sin resultado', () => {
    expect(calcularPrecio({ costoMateriales: 5865, porcentaje: '' }).precioUnitario).toBeNull()
    expect(calcularPrecio({ costoMateriales: 5865, modo: 'precio', precioManual: null }).precioUnitario).toBeNull()
  })
})

describe('simulador mayorista (tabla del spec, 50 %)', () => {
  const precio = calcularPrecio({ costoMateriales: 5865, porcentaje: 50 })
  const base = { costoMateriales: 5865, ...precio }
  it.each([
    [1, 5865, 8797.5, 2932.5],
    [30, 175950, 263925, 87975],
    [50, 293250, 439875, 146625],
    [70, 410550, 615825, 205275],
  ])('%i velas → costo %d, precio %d, ganancia %d', (n, costo, total, ganancia) => {
    const lote = calcularLote(base, n)
    expect(lote.costoLote).toBeCloseTo(costo, 8)
    expect(lote.precioTotal).toBeCloseTo(total, 8)
    expect(lote.gananciaTotal).toBeCloseTo(ganancia, 8)
    expect(lote.costoUnitario).toBe(5865)
  })

  it('precio manual $ 9.500 × 50 → total $ 475.000 y ganancia $ 181.750', () => {
    const manual = calcularPrecio({ costoMateriales: 5865, modo: 'precio', precioManual: 9500 })
    const lote = calcularLote({ costoMateriales: 5865, ...manual }, 50)
    expect(lote.precioTotal).toBe(475000)
    expect(lote.gananciaTotal).toBeCloseTo(181750, 8)
  })

  it('sin precio → totales null', () => {
    const lote = calcularLote({ costoMateriales: 100, precioUnitario: null, gananciaUnitaria: null }, 10)
    expect(lote.costoLote).toBe(1000)
    expect(lote.precioTotal).toBeNull()
  })
})

describe('cantidades', () => {
  it.each([['30', 30], ['1.000', 1000], [' 5 ', 5], ['0', null], ['2,5', null], ['-3', null], ['', null], ['abc', null]])(
    'cantidad libre %s → %s',
    (t, n) => expect(parsearCantidad(t)).toBe(n),
  )
  it('cantidades rápidas se ordenan y no se repiten', () => {
    expect(parsearCantidadesRapidas('30, 1, 5 10;15 20, 5')).toEqual({ cantidades: [1, 5, 10, 15, 20, 30], error: null })
  })
  it('rechaza más de 6, vacías o inválidas', () => {
    expect(parsearCantidadesRapidas('1,2,3,4,5,6,7').error).toBeTruthy()
    expect(parsearCantidadesRapidas('').error).toBeTruthy()
    expect(parsearCantidadesRapidas('1, dos').error).toBeTruthy()
  })
})

describe('esencia automática (15 cm³ por kg de cera)', () => {
  it.each([
    [1000, 1, 15],
    [200, 1, 3],
    [180, 1, 2.7],
    [200, 2, 1.5],
    [0, 1, 0],
  ])('%i g de cera, %i esencia(s) → %d cm³ c/u', (g, n, esperado) => {
    expect(cantidadEsenciaAutomatica(g, 15, n)).toBe(esperado)
  })
  it('con proporción 0 no calcula', () => {
    expect(cantidadEsenciaAutomatica(1000, 0)).toBe(0)
  })
})
