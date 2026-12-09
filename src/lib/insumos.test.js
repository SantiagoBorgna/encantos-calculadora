import { describe, it, expect } from 'vitest'
import {
  aUnidadBase,
  desdeUnidadBase,
  costoUnitario,
  filaDesdeFormulario,
  parsearNumero,
  textoPresentacion,
  unidadDeUso,
  unidadesParaFormulario,
  cantidadInicial,
} from './insumos.js'

// Los 9 insumos del ejemplo del spec (sección 5), tal como se cargarían en el formulario.
const ejemplo = [
  { form: { categoria: 'cera', nombre: 'Cera de soja común', presentacion_cantidad: '1', presentacion_unidad: 'kg', precio_presentacion: '12.000' }, costo: 12, unidad: 'g' },
  { form: { categoria: 'cera', nombre: 'Cera APF', presentacion_cantidad: '1', presentacion_unidad: 'kg', precio_presentacion: '18000' }, costo: 18, unidad: 'g' },
  { form: { categoria: 'esencia', nombre: 'Esencia vainilla', presentacion_cantidad: '100', presentacion_unidad: 'ml', precio_presentacion: '9000' }, costo: 90, unidad: 'cm³' },
  { form: { categoria: 'avio', nombre: 'Pabilo', presentacion_cantidad: '1', presentacion_unidad: 'unidad', precio_presentacion: '150' }, costo: 150, unidad: 'u' },
  { form: { categoria: 'avio', nombre: 'Ojalillo', presentacion_cantidad: '1', presentacion_unidad: 'unidad', precio_presentacion: '50' }, costo: 50, unidad: 'u' },
  { form: { categoria: 'avio', nombre: 'Sticker de seguridad', presentacion_cantidad: '1', presentacion_unidad: 'unidad', precio_presentacion: '40' }, costo: 40, unidad: 'u' },
  { form: { categoria: 'contenedor', nombre: 'Frasco 200 cc', presentacion_cantidad: '1', presentacion_unidad: 'unidad', precio_presentacion: '1.200' }, costo: 1200, unidad: 'u' },
  { form: { categoria: 'packaging', nombre: 'Caja cubo 10×10×10', presentacion_cantidad: '1', presentacion_unidad: 'unidad', precio_presentacion: '800' }, costo: 800, unidad: 'u' },
  { form: { categoria: 'papeleria', nombre: 'Hoja A4 etiquetas', presentacion_cantidad: '1', presentacion_unidad: 'hoja', precio_presentacion: '300', rendimiento: '12' }, costo: 25, unidad: 'etiqueta' },
]

describe('insumos del ejemplo del spec', () => {
  for (const { form, costo, unidad } of ejemplo) {
    it(`${form.nombre}: $ ${costo} / ${unidad}`, () => {
      const { fila, errores } = filaDesdeFormulario(form)
      expect(errores).toEqual({})
      expect(costoUnitario(fila)).toBeCloseTo(costo, 10)
      expect(unidadDeUso(fila)).toBe(unidad)
    })
  }
})

describe('conversión de unidades', () => {
  it('kg y litros pasan a g y ml', () => {
    expect(aUnidadBase(1, 'kg')).toEqual({ cantidad: 1000, unidadBase: 'g' })
    expect(aUnidadBase(0.5, 'l')).toEqual({ cantidad: 500, unidadBase: 'ml' })
    expect(aUnidadBase(250, 'g')).toEqual({ cantidad: 250, unidadBase: 'g' })
  })
  it('esencia en gramos queda en g (1 ml = 1 g, sin conversión)', () => {
    const { fila } = filaDesdeFormulario({ categoria: 'esencia', nombre: 'X', presentacion_cantidad: '100', presentacion_unidad: 'g', precio_presentacion: '5000' })
    expect(fila.unidad_base).toBe('g')
    expect(costoUnitario(fila)).toBe(50)
  })
  it('vuelve a la unidad cargada para editar', () => {
    expect(desdeUnidadBase(1500, 'kg')).toBe(1.5)
    expect(desdeUnidadBase(100, 'ml')).toBe(100)
  })
  it('pack de varias unidades divide el precio', () => {
    const { fila } = filaDesdeFormulario({ categoria: 'avio', nombre: 'Pabilos x100', presentacion_cantidad: '100', presentacion_unidad: 'unidad', precio_presentacion: '6000' })
    expect(costoUnitario(fila)).toBe(60)
  })
  it('varias hojas de papelería: precio / (hojas × etiquetas por hoja)', () => {
    const { fila } = filaDesdeFormulario({ categoria: 'papeleria', nombre: 'Pack 10 hojas', presentacion_cantidad: '10', presentacion_unidad: 'hoja', precio_presentacion: '2400', rendimiento: '12' })
    expect(costoUnitario(fila)).toBe(20)
  })
})

