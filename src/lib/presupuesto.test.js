import { describe, it, expect } from 'vitest'
import { armarPresupuesto, mensajePresupuesto, sumarDias } from './presupuesto.js'

describe('presupuesto', () => {
  const base = { cliente: ' Ana ', producto: ' Vela frasco 200 g ', cantidad: 30, precioUnitario: 8797.5, fecha: '2026-12-09' }

  it('calcula total y validez (7 días por defecto)', () => {
    const { presupuesto, error } = armarPresupuesto(base)
    expect(error).toBeNull()
    expect(presupuesto).toEqual({
      cliente: 'Ana', producto: 'Vela frasco 200 g', cantidad: 30, precioUnitario: 8797.5, total: 263925, fecha: '2026-12-09', validoHasta: '2026-12-16',
    })
  })

  it('el mensaje no muestra costos ni ganancia', () => {
    const msg = mensajePresupuesto(armarPresupuesto(base).presupuesto)
    expect(msg).toContain('¡Hola Ana!')
    expect(msg).toContain('Cantidad: 30')
    expect(msg).toMatch(/Precio unitario: \$\s8\.797,50/)
    expect(msg).toMatch(/Total: \$\s263\.925,00/)
    expect(msg).toContain('Válido hasta el 16/12/2026.')
    expect(msg.toLowerCase()).not.toMatch(/costo|ganancia/)
  })

  it('sin cliente saluda genérico', () => {
    const msg = mensajePresupuesto(armarPresupuesto({ ...base, cliente: '' }).presupuesto)
    expect(msg.startsWith('¡Hola! Te paso')).toBe(true)
  })

  it('valida datos', () => {
    expect(armarPresupuesto({ ...base, producto: ' ' }).error).toBeTruthy()
    expect(armarPresupuesto({ ...base, cantidad: 0 }).error).toBeTruthy()
    expect(armarPresupuesto({ ...base, precioUnitario: null }).error).toBeTruthy()
    expect(armarPresupuesto({ ...base, validezDias: -1 }).error).toBeTruthy()
  })

  it('sumarDias cruza meses y años', () => {
    expect(sumarDias('2026-12-28', 7)).toBe('2027-01-04')
  })
})
