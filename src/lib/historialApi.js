import { supabase } from './supabase.js'

const COLUMNAS_LISTA =
  'id, nombre, tipo, cantidad, precio_unitario, precio_total, ganancia_total, cliente, fecha_venta, notas, created_at'

function comprobar({ data, error }) {
  if (error) throw error
  return data
}

// Guarda el cálculo y sus líneas. Si fallan las líneas, borra el cálculo para no dejarlo a medias.
export async function guardarRegistro({ registro, items }) {
  const calculo = comprobar(await supabase.from('calculos').insert(registro).select('id').single())
  const { error } = await supabase.from('calculo_items').insert(items.map((i) => ({ ...i, calculo_id: calculo.id })))
  if (error) {
    await supabase.from('calculos').delete().eq('id', calculo.id)
    throw error
  }
  return calculo
}

export async function listarHistorial() {
  return comprobar(await supabase.from('calculos').select(COLUMNAS_LISTA).order('created_at', { ascending: false }))
}

export async function obtenerRegistro(id) {
  const data = comprobar(
    await supabase.from('calculos').select('*, calculo_items(*)').eq('id', id).order('created_at', { referencedTable: 'calculo_items' }).maybeSingle(),
  )
  if (!data) return null
  const { calculo_items: items, ...registro } = data
  return { registro, items: items ?? [] }
}

export async function actualizarRegistro(id, cambios) {
  return comprobar(await supabase.from('calculos').update(cambios).eq('id', id).select('*').single())
}

export async function borrarRegistro(id) {
  const { error } = await supabase.from('calculos').delete().eq('id', id)
  if (error) throw error
}
