import { supabase } from './supabase.js'

const SELECT = 'id, nombre, porcentaje_mano_obra, notas, updated_at, plantilla_items(id, insumo_id, cantidad, created_at)'

function comprobar({ data, error }) {
  if (error) throw error
  return data
}

function separar(fila) {
  const { plantilla_items: items, ...plantilla } = fila
  return { ...plantilla, items: [...(items ?? [])].sort((a, b) => (a.created_at < b.created_at ? -1 : 1)) }
}

export async function listarPlantillas() {
  return comprobar(await supabase.from('plantillas').select(SELECT).order('nombre')).map(separar)
}

export async function obtenerPlantilla(id) {
  const fila = comprobar(await supabase.from('plantillas').select(SELECT).eq('id', id).maybeSingle())
  return fila ? separar(fila) : null
}

async function insertarItems(plantillaId, items) {
  // Se insertan de a uno en orden para conservar el orden de las líneas (created_at).
  const filas = items.map((i, n) => ({
    plantilla_id: plantillaId,
    insumo_id: i.insumo_id,
    cantidad: i.cantidad,
    created_at: new Date(Date.now() + n).toISOString(),
  }))
  return comprobar(await supabase.from('plantilla_items').insert(filas).select('id'))
}

// datos: { nombre, porcentaje_mano_obra, notas }. items: [{ insumo_id, cantidad }].
export async function crearPlantilla(datos, items) {
  const p = comprobar(await supabase.from('plantillas').insert(datos).select('id').single())
  try {
    await insertarItems(p.id, items)
  } catch (err) {
    await supabase.from('plantillas').delete().eq('id', p.id)
    throw err
  }
  return p
}

// Reemplaza las líneas: primero inserta las nuevas y después borra las viejas, para no quedar vacía si algo falla.
export async function actualizarPlantilla(id, datos, items) {
  comprobar(await supabase.from('plantillas').update(datos).eq('id', id).select('id').single())
  const viejas = comprobar(await supabase.from('plantilla_items').select('id').eq('plantilla_id', id))
  await insertarItems(id, items)
  if (viejas.length) {
    const { error } = await supabase.from('plantilla_items').delete().in('id', viejas.map((v) => v.id))
    if (error) throw error
  }
}

export async function borrarPlantilla(id) {
  const { error } = await supabase.from('plantillas').delete().eq('id', id)
  if (error) throw error
}
