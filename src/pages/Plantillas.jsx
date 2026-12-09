import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { borrarPlantilla, crearPlantilla, listarPlantillas } from '../lib/plantillasApi.js'
import { listarInsumos } from '../lib/insumosApi.js'
import { estadoDesdePlantilla, valuarPlantilla } from '../lib/plantillas.js'
import { CONFIGURACION_DEFAULT, useConfiguracion } from '../lib/configuracionApi.js'
import { guardarCalculoEnCurso, leerCalculoEnCurso } from '../lib/useCalculoEnCurso.js'
import { formatearDecimal, formatearPesos } from '../lib/formato.js'
import Confirmar from '../components/Confirmar.jsx'
import { IconoMas } from '../components/Iconos.jsx'

// Carga la plantilla en Calcular (pide confirmación si hay un cálculo a medio hacer).
export function usarPlantilla({ plantilla, config, alTerminar, confirmar }) {
  const hacer = () => {
    const cfg = config ?? CONFIGURACION_DEFAULT
    guardarCalculoEnCurso(estadoDesdePlantilla(plantilla, plantilla.items, cfg.porcentaje_mano_obra_default, cfg.cantidades_rapidas))
    alTerminar()
  }
  if (leerCalculoEnCurso().lineas.length > 0) {
    confirmar({
      titulo: 'Reemplazar el cálculo en curso',
      mensaje: `En Calcular hay un cálculo a medio hacer. Se va a reemplazar por la plantilla "${plantilla.nombre}".`,
      textoConfirmar: 'Reemplazar',
      onConfirmar: hacer,
    })
  } else {
    hacer()
  }
}

export default function Plantillas() {
  const navigate = useNavigate()
  const { config } = useConfiguracion()
  const [plantillas, setPlantillas] = useState([])
  const [insumos, setInsumos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [confirmacion, setConfirmacion] = useState(null)

  const cargar = useCallback(async () => {
    try {
      const [p, i] = await Promise.all([listarPlantillas(), listarInsumos()])
      setPlantillas(p)
      setInsumos(i)
      setError('')
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las plantillas.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const porcentajeDefault = config?.porcentaje_mano_obra_default ?? CONFIGURACION_DEFAULT.porcentaje_mano_obra_default

  async function duplicar(p) {
    try {
      await crearPlantilla(
        { nombre: `${p.nombre} (copia)`, porcentaje_mano_obra: p.porcentaje_mano_obra, notas: p.notas },
        p.items.map((i) => ({ insumo_id: i.insumo_id, cantidad: i.cantidad })),
      )
      await cargar()
    } catch (err) {
      setConfirmacion({ titulo: 'No se pudo duplicar', mensaje: err.message, soloAceptar: true })
    }
  }

  function pedirBorrado(p) {
    setConfirmacion({
      titulo: 'Borrar plantilla',
      mensaje: `¿Seguro que querés borrar "${p.nombre}"? Los cálculos guardados con ella no cambian.`,
      textoConfirmar: 'Borrar',
      peligro: true,
      onConfirmar: async () => {
        try {
          await borrarPlantilla(p.id)
          setPlantillas((l) => l.filter((x) => x.id !== p.id))
          setConfirmacion(null)
        } catch (err) {
          setConfirmacion({ titulo: 'No se pudo borrar', mensaje: err.message, soloAceptar: true })
        }
      },
    })
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Plantillas</h1>
        <Link to="/plantillas/nueva" className="btn-primario">
          <IconoMas className="h-5 w-5" />
          Nueva
        </Link>
      </div>
      <p className="mt-1 text-sm text-cafe-500">Recetas reutilizables. El costo y el precio son siempre a valores de hoy.</p>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}{' '}
          <button type="button" className="font-medium text-rosa-600 hover:text-rosa-700" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {cargando ? (
        <p className="mt-8 text-center text-cafe-500">Cargando…</p>
      ) : plantillas.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-beige-300 bg-beige-50 p-8 text-center text-cafe-500">
          Todavía no hay plantillas. Creá una con "Nueva" o desde Calcular con "Guardar como plantilla".
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-beige-200 overflow-hidden rounded-xl border border-beige-200 bg-white">
          {plantillas.map((p) => {
            const v = valuarPlantilla(p, p.items, insumos, porcentajeDefault)
            return (
              <li key={p.id} className="p-3">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <Link to={`/plantillas/${p.id}`} className="min-w-0 flex-1">
                    <p className="truncate font-medium hover:text-rosa-600">{p.nombre}</p>
                    <p className="text-sm text-cafe-500">
                      {p.items.length} {p.items.length === 1 ? 'insumo' : 'insumos'} · {formatearDecimal(v.porcentaje)} %
                      {p.porcentaje_mano_obra === null ? ' (por defecto)' : ''}
                    </p>
                    {v.archivados.length > 0 && (
                      <p className="text-xs text-rosa-700">Tiene insumos archivados: {v.archivados.join(', ')}</p>
                    )}
                  </Link>
                  <div className="flex items-baseline justify-between gap-4 text-sm sm:block sm:text-right">
                    <p className="text-cafe-500">Costo {formatearPesos(v.costo)}</p>
                    <p className="font-semibold">Precio {formatearPesos(v.precio)}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-primario px-3 py-1.5 text-sm"
                    onClick={() => usarPlantilla({ plantilla: p, config, alTerminar: () => navigate('/calcular'), confirmar: setConfirmacion })}
                  >
                    Usar
                  </button>
                  <Link to={`/plantillas/${p.id}`} className="btn-secundario px-3 py-1.5 text-sm">Editar</Link>
                  <button type="button" className="btn-secundario px-3 py-1.5 text-sm" onClick={() => duplicar(p)}>Duplicar</button>
                  <button type="button" className="btn-peligro px-3 py-1.5 text-sm" onClick={() => pedirBorrado(p)}>Borrar</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {confirmacion && <Confirmar {...confirmacion} onCancelar={() => setConfirmacion(null)} />}
    </section>
  )
}
