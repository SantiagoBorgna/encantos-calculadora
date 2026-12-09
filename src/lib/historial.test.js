import { describe, it, expect } from 'vitest'
import { armarRegistro, estadoDesdeRegistro, ordenarHistorial, ventaDesdeCalculo } from './historial.js'

const ins = (id, categoria, nombre, unidad_base, presentacion_cantidad, precio_presentacion, rendimiento = null) => ({
  id, categoria, nombre, unidad_base, presentacion_cantidad, precio_presentacion, rendimiento, activo: true,
})

const soja = ins('soja', 'cera', 'Cera de soja común', 'g', 1000, 12000)
const vela = [
  { insumo: soja, cantidad: 180 },
  { insumo: ins('apf', 'cera', 'Cera APF', 'g', 1000, 18000), cantidad: 20 },
  { insumo: ins('vai', 'esencia', 'Esencia vainilla', 'ml', 100, 9000), cantidad: 12 },
  { insumo: ins('pab', 'avio', 'Pabilo', 'unidad', 1, 150), cantidad: 1 },
  { insumo: ins('ojo', 'avio', 'Ojalillo', 'unidad', 1, 50), cantidad: 1 },
  { insumo: ins('sti', 'avio', 'Sticker', 'unidad', 1, 40), cantidad: 1 },
  { insumo: ins('fra', 'contenedor', 'Frasco', 'unidad', 1, 1200), cantidad: 1 },
  { insumo: ins('caj', 'packaging', 'Caja', 'unidad', 1, 800), cantidad: 1 },
  { insumo: ins('eti', 'papeleria', 'Hoja A4', 'unidad', 1, 300, 12), cantidad: 1 },
]

describe('armarRegistro', () => {
  it('congela costos y totales del ejemplo (50 %, 30 velas)', () => {
    const { registro, items, error } = armarRegistro({ lineas: vela, porcentaje: 50, cantidad: 30, nombre: ' Frasco 200 g ' })
    expect(error).toBeNull()
    expect(registro.nombre).toBe('Frasco 200 g')
    expect(registro.tipo).toBe('calculo')
    expect(registro.costo_materiales_unitario).toBeCloseTo(5865, 8)
    expect(registro.precio_unitario).toBeCloseTo(8797.5, 8)
    expect(registro.ganancia_unitaria).toBeCloseTo(2932.5, 8)
    expect(registro.costo_total).toBeCloseTo(175950, 6)
    expect(registro.precio_total).toBeCloseTo(263925, 6)
    expect(registro.ganancia_total).toBeCloseTo(87975, 6)
    expect(registro.precio_unitario_manual).toBeNull()
    expect(registro.cliente).toBeNull()
    expect(items).toHaveLength(9)
    expect(items[0]).toMatchObject({ insumo_id: 'soja', nombre_snapshot: 'Cera de soja común', categoria_snapshot: 'cera', unidad_snapshot: 'g', costo_unitario_snapshot: 12, cantidad: 180, subtotal: 2160 })
    expect(items[8].costo_unitario_snapshot).toBe(25)
  })

  it('venta con precio manual $ 9.500 × 50', () => {
    const { registro } = armarRegistro({ lineas: vela, modo: 'precio', precioManual: 9500, cantidad: 50, nombre: 'Souvenirs', tipo: 'venta', cliente: ' Ana ', fechaVenta: '2026-12-09' })
    expect(registro.tipo).toBe('venta')
    expect(registro.precio_unitario_manual).toBe(9500)
    expect(registro.porcentaje_mano_obra).toBeCloseTo(61.98, 2)
    expect(registro.precio_total).toBe(475000)
    expect(registro.ganancia_total).toBeCloseTo(181750, 6)
    expect(registro.cliente).toBe('Ana')
    expect(registro.fecha_venta).toBe('2026-12-09')
  })

  it('cambiar el precio del insumo después no cambia lo congelado', () => {
    const { registro, items } = armarRegistro({ lineas: vela, porcentaje: 50, cantidad: 1, nombre: 'X' })
    soja.precio_presentacion = 15000
    expect(items[0].costo_unitario_snapshot).toBe(12)
    expect(registro.costo_materiales_unitario).toBeCloseTo(5865, 8)
    soja.precio_presentacion = 12000
  })

  it('ignora líneas sin cantidad y valida datos', () => {
    const { items } = armarRegistro({ lineas: [...vela, { insumo: soja, cantidad: 0 }], porcentaje: 50, cantidad: 1, nombre: 'X' })
    expect(items).toHaveLength(9)
    expect(armarRegistro({ lineas: [], porcentaje: 50, cantidad: 1, nombre: 'X' }).error).toBeTruthy()
    expect(armarRegistro({ lineas: vela, porcentaje: 50, cantidad: 1, nombre: ' ' }).error).toBeTruthy()
    expect(armarRegistro({ lineas: vela, porcentaje: 50, cantidad: 2.5, nombre: 'X' }).error).toBeTruthy()
    expect(armarRegistro({ lineas: vela, porcentaje: null, cantidad: 1, nombre: 'X' }).error).toBeTruthy()
    expect(armarRegistro({ lineas: vela, porcentaje: 50, cantidad: 1, nombre: 'X', tipo: 'venta' }).error).toBeTruthy()
  })
})

