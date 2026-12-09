import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarPlantillas } from '../lib/plantillasApi.js'
import { valuarPlantilla } from '../lib/plantillas.js'
import { formatearPesos } from '../lib/formato.js'
import { IconoCerrar } from './Iconos.jsx'

export default function SelectorPlantilla({ insumos, porcentajeDefault, onElegir, onCerrar }) {
  const [plantillas, setPlantillas] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listarPlantillas().then(setPlantillas).catch((err) => setError(err.message || 'No se pudieron cargar las plantillas.'))
    const alEscape = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alEscape)
    return () => window.removeEventListener('keydown', alEscape)
  }, [onCerrar])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-cafe-900/40 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-lg md:rounded-2xl">
        <div className="flex items-center justify-between border-b border-beige-200 p-4">
          <h2 className="text-lg font-semibold">Usar plantilla</h2>
          <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-cafe-500 hover:bg-beige-200" aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>
        <div className="overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {error ? (
            <p className="text-sm text-red-700">{error}</p>
          ) : plantillas === null ? (
            <p className="text-center text-cafe-500">Cargando…</p>
          ) : plantillas.length === 0 ? (
            <p className="text-center text-cafe-500">
              Todavía no hay plantillas. Podés crear una en <Link to="/plantillas" className="font-medium text-rosa-600 hover:text-rosa-700">Plantillas</Link> o con "Guardar como plantilla".
            </p>
          ) : (
            <ul className="divide-y divide-beige-200 rounded-xl border border-beige-200">
              {plantillas.map((p) => {
                const v = valuarPlantilla(p, p.items, insumos, porcentajeDefault)
                return (
                  <li key={p.id}>
                    <button type="button" onClick={() => onElegir(p)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-beige-100">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{p.nombre}</span>
                        <span className="text-xs text-cafe-500">{p.items.length} insumos</span>
                        {v.archivados.length > 0 && <span className="block text-xs text-rosa-700">Archivados: {v.archivados.join(', ')}</span>}
                      </span>
                      <span className="shrink-0 text-right text-sm">
                        <span className="block text-cafe-500">Costo {formatearPesos(v.costo)}</span>
                        <span className="font-semibold">{formatearPesos(v.precio)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
