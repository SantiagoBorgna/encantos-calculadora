// Lógica pura del presupuesto para el cliente: datos y mensaje de texto. Sin costos ni ganancia.
import { formatearFecha, formatearNumero, formatearPesos } from './formato.js'

export const VALIDEZ_DEFAULT = 7

// 'YYYY-MM-DD' + N días (sin problemas de zona horaria).
export function sumarDias(fechaISO, dias) {
  const [a, m, d] = fechaISO.split('-').map(Number)
  const f = new Date(a, m - 1, d + Number(dias))
  const dos = (n) => String(n).padStart(2, '0')
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`
}

// Devuelve { presupuesto, error }.
export function armarPresupuesto({ cliente, producto, cantidad, precioUnitario, fecha, validezDias = VALIDEZ_DEFAULT }) {
  const nombre = (producto ?? '').trim()
  if (!nombre) return { error: 'Poné el nombre del producto.' }
  const n = Number(cantidad)
  if (!Number.isInteger(n) || n <= 0) return { error: 'La cantidad tiene que ser un número entero mayor a 0.' }
  const precio = Number(precioUnitario)
  if (!Number.isFinite(precio) || precio <= 0) return { error: 'Falta el precio.' }
  const dias = Number(validezDias)
  if (!Number.isInteger(dias) || dias < 0) return { error: 'La validez tiene que ser un número entero de días.' }
  return {
    error: null,
    presupuesto: {
      cliente: (cliente ?? '').trim() || null,
      producto: nombre,
      cantidad: n,
      precioUnitario: precio,
      total: precio * n,
      fecha,
      validoHasta: sumarDias(fecha, dias),
    },
  }
}

// Mensaje listo para pegar en WhatsApp.
export function mensajePresupuesto(p) {
  const lineas = [
    p.cliente ? `¡Hola ${p.cliente}! Te paso el presupuesto:` : '¡Hola! Te paso el presupuesto:',
    '',
    `🕯️ ${p.producto}`,
    `Cantidad: ${formatearNumero(p.cantidad)}`,
    `Precio unitario: ${formatearPesos(p.precioUnitario)}`,
    `Total: ${formatearPesos(p.total)}`,
    '',
    `Válido hasta el ${formatearFecha(p.validoHasta)}.`,
    '',
    'Encantos · Velas de soja',
  ]
  return lineas.join('\n')
}
