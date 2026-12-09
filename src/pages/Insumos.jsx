import { useCallback, useEffect, useMemo, useState } from 'react'
import { CATEGORIAS, costoUnitario, textoPresentacion, unidadDeUso } from '../lib/insumos.js'
import { formatearFechaCorta, formatearNumero, formatearPesos } from '../lib/formato.js'
import { actualizarInsumo, borrarInsumo, contarUsos, crearInsumo, listarInsumos } from '../lib/insumosApi.js'
import InsumoForm from '../components/InsumoForm.jsx'
import PrecioRapido from '../components/PrecioRapido.jsx'
import Confirmar from '../components/Confirmar.jsx'
import { IconoBuscar, IconoMas } from '../components/Iconos.jsx'

function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export default function Insumos() {
  const [insumos, setInsumos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('todas')
  const [verArchivados, setVerArchivados] = useState(false)
  // null = cerrado; { insumo: null } = nuevo; { insumo } = editar
  const [formulario, setFormulario] = useState(null)
  const [dialogo, setDialogo] = useState(null)

  const cargar = useCallback(async () => {
    try {
      setInsumos(await listarInsumos())
      setError('')
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los insumos.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  function reemplazar(actualizado) {
    setInsumos((lista) => lista.map((i) => (i.id === actualizado.id ? actualizado : i)))
  }

  const cantidadArchivados = insumos.filter((i) => !i.activo).length

  const grupos = useMemo(() => {
    const q = normalizar(busqueda.trim())
    const visibles = insumos.filter(
      (i) =>
        i.activo !== verArchivados &&
        (categoria === 'todas' || i.categoria === categoria) &&
        (!q || normalizar(i.nombre).includes(q) || normalizar(i.notas ?? '').includes(q)),
    )
    return CATEGORIAS.map((c) => ({ ...c, items: visibles.filter((i) => i.categoria === c.id) })).filter(
      (g) => g.items.length > 0,
    )
  }, [insumos, busqueda, categoria, verArchivados])

  async function guardarFormulario(fila) {
    const actual = formulario.insumo
    if (actual) {
      reemplazar(await actualizarInsumo(actual.id, fila))
    } else {
      const nuevo = await crearInsumo(fila)
      setInsumos((lista) => [...lista, nuevo].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')))
    }
    setFormulario(null)
  }

  async function alternarArchivado(insumo) {
    try {
      reemplazar(await actualizarInsumo(insumo.id, { activo: !insumo.activo }))
      setFormulario(null)
    } catch (err) {
      setDialogo({ titulo: 'No se pudo guardar', mensaje: err.message, soloAceptar: true })
    }
  }

  async function pedirBorrado(insumo) {
    try {
      const usos = await contarUsos(insumo.id)
      if (usos > 0) {
        setDialogo({
          titulo: 'No se puede eliminar',
          mensaje: `"${insumo.nombre}" se usa en ${usos} ${usos === 1 ? 'plantilla o cálculo' : 'plantillas o cálculos'}. Podés archivarlo para que no aparezca más en la lista.`,
          soloAceptar: true,
        })
        return
      }
      setDialogo({
        titulo: 'Eliminar insumo',
        mensaje: `¿Seguro que querés eliminar "${insumo.nombre}"? No se puede deshacer.`,
        textoConfirmar: 'Eliminar',
        peligro: true,
        onConfirmar: async () => {
          try {
            await borrarInsumo(insumo.id)
            setInsumos((lista) => lista.filter((i) => i.id !== insumo.id))
            setFormulario(null)
            setDialogo(null)
          } catch (err) {
            setDialogo({ titulo: 'No se pudo eliminar', mensaje: err.message, soloAceptar: true })
          }
        },
      })
    } catch (err) {
      setDialogo({ titulo: 'Error', mensaje: err.message, soloAceptar: true })
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Insumos</h1>
        <button
          type="button"
          className="btn-primario"
          onClick={() => setFormulario({ insumo: null, categoriaSugerida: categoria === 'todas' ? undefined : categoria })}
        >
          <IconoMas className="h-5 w-5" />
          Nuevo
        </button>
      </div>

      <div className="relative mt-4">
        <IconoBuscar className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-cafe-500" />
        <input
          type="search"
          className="campo pl-10"
          placeholder="Buscar insumo…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {[{ id: 'todas', nombre: 'Todas' }, ...CATEGORIAS].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategoria(c.id)}
            className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
              categoria === c.id
                ? 'border-rosa-300 bg-rosa-300 font-medium text-cafe-900'
                : 'border-beige-300 bg-white text-cafe-700 hover:bg-beige-200'
            }`}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      {(cantidadArchivados > 0 || verArchivados) && (
        <label className="mt-3 inline-flex items-center gap-2 text-sm text-cafe-700">
          <input type="checkbox" checked={verArchivados} onChange={(e) => setVerArchivados(e.target.checked)} className="accent-rosa-500" />
          Ver archivados ({cantidadArchivados})
        </label>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}{' '}
          <button type="button" className="font-medium text-rosa-600 hover:text-rosa-700" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {cargando ? (
        <p className="mt-8 text-center text-cafe-500">Cargando…</p>
      ) : grupos.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-beige-300 bg-beige-50 p-8 text-center text-cafe-500">
          {insumos.length === 0
            ? 'Todavía no hay insumos. Tocá "Nuevo" para cargar el primero.'
            : verArchivados
              ? 'No hay insumos archivados que coincidan.'
              : 'No hay insumos que coincidan con la búsqueda.'}
        </div>
      ) : (
        <div className="mt-4 space-y-6">
          {grupos.map((g) => (
            <div key={g.id}>
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-cafe-500 uppercase">
                {g.nombre} <span className="font-normal">({g.items.length})</span>
              </h2>
              <ul className="divide-y divide-beige-200 overflow-hidden rounded-xl border border-beige-200 bg-white">
                {g.items.map((i) => (
                  <FilaInsumo
                    key={i.id}
                    insumo={i}
                    onEditar={() => setFormulario({ insumo: i })}
                    onGuardarPrecio={async (precio) => reemplazar(await actualizarInsumo(i.id, { precio_presentacion: precio }))}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {formulario && (
        <InsumoForm
          insumo={formulario.insumo}
          categoriaSugerida={formulario.categoriaSugerida}
          onGuardar={guardarFormulario}
          onCerrar={() => setFormulario(null)}
          onArchivar={() => alternarArchivado(formulario.insumo)}
          onBorrar={() => pedirBorrado(formulario.insumo)}
        />
      )}

      {dialogo && <Confirmar {...dialogo} onCancelar={() => setDialogo(null)} />}
    </section>
  )
}

function FilaInsumo({ insumo, onEditar, onGuardarPrecio }) {
  const costo = costoUnitario(insumo)
  return (
    <li className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:gap-4">
      <button type="button" onClick={onEditar} className="min-w-0 flex-1 text-left">
        <p className="truncate font-medium hover:text-rosa-600">{insumo.nombre}</p>
        <p className="text-sm text-cafe-500">
          {textoPresentacion(insumo, formatearNumero)} · actualizado el {formatearFechaCorta(insumo.updated_at)}
        </p>
      </button>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <PrecioRapido precio={insumo.precio_presentacion} onGuardar={onGuardarPrecio} />
        <span className="rounded-md bg-beige-100 px-2 py-1 text-sm whitespace-nowrap text-cafe-700">
          {formatearPesos(costo)} / {unidadDeUso(insumo)}
        </span>
      </div>
    </li>
  )
}
