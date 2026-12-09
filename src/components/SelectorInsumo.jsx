import { useEffect, useMemo, useState } from 'react'
import { CATEGORIAS, costoUnitario, unidadDeUso } from '../lib/insumos.js'
import { formatearPesos } from '../lib/formato.js'
import { IconoBuscar, IconoCerrar } from './Iconos.jsx'

function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

// Buscador de insumos activos para agregar a la vela.
export default function SelectorInsumo({ insumos, idsEnUso, onElegir, onCerrar }) {
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('todas')

  useEffect(() => {
    const alEscape = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alEscape)
    return () => window.removeEventListener('keydown', alEscape)
  }, [onCerrar])

  const grupos = useMemo(() => {
    const q = normalizar(busqueda.trim())
    const visibles = insumos.filter(
      (i) => i.activo && (categoria === 'todas' || i.categoria === categoria) && (!q || normalizar(i.nombre).includes(q)),
    )
    return CATEGORIAS.map((c) => ({ ...c, items: visibles.filter((i) => i.categoria === c.id) })).filter((g) => g.items.length)
  }, [insumos, busqueda, categoria])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-cafe-900/40 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="flex h-[85vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:h-[70vh] md:max-w-lg md:rounded-2xl">
        <div className="border-b border-beige-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Agregar insumo</h2>
            <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-cafe-500 hover:bg-beige-200" aria-label="Cerrar">
              <IconoCerrar />
            </button>
          </div>
          <div className="relative">
            <IconoBuscar className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-cafe-500" />
            <input type="search" autoFocus className="campo pl-10" placeholder="Buscar…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {[{ id: 'todas', nombre: 'Todas' }, ...CATEGORIAS].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoria(c.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
                  categoria === c.id ? 'border-rosa-300 bg-rosa-300 font-medium text-cafe-900' : 'border-beige-300 bg-white text-cafe-700 hover:bg-beige-200'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {grupos.length === 0 ? (
            <p className="mt-6 text-center text-cafe-500">
              {insumos.some((i) => i.activo) ? 'No hay insumos que coincidan.' : 'Todavía no cargaste insumos. Hacelo desde la sección Insumos.'}
            </p>
          ) : (
            grupos.map((g) => (
              <div key={g.id} className="mb-4">
                <h3 className="mb-1 text-xs font-semibold tracking-wide text-cafe-500 uppercase">{g.nombre}</h3>
                <ul className="divide-y divide-beige-200 rounded-xl border border-beige-200">
                  {g.items.map((i) => (
                    <li key={i.id}>
                      <button type="button" onClick={() => onElegir(i)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-beige-100">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{i.nombre}</span>
                          {idsEnUso.has(i.id) && <span className="text-xs text-rosa-600">Ya está en la vela</span>}
                        </span>
                        <span className="shrink-0 text-sm text-cafe-500">
                          {formatearPesos(costoUnitario(i))} / {unidadDeUso(i)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
