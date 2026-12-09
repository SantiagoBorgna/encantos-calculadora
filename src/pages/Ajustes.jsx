import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { guardarConfiguracion, olvidarConfiguracion, useConfiguracion } from '../lib/configuracionApi.js'
import { parsearNumero } from '../lib/insumos.js'
import { formatearNumero } from '../lib/formato.js'

export default function Ajustes() {
  const { session } = useAuth()
  const { config, setConfig, error: errorCarga } = useConfiguracion()
  const [porcentaje, setPorcentaje] = useState('')
  const [estado, setEstado] = useState({ guardando: false, error: '', ok: false })
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    if (config) setPorcentaje(formatearNumero(config.porcentaje_mano_obra_default))
  }, [config])

  async function guardar(e) {
    e.preventDefault()
    const n = parsearNumero(porcentaje)
    if (n === null || n < 0) {
      setEstado({ guardando: false, error: 'Ingresá un porcentaje válido (0 o más).', ok: false })
      return
    }
    setEstado({ guardando: true, error: '', ok: false })
    try {
      setConfig(await guardarConfiguracion(session.user.id, { porcentaje_mano_obra_default: n }))
      setEstado({ guardando: false, error: '', ok: true })
    } catch (err) {
      setEstado({ guardando: false, error: err.message || 'No se pudo guardar.', ok: false })
    }
  }

  async function cerrarSesion() {
    setSaliendo(true)
    olvidarConfiguracion()
    await supabase.auth.signOut()
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold">Ajustes</h1>

      <form onSubmit={guardar} className="mt-6 rounded-xl border border-crema-200 bg-white p-4">
        <label htmlFor="porcentaje-default" className="etiqueta">% de mano de obra por defecto</label>
        <p className="mb-2 text-sm text-cafe-500">
          Es la ganancia sobre el costo de materiales. Se usa al empezar un cálculo nuevo.
        </p>
        <div className="flex items-center gap-2">
          <div className="relative w-32">
            <input
              id="porcentaje-default"
              inputMode="decimal"
              className="campo pr-8 text-right"
              value={porcentaje}
              disabled={!config}
              onChange={(e) => {
                setPorcentaje(e.target.value)
                setEstado((s) => ({ ...s, ok: false, error: '' }))
              }}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-cafe-500">%</span>
          </div>
          <button type="submit" className="btn-primario" disabled={!config || estado.guardando}>
            {estado.guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
        {estado.ok && <p className="mt-2 text-sm text-green-700">Guardado.</p>}
        {(estado.error || errorCarga) && <p className="error-campo">{estado.error || errorCarga}</p>}
      </form>

      <div className="mt-4 rounded-xl border border-dashed border-crema-300 bg-crema-50 p-4 text-sm text-cafe-500">
        Las cantidades rápidas del simulador mayorista se configuran acá a partir de la fase 4.
      </div>

      <div className="mt-6 rounded-xl border border-crema-200 bg-white p-4">
        <p className="text-sm text-cafe-500">Sesión iniciada como</p>
        <p className="font-medium break-all">{session?.user?.email}</p>
        <button type="button" className="btn-secundario mt-4" onClick={cerrarSesion} disabled={saliendo}>
          {saliendo ? 'Cerrando…' : 'Cerrar sesión'}
        </button>
      </div>
    </section>
  )
}
