import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { guardarConfiguracion, olvidarConfiguracion, useConfiguracion } from '../lib/configuracionApi.js'
import { parsearNumero } from '../lib/insumos.js'
import { borrarCalculoEnCurso } from '../lib/useCalculoEnCurso.js'
import { formatearNumero } from '../lib/formato.js'
import { MAX_CANTIDADES_RAPIDAS, parsearCantidadesRapidas } from '../lib/calculos.js'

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
    borrarCalculoEnCurso()
    await supabase.auth.signOut()
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold">Ajustes</h1>

      <form onSubmit={guardar} className="mt-6 rounded-xl border border-beige-200 bg-white p-4">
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

      <FormEsencia config={config} setConfig={setConfig} userId={session?.user?.id} />

      <FormCantidades config={config} setConfig={setConfig} userId={session?.user?.id} />

      <div className="mt-6 rounded-xl border border-beige-200 bg-white p-4">
        <p className="text-sm text-cafe-500">Sesión iniciada como</p>
        <p className="font-medium break-all">{session?.user?.email}</p>
        <button type="button" className="btn-secundario mt-4" onClick={cerrarSesion} disabled={saliendo}>
          {saliendo ? 'Cerrando…' : 'Cerrar sesión'}
        </button>
      </div>
    </section>
  )
}

function FormCantidades({ config, setConfig, userId }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState({ guardando: false, error: '', ok: false })

  useEffect(() => {
    if (config) setTexto(config.cantidades_rapidas.join(', '))
  }, [config])

  async function guardar(e) {
    e.preventDefault()
    const { cantidades, error } = parsearCantidadesRapidas(texto)
    if (error) {
      setEstado({ guardando: false, error, ok: false })
      return
    }
    setEstado({ guardando: true, error: '', ok: false })
    try {
      setConfig(await guardarConfiguracion(userId, { cantidades_rapidas: cantidades }))
      setEstado({ guardando: false, error: '', ok: true })
    } catch (err) {
      setEstado({ guardando: false, error: err.message || 'No se pudo guardar.', ok: false })
    }
  }

  return (
    <form onSubmit={guardar} className="mt-4 rounded-xl border border-beige-200 bg-white p-4">
      <label htmlFor="cantidades-rapidas" className="etiqueta">Cantidades rápidas del simulador</label>
      <p className="mb-2 text-sm text-cafe-500">
        Separadas por coma, hasta {MAX_CANTIDADES_RAPIDAS}. Ej.: 1, 5, 10, 15, 20, 30.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id="cantidades-rapidas"
          inputMode="text"
          className="campo max-w-xs flex-1"
          value={texto}
          disabled={!config}
          onChange={(e) => {
            setTexto(e.target.value)
            setEstado((s) => ({ ...s, ok: false, error: '' }))
          }}
        />
        <button type="submit" className="btn-primario" disabled={!config || estado.guardando}>
          {estado.guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      {estado.ok && <p className="mt-2 text-sm text-green-700">Guardado.</p>}
      {estado.error && <p className="error-campo">{estado.error}</p>}
    </form>
  )
}

function FormEsencia({ config, setConfig, userId }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState({ guardando: false, error: '', ok: false })

  useEffect(() => {
    if (config) setTexto(formatearNumero(config.esencia_cm3_por_kg))
  }, [config])

  async function guardar(e) {
    e.preventDefault()
    const n = parsearNumero(texto)
    if (n === null || n < 0) {
      setEstado({ guardando: false, error: 'Ingresá un número válido (0 o más).', ok: false })
      return
    }
    setEstado({ guardando: true, error: '', ok: false })
    try {
      setConfig(await guardarConfiguracion(userId, { esencia_cm3_por_kg: n }))
      setEstado({ guardando: false, error: '', ok: true })
    } catch (err) {
      setEstado({ guardando: false, error: err.message || 'No se pudo guardar.', ok: false })
    }
  }

  return (
    <form onSubmit={guardar} className="mt-4 rounded-xl border border-beige-200 bg-white p-4">
      <label htmlFor="esencia-por-kg" className="etiqueta">Esencia por kg de cera</label>
      <p className="mb-2 text-sm text-cafe-500">
        Al agregar una esencia en Calcular, la cantidad se calcula sola con esta proporción. Con 0 se carga a mano.
      </p>
      <div className="flex items-center gap-2">
        <div className="relative w-32">
          <input
            id="esencia-por-kg"
            inputMode="decimal"
            className="campo pr-12 text-right"
            value={texto}
            disabled={!config}
            onChange={(e) => {
              setTexto(e.target.value)
              setEstado((s) => ({ ...s, ok: false, error: '' }))
            }}
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-cafe-500">cm³</span>
        </div>
        <button type="submit" className="btn-primario" disabled={!config || estado.guardando}>
          {estado.guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      {estado.ok && <p className="mt-2 text-sm text-green-700">Guardado.</p>}
      {estado.error && <p className="error-campo">{estado.error}</p>}
    </form>
  )
}
