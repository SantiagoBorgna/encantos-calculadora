import { supabase } from './supabase.js'

const COLUMNAS =
  'id, categoria, nombre, unidad_base, presentacion_cantidad, presentacion_unidad, precio_presentacion, rendimiento, activo, notas, updated_at'

function comprobar({ data, error }) {
  if (error) throw error
  return data
}

export async function listarInsumos() {
  return comprobar(await supabase.from('insumos').select(COLUMNAS).order('nombre'))
}

export async function crearInsumo(fila) {
  return comprobar(await supabase.from('insumos').insert(fila).select(COLUMNAS).single())
}

export async function actualizarInsumo(id, cambios) {
  return comprobar(await supabase.from('insumos').update(cambios).eq('id', id).select(COLUMNAS).single())
}

// Cuántas plantillas y cálculos usan el insumo (para decidir si se puede borrar o solo archivar).
export async function contarUsos(id) {
  const [plantillas, calculos] = await Promise.all([
    supabase.from('plantilla_items').select('id', { count: 'exact', head: true }).eq('insumo_id', id),
    supabase.from('calculo_items').select('id', { count: 'exact', head: true }).eq('insumo_id', id),
  ])
  if (plantillas.error) throw plantillas.error
  if (calculos.error) throw calculos.error
  return (plantillas.count ?? 0) + (calculos.count ?? 0)
}

export async function borrarInsumo(id) {
  const { error } = await supabase.from('insumos').delete().eq('id', id)
  if (error) throw error
}