describe('validación del formulario', () => {
  it('marca los campos faltantes', () => {
    const { fila, errores } = filaDesdeFormulario({ categoria: 'papeleria', nombre: ' ', presentacion_cantidad: '0', presentacion_unidad: 'hoja', precio_presentacion: 'abc' })
    expect(fila).toBeNull()
    expect(Object.keys(errores).sort()).toEqual(['nombre', 'precio_presentacion', 'presentacion_cantidad', 'rendimiento'])
  })
  it('no acepta una unidad que no corresponde a la categoría', () => {
    const { errores } = filaDesdeFormulario({ categoria: 'cera', nombre: 'X', presentacion_cantidad: '1', presentacion_unidad: 'ml', precio_presentacion: '1' })
    expect(errores.presentacion_unidad).toBeDefined()
  })
  it('costo unitario null si faltan datos', () => {
    expect(costoUnitario({ categoria: 'papeleria', precio_presentacion: 300, presentacion_cantidad: 1, rendimiento: null })).toBeNull()
    expect(costoUnitario({ categoria: 'cera', precio_presentacion: 300, presentacion_cantidad: 0 })).toBeNull()
  })
})

describe('parsearNumero', () => {
  it.each([
    ['12.000', 12000],
    ['12000', 12000],
    ['1.234.567', 1234567],
    ['12.000,50', 12000.5],
    ['0,5', 0.5],
    ['0.5', 0.5],
    ['$ 9.500', 9500],
    ['', null],
    ['abc', null],
  ])('%s → %s', (entrada, salida) => {
    expect(parsearNumero(entrada)).toBe(salida)
  })
})

describe('textoPresentacion', () => {
  it('muestra la presentación como se cargó', () => {
    expect(textoPresentacion({ categoria: 'cera', presentacion_cantidad: 1000, presentacion_unidad: 'kg' })).toBe('1 kg')
    expect(textoPresentacion({ categoria: 'papeleria', presentacion_cantidad: 1, presentacion_unidad: 'hoja', rendimiento: 12 })).toBe('1 hoja (12 etiquetas c/u)')
  })
})

describe('cm³ y metros', () => {
  it('esencia en cm³ (ml) muestra cm³', () => {
    const { fila } = filaDesdeFormulario({ categoria: 'esencia', nombre: 'Tarrito', presentacion_cantidad: '15', presentacion_unidad: 'ml', precio_presentacion: '3000' })
    expect(fila.unidad_base).toBe('ml')
    expect(costoUnitario(fila)).toBe(200)
    expect(unidadDeUso(fila)).toBe('cm³')
    expect(textoPresentacion(fila)).toBe('15 cm³')
  })
  it('rollo de 10 metros se usa en cm', () => {
    const { fila, errores } = filaDesdeFormulario({ categoria: 'avio', nombre: 'Cinta', presentacion_cantidad: '10', presentacion_unidad: 'metro', precio_presentacion: '2000' })
    expect(errores).toEqual({})
    expect(fila.unidad_base).toBe('cm')
    expect(fila.presentacion_cantidad).toBe(1000)
    expect(costoUnitario(fila)).toBe(2)
    expect(unidadDeUso(fila)).toBe('cm')
    expect(textoPresentacion(fila)).toBe('10 metros')
  })
  it('Otros y Packaging aceptan peso y volumen; contenedores solo unidades', () => {
    expect(filaDesdeFormulario({ categoria: 'packaging', nombre: 'X', presentacion_cantidad: '1', presentacion_unidad: 'kg', precio_presentacion: '1' }).errores).toEqual({})
    expect(filaDesdeFormulario({ categoria: 'contenedor', nombre: 'X', presentacion_cantidad: '1', presentacion_unidad: 'metro', precio_presentacion: '1' }).errores.presentacion_unidad).toBeDefined()
  })
  it('esencias viejas en g se siguen aceptando y se ofrecen al editar', () => {
    expect(unidadesParaFormulario('esencia', null)).toEqual(['ml', 'l'])
    expect(unidadesParaFormulario('esencia', 'g')).toEqual(['ml', 'l', 'g'])
  })
  it('cantidad inicial: 1 solo si se cuenta por unidad', () => {
    expect(cantidadInicial({ unidad_base: 'unidad' })).toBe('1')
    expect(cantidadInicial({ unidad_base: 'cm' })).toBe('')
  })
})
