import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

export const CONFIGURACION_DEFAULT = {
  porcentaje_mano_obra_default: 50,
  cantidades_rapidas: [1, 5, 10, 15, 20, 30],
}

// Se guarda en memoria para no pedirla de nuevo en cada pantalla.
let cache = null

export async function obtenerConfiguracion() {
  if (cache) return cache
  const { data, error } = await supabase
    .from('configuracion')
    .select('porcentaje_mano_obra_default, cantidades_rapidas')
    .maybeSingle()
  if (error) throw error
  cache = {
    ...CONFIGURACION_DEFAULT,
    ...(data ?? {}),
    porcentaje_mano_obra_default: Number(data?.porcentaje_mano_obra_default ?? CONFIGURACION_DEFAULT.porcentaje_mano_obra_default),
  }
  return cache
}

// Crea la fila de configuración si no existe (una por usuaria) o la actualiza.
export async function guardarConfiguracion(userId, cambios) {
  const { data, error } = await supabase
    .from('configuracion')
    .upsert({ user_id: userId, ...cambios }, { onConflict: 'user_id' })
    .select('porcentaje_mano_obra_default, cantidades_rapidas')
    .single()
  if (error) throw error
  cache = { ...CONFIGURACION_DEFAULT, ...data, porcentaje_mano_obra_default: Number(data.porcentaje_mano_obra_default) }
  return cache
}

export function olvidarConfiguracion() {
  cache = null
}

export function useConfiguracion() {
  const [config, setConfig] = useState(cache)
  const [error, setError] = useState('')
  useEffect(() => {
    if (cache) return
    obtenerConfiguracion()
      .then(setConfig)
      .catch((err) => {
        setError(err.message || 'No se pudo leer la configuración.')
        setConfig(CONFIGURACION_DEFAULT)
      })
  }, [])
  return { config, setConfig, error }
}
