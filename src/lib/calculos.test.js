import { describe, it, expect } from 'vitest'
import { costoMateriales, resumenCera, subtotalLinea } from './calculos.js'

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
