import { useEffect, useMemo, useState } from 'react'
import {
  CATEGORIAS,
  UNIDADES,
  UNIDADES_POR_CATEGORIA,
  unidadesParaFormulario,
  costoUnitario,
  desdeUnidadBase,
  esPapeleria,
  filaDesdeFormulario,
  unidadDeUso,
} from '../lib/insumos.js'
import { formatearPesos } from '../lib/formato.js'
import { IconoCerrar } from './Iconos.jsx'

function formularioInicial(insumo, categoriaSugerida) {
  if (!insumo) {
    const categoria = categoriaSugerida ?? 'cera'
    return {
      categoria,
      nombre: '',
      presentacion_cantidad: '1',
      presentacion_unidad: UNIDADES_POR_CATEGORIA[categoria][0],
      precio_presentacion: '',
      rendimiento: '',
      notas: '',
    }
  }
  return {
    categoria: insumo.categoria,
    nombre: insumo.nombre,
    presentacion_cantidad: String(desdeUnidadBase(insumo.presentacion_cantidad, insumo.presentacion_unidad)).replace('.', ','),
    presentacion_unidad: insumo.presentacion_unidad,
    precio_presentacion: String(insumo.precio_presentacion).replace('.', ','),
    rendimiento: insumo.rendimiento ? String(insumo.rendimiento) : '',
    notas: insumo.notas ?? '',
  }
}

// Formulario de alta/edición. Se muestra como hoja inferior en celular y modal en PC.
export default function InsumoForm({ insumo, categoriaSugerida, onGuardar, onCerrar, onArchivar, onBorrar }) {
  const [form, setForm] = useState(() => formularioInicial(insumo, categoriaSugerida))
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [guardando, setGuardando] = useState(false)
  const editando = Boolean(insumo)

  useEffect(() => {
    const alEscape = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alEscape)
    return () => window.removeEventListener('keydown', alEscape)
  }, [onCerrar])

  function cambiar(campo, valor) {
    setForm((f) => {
      const nuevo = { ...f, [campo]: valor }
      if (campo === 'categoria') {
        const unidades = UNIDADES_POR_CATEGORIA[valor]
        if (!unidades.includes(nuevo.presentacion_unidad)) nuevo.presentacion_unidad = unidades[0]
      }
      return nuevo
    })
  }

  const vistaPrevia = useMemo(() => {
    const { fila } = filaDesdeFormulario(form)
    if (!fila) return null
    return { costo: costoUnitario(fila), unidad: unidadDeUso(fila) }
  }, [form])

  async function enviar(e) {
    e.preventDefault()
    const { fila, errores } = filaDesdeFormulario(form)
    setErrores(errores)
    if (!fila) return
    setGuardando(true)
    setErrorGeneral('')
    try {
      await onGuardar(fila)
    } catch (err) {
      setErrorGeneral(err.message || 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  const unidades = unidadesParaFormulario(form.categoria, insumo?.categoria === form.categoria ? insumo.presentacion_unidad : null)

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-cafe-900/40 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <form
        onSubmit={enviar}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl md:max-w-lg md:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editando ? 'Editar insumo' : 'Nuevo insumo'}</h2>
          <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-cafe-500 hover:bg-beige-200" aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>

        <label className="etiqueta" htmlFor="categoria">Categoría</label>
        <select id="categoria" className="campo" value={form.categoria} onChange={(e) => cambiar('categoria', e.target.value)}>
          {CATEGORIAS.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>

        <label className="etiqueta mt-4" htmlFor="nombre">Nombre</label>
        <input id="nombre" className="campo" placeholder="Ej. Cera de soja común" value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} autoFocus={!editando} />
        {errores.nombre && <p className="error-campo">{errores.nombre}</p>}

        <span className="etiqueta mt-4">{esPapeleria(form.categoria) ? 'Lo que comprás' : 'Presentación (lo que comprás)'}</span>
        <div className="flex gap-2">
          <input
            aria-label="Cantidad de la presentación"
            className="campo w-28"
            inputMode="decimal"
            value={form.presentacion_cantidad}
            onChange={(e) => cambiar('presentacion_cantidad', e.target.value)}
          />
          <select
            aria-label="Unidad de la presentación"
            className="campo flex-1"
            value={form.presentacion_unidad}
            onChange={(e) => cambiar('presentacion_unidad', e.target.value)}
            disabled={unidades.length === 1}
          >
            {unidades.map((u) => (
              <option key={u} value={u}>{UNIDADES[u].nombre}</option>
            ))}
          </select>
        </div>
        {errores.presentacion_cantidad && <p className="error-campo">{errores.presentacion_cantidad}</p>}
        {form.categoria === 'esencia' && <p className="mt-1 text-xs text-cafe-500">En la vela se calcula sola según la cera (cm³ por kg de cera, en Ajustes).</p>}

        {esPapeleria(form.categoria) && (
          <>
            <label className="etiqueta mt-4" htmlFor="rendimiento">Etiquetas o tarjetas por hoja</label>
            <input id="rendimiento" className="campo" inputMode="numeric" placeholder="Ej. 12" value={form.rendimiento} onChange={(e) => cambiar('rendimiento', e.target.value)} />
            {errores.rendimiento && <p className="error-campo">{errores.rendimiento}</p>}
          </>
        )}

        <label className="etiqueta mt-4" htmlFor="precio">Precio pagado</label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-cafe-500">$</span>
          <input id="precio" className="campo pl-7" inputMode="decimal" placeholder="12.000" value={form.precio_presentacion} onChange={(e) => cambiar('precio_presentacion', e.target.value)} />
        </div>
        {errores.precio_presentacion && <p className="error-campo">{errores.precio_presentacion}</p>}

        <label className="etiqueta mt-4" htmlFor="notas">Notas <span className="font-normal text-cafe-500">(opcional)</span></label>
        <textarea id="notas" rows={2} className="campo" placeholder="Proveedor, medida…" value={form.notas} onChange={(e) => cambiar('notas', e.target.value)} />

        <div className="mt-4 rounded-lg bg-beige-100 px-3 py-2 text-sm">
          Costo unitario:{' '}
          <strong>{vistaPrevia ? `${formatearPesos(vistaPrevia.costo)} / ${vistaPrevia.unidad}` : '—'}</strong>
        </div>

        {errorGeneral && <p className="error-campo" role="alert">{errorGeneral}</p>}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {editando ? (
            <div className="flex gap-2">
              <button type="button" className="btn-secundario flex-1" onClick={onArchivar}>
                {insumo.activo ? 'Archivar' : 'Restaurar'}
              </button>
              <button type="button" className="btn-peligro flex-1" onClick={onBorrar}>Eliminar</button>
            </div>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className="btn-secundario flex-1" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn-primario flex-1" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