describe('ventaDesdeCalculo', () => {
  it('usa los precios congelados del cálculo con otra cantidad', () => {
    const { registro: calc, items } = armarRegistro({ lineas: vela, porcentaje: 50, cantidad: 30, nombre: 'Cotización' })
    const { registro, items: copiados } = ventaDesdeCalculo(calc, items, { cantidad: 50, cliente: 'Boda', fechaVenta: '2026-12-20' })
    expect(registro.tipo).toBe('venta')
    expect(registro.nombre).toBe('Cotización')
    expect(registro.precio_unitario).toBeCloseTo(8797.5, 8)
    expect(registro.precio_total).toBeCloseTo(439875, 6)
    expect(registro.ganancia_total).toBeCloseTo(146625, 6)
    expect(copiados).toHaveLength(9)
    expect(copiados[0]).not.toHaveProperty('id')
  })
})

describe('estadoDesdeRegistro (duplicar)', () => {
  it('trae líneas, % y cantidad, y recuerda el costo anterior', () => {
    const { registro, items } = armarRegistro({ lineas: vela, porcentaje: 61.98, cantidad: 30, nombre: 'X' })
    const estado = estadoDesdeRegistro({ ...registro, id: 'c1' }, items, [1, 5, 10, 15, 20, 30])
    expect(estado.lineas[0]).toEqual({ insumo_id: 'soja', cantidad: '180', costoAnterior: 12 })
    expect(estado.modo).toBe('porcentaje')
    expect(estado.porcentaje).toBe('61,98')
    expect(estado.cantidad).toBe(30)
    expect(estado.cantidadLibre).toBe('')
    expect(estado.origen).toEqual({ id: 'c1', nombre: 'X' })
  })
  it('precio manual y cantidad fuera de la lista', () => {
    const { registro, items } = armarRegistro({ lineas: vela, modo: 'precio', precioManual: 9500.5, cantidad: 70, nombre: 'X' })
    const estado = estadoDesdeRegistro(registro, items, [1, 5, 10])
    expect(estado.modo).toBe('precio')
    expect(estado.precioManual).toBe('9500,5')
    expect(estado.cantidadLibre).toBe('70')
  })
})

describe('ordenarHistorial', () => {
  it('ventas por fecha de venta, cálculos por fecha de guardado', () => {
    const lista = [
      { id: 'a', tipo: 'calculo', created_at: '2026-12-01T12:00:00Z' },
      { id: 'b', tipo: 'venta', fecha_venta: '2026-12-15', created_at: '2026-11-01T12:00:00Z' },
      { id: 'c', tipo: 'calculo', created_at: '2026-12-05T12:00:00Z' },
      { id: 'd', tipo: 'calculo', created_at: '2026-12-05T15:00:00Z' },
    ]
    expect(ordenarHistorial(lista).map((r) => r.id)).toEqual(['b', 'd', 'c', 'a'])
  })
})
