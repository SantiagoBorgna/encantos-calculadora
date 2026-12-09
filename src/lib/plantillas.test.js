import { describe, it, expect } from 'vitest'
import { estadoDesdePlantilla, itemsDesdeLineas, porcentajePlantilla, validarPlantilla, valuarPlantilla } from './plantillas.js'

const ins = (id, categoria, nombre, unidad_base, presentacion_cantidad, precio_presentacion, rendimiento = null, activo = true) => ({
  id, categoria, nombre, unidad_base, presentacion_cantidad, precio_presentacion, rendimiento, activo,
})
const insumos = [
  ins('soja', 'cera', 'Cera de soja', 'g', 1000, 12000),
  ins('apf', 'cera', 'Cera APF', 'g', 1000, 18000),
  ins('vai', 'esencia', 'Esencia vainilla', 'ml', 100, 9000),
  ins('pab', 'avio', 'Pabilo', 'unidad', 1, 150),
  ins('ojo', 'avio', 'Ojalillo', 'unidad', 1, 50),
  ins('sti', 'avio', 'Sticker', 'unidad', 1, 40),
  ins('fra', 'contenedor', 'Frasco', 'unidad', 1, 1200),
  ins('caj', 'packaging', 'Caja', 'unidad', 1, 800),
  ins('eti', 'papeleria', 'Hoja A4', 'unidad', 1, 300, 12),
]
const items = [
  ['soja', 180], ['apf', 20], ['vai', 12], ['pab', 1], ['ojo', 1], ['sti', 1], ['fra', 1], ['caj', 1], ['eti', 1],
].map(([insumo_id, cantidad]) => ({ insumo_id, cantidad }))

describe('valuarPlantilla', () => {
  it('ejemplo del spec con el % por defecto', () => {
    const v = valuarPlantilla({ porcentaje_mano_obra: null }, items, insumos, 50)
    expect(v.costo).toBeCloseTo(5865, 8)
    expect(v.porcentaje).toBe(50)
    expect(v.precio).toBeCloseTo(8797.5, 8)
  })

  it('con % propio', () => {
    const v = valuarPlantilla({ porcentaje_mano_obra: 60 }, items, insumos, 50)
    expect(v.precio).toBeCloseTo(9384, 8)
  })

  it('cambiar el precio de la cera cambia el costo de la plantilla (precios de hoy)', () => {
    const caro = insumos.map((i) => (i.id === 'soja' ? { ...i, precio_presentacion: 15000 } : i))
    expect(valuarPlantilla({}, items, caro, 50).costo).toBeCloseTo(6405, 8)
  })

  it('avisa archivados y faltantes', () => {
    const conArchivado = insumos.map((i) => (i.id === 'apf' ? { ...i, activo: false } : i))
    const v = valuarPlantilla({}, [...items, { insumo_id: 'borrado', cantidad: 1 }], conArchivado, 50)
    expect(v.archivados).toEqual(['Cera APF'])
    expect(v.faltantes).toEqual(['borrado'])
    expect(v.costo).toBeCloseTo(5865, 8)
  })
})

describe('itemsDesdeLineas y validación', () => {
  it('descarta vacías, ceros y repetidas', () => {
    const r = itemsDesdeLineas([
      { insumo_id: 'soja', cantidad: 180 },
      { insumo_id: 'vai', cantidad: null },
      { insumo_id: 'pab', cantidad: 0 },
      { insumo_id: 'soja', cantidad: 5 },
      { insumo_id: 'fra', cantidad: 1 },
    ])
    expect(r).toEqual([{ insumo_id: 'soja', cantidad: 180 }, { insumo_id: 'fra', cantidad: 1 }])
  })
  it('exige nombre e insumos', () => {
    expect(validarPlantilla({ nombre: ' ', items })).toBeTruthy()
    expect(validarPlantilla({ nombre: 'X', items: [] })).toBeTruthy()
    expect(validarPlantilla({ nombre: 'X', items })).toBeNull()
  })
})

describe('estadoDesdePlantilla', () => {
  it('carga líneas y % (propio o default)', () => {
    const e = estadoDesdePlantilla({ id: 'p1', nombre: 'Frasco', porcentaje_mano_obra: null }, [{ insumo_id: 'vai', cantidad: 12.5 }], 50, [1, 5])
    expect(e.lineas).toEqual([{ insumo_id: 'vai', cantidad: '12,5' }])
    expect(e.porcentaje).toBe('50')
    expect(e.modo).toBe('porcentaje')
    expect(e.cantidad).toBe(1)
    expect(e.plantillaId).toBe('p1')
    expect(porcentajePlantilla({ porcentaje_mano_obra: 61.98 }, 50)).toBe(61.98)
  })
})
