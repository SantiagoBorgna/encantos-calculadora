const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const pesosChicos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})

const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 4 })

// "$ 12.345,67". Para montos menores a $1 muestra hasta 4 decimales (ej. costo por gramo muy bajo).
export function formatearPesos(valor) {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return '—'
  const n = Number(valor)
  return (Math.abs(n) < 1 && n !== 0 ? pesosChicos : pesos).format(n)
}

export function formatearNumero(valor) {
  return numero.format(Number(valor))
}

// "dd/mm" (o "dd/mm/aa" si no es de este año).
export function formatearFechaCorta(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const hoy = new Date()
  const opciones = { day: '2-digit', month: '2-digit' }
  if (d.getFullYear() !== hoy.getFullYear()) opciones.year = '2-digit'
  return d.toLocaleDateString('es-AR', opciones)
}

// Número con 2 decimales como máximo y separador de miles, sin "$" (para mostrar dentro de un campo).
const decimal2 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
const decimal2Fijo = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function formatearDecimal(valor, { fijo = false } = {}) {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return ''
  return (fijo ? decimal2Fijo : decimal2).format(Number(valor))
}

// "dd/mm/aaaa". Acepta fechas solas ("2026-12-09", sin correr de día por la zona horaria) o timestamps.
export function formatearFecha(fecha) {
  if (!fecha) return ''
  const soloDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha)
  const d = soloDia ? new Date(Number(soloDia[1]), Number(soloDia[2]) - 1, Number(soloDia[3])) : new Date(fecha)
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Hoy en hora local, "YYYY-MM-DD" (para <input type="date">).
export function hoyLocal() {
  const d = new Date()
  const dos = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}
