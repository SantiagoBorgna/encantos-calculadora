import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarHistorial } from '../lib/historialApi.js'
import { fechaDeRegistro, ordenarHistorial } from '../lib/historial.js'
import { formatearFecha, formatearNumero, formatearPesos } from '../lib/formato.js'
import { IconoBuscar } from '../components/Iconos.jsx'

const FILTROS = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'calculo', nombre: 'Cálculos' },
  { id: 'venta', nombre: 'Ventas' },
]

function normalizar(texto) {
  return (texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function EtiquetaTipo({ tipo }) {
  return tipo === 'venta' ? (
    <span className="rounded-full bg-rosa-100 px-2 py-0.5 text-xs font-medium text-rosa-700">Venta</span>
  ) : (
    <span className="rounded-full bg-beige-200 px-2 py-0.5 text-xs font-medium text-cafe-700">Cálculo</span>
  )
}

export default function Historial() {
  const [registros, setRegistros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [busqueda, setBusqueda] = useState('')

  async function cargar() {
    try {
      setRegistros(ordenarHistorial(await listarHistorial()))
      setError('')
    } catch (err) {
      setError(err.message || 'No se pudo cargar el historial.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim())
    return registros.filter(
      (r) => (filtro === 'todos' || r.tipo === filtro) && (!q || normalizar(r.nombre).includes(q) || normalizar(r.cliente).includes(q)),
    )
  }, [registros, filtro, busqueda])

  return (
    <section>
      <h1 className="text-2xl font-semibold">Historial</h1>

      <div className="relative mt-4">
        <IconoBuscar className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-cafe-500" />
        <input type="search" className="campo pl-10" placeholder="Buscar por nombre o cliente…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>

      <div className="mt-3 flex gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltro(f.id)}
            className={`rounded-full border px-3 py-1 text-sm ${
              filtro === f.id ? 'border-rosa-300 bg-rosa-300 font-medium text-cafe-900' : 'border-beige-300 bg-white text-cafe-700 hover:bg-beige-200'
            }`}
          >
            {f.nombre}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}{' '}
          <button type="button" className="font-medium text-rosa-600 hover:text-rosa-700" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {cargando ? (
        <p className="mt-8 text-center text-cafe-500">Cargando…</p>
      ) : visibles.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-beige-300 bg-beige-50 p-8 text-center text-cafe-500">
          {registros.length === 0 ? (
            <>Todavía no guardaste nada. Desde <Link to="/calcular" className="font-medium text-rosa-600 hover:text-rosa-700">Calcular</Link> podés guardar un cálculo o registrar una venta.</>
          ) : (
            'No hay resultados con ese filtro.'
          )}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-beige-200 overflow-hidden rounded-xl border border-beige-200 bg-white">
          {visibles.map((r) => (
            <li key={r.id}>
              <Link to={`/historial/${r.id}`} className="flex flex-col gap-1 p-3 hover:bg-beige-50 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{r.nombre}</p>
                    <EtiquetaTipo tipo={r.tipo} />
                  </div>
                  <p className="text-sm text-cafe-500">
                    {formatearFecha(fechaDeRegistro(r))} · {formatearNumero(r.cantidad)} {Number(r.cantidad) === 1 ? 'vela' : 'velas'}
                    {r.cliente && ` · ${r.cliente}`}
                  </p>
                </div>
                <div className="flex items-baseline justify-between gap-4 text-sm sm:block sm:text-right">
                  <p className="font-semibold">{formatearPesos(r.precio_total)}</p>
                  <p className={Number(r.ganancia_total) < 0 ? 'text-red-700' : 'text-rosa-700'}>
                    Ganancia {formatearPesos(r.ganancia_total)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
