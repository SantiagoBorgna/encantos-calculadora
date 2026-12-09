import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { actualizarRegistro, borrarRegistro, guardarRegistro, obtenerRegistro } from '../lib/historialApi.js'
import { estadoDesdeRegistro, fechaDeRegistro, ventaDesdeCalculo } from '../lib/historial.js'
import { parsearCantidad } from '../lib/calculos.js'
import { unidadDeUso } from '../lib/insumos.js'
import { formatearDecimal, formatearFecha, formatearNumero, formatearPesos, hoyLocal } from '../lib/formato.js'
import { guardarCalculoEnCurso, leerCalculoEnCurso } from '../lib/useCalculoEnCurso.js'
import { CONFIGURACION_DEFAULT, useConfiguracion } from '../lib/configuracionApi.js'
import DialogoRegistro from '../components/DialogoRegistro.jsx'
import Confirmar from '../components/Confirmar.jsx'
import DialogoPlantilla from '../components/DialogoPlantilla.jsx'
import DialogoPresupuesto from '../components/DialogoPresupuesto.jsx'
import { itemsDesdeLineas, validarPlantilla } from '../lib/plantillas.js'
import { crearPlantilla } from '../lib/plantillasApi.js'
import { EtiquetaTipo } from './Historial.jsx'

export default function DetalleHistorial() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { config } = useConfiguracion()
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [dialogo, setDialogo] = useState(null) // 'editar' | 'venta' | 'plantilla'
  const [confirmacion, setConfirmacion] = useState(null)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    obtenerRegistro(id)
      .then((d) => vigente && (setDatos(d), setError('')))
      .catch((err) => vigente && setError(err.message || 'No se pudo cargar.'))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [id])

  if (cargando) return <p className="mt-8 text-center text-cafe-500">Cargando…</p>
  if (error || !datos) {
    return (
      <section>
        <Link to="/historial" className="text-sm text-cafe-500 hover:text-rosa-600">← Historial</Link>
        <p className="mt-6 text-cafe-700">{error || 'Este registro no existe o fue borrado.'}</p>
      </section>
    )
  }

  const { registro: r, items } = datos
  const esVenta = r.tipo === 'venta'
  const manual = r.precio_unitario_manual !== null

  function duplicar() {
    const hacer = () => {
      const rapidas = config?.cantidades_rapidas ?? CONFIGURACION_DEFAULT.cantidades_rapidas
      guardarCalculoEnCurso(estadoDesdeRegistro(r, items, rapidas))
      navigate('/calcular')
    }
    if (leerCalculoEnCurso().lineas.length > 0) {
      setConfirmacion({
        titulo: 'Reemplazar el cálculo en curso',
        mensaje: 'En Calcular hay un cálculo a medio hacer. Se va a reemplazar por esta copia con los precios de hoy.',
        textoConfirmar: 'Reemplazar',
        onConfirmar: hacer,
      })
    } else {
      hacer()
    }
  }

  function pedirBorrado() {
    setConfirmacion({
      titulo: esVenta ? 'Borrar venta' : 'Borrar cálculo',
      mensaje: `¿Seguro que querés borrar "${r.nombre}"? No se puede deshacer.`,
      textoConfirmar: 'Borrar',
      peligro: true,
      onConfirmar: async () => {
        try {
          await borrarRegistro(r.id)
          navigate('/historial', { replace: true })
        } catch (err) {
          setConfirmacion({ titulo: 'No se pudo borrar', mensaje: err.message, soloAceptar: true })
        }
      },
    })
  }

  async function editar(v) {
    const nombre = v.nombre.trim()
    if (!nombre) return 'Poné un nombre.'
    const cambios = { nombre, notas: v.notas.trim() || null }
    if (esVenta) {
      if (!v.fecha) return 'Indicá la fecha de la venta.'
      cambios.cliente = v.cliente.trim() || null
      cambios.fecha_venta = v.fecha
    }
    const actualizado = await actualizarRegistro(r.id, cambios)
    setDatos((d) => ({ ...d, registro: { ...d.registro, ...actualizado } }))
    setDialogo(null)
    return null
  }

  async function convertirEnVenta(v) {
    const cantidad = parsearCantidad(v.cantidad)
    if (!cantidad) return 'La cantidad tiene que ser un número entero mayor a 0.'
    const { registro, items: nuevos, error } = ventaDesdeCalculo(r, items, { cantidad, cliente: v.cliente, fechaVenta: v.fecha, notas: v.notas })
    if (error) return error
    const { id: nuevoId } = await guardarRegistro({ registro, items: nuevos })
    setDialogo(null)
    navigate(`/historial/${nuevoId}`)
    return null
  }

  async function guardarComoPlantilla({ nombre, porcentaje }) {
    const nuevos = itemsDesdeLineas(items.map((i) => ({ insumo_id: i.insumo_id, cantidad: i.cantidad })))
    const problema = validarPlantilla({ nombre, items: nuevos })
    if (problema) return problema
    const { id: plantillaId } = await crearPlantilla({ nombre: nombre.trim(), porcentaje_mano_obra: porcentaje }, nuevos)
    setDialogo(null)
    navigate(`/plantillas/${plantillaId}`)
    return null
  }

  return (
    <section>
      <Link to="/historial" className="text-sm text-cafe-500 hover:text-rosa-600">← Historial</Link>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold">{r.nombre}</h1>
        <EtiquetaTipo tipo={r.tipo} />
      </div>
      <p className="mt-1 text-sm text-cafe-500">
        {esVenta ? 'Vendida el' : 'Guardado el'} {formatearFecha(fechaDeRegistro(r))}
        {r.cliente && ` · Cliente: ${r.cliente}`}
      </p>
      {r.notas && <p className="mt-2 rounded-lg bg-beige-50 px-3 py-2 text-sm whitespace-pre-line text-cafe-700">{r.notas}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-primario" onClick={duplicar}>Duplicar con precios de hoy</button>
        {!esVenta && (
          <button type="button" className="btn-secundario" onClick={() => setDialogo('venta')}>Convertir en venta</button>
        )}
        <button type="button" className="btn-secundario" onClick={() => setDialogo('presupuesto')}>Generar presupuesto</button>
        <button type="button" className="btn-secundario" onClick={() => setDialogo('plantilla')}>Guardar como plantilla</button>
        <button type="button" className="btn-secundario" onClick={() => setDialogo('editar')}>Editar</button>
        <button type="button" className="btn-peligro" onClick={pedirBorrado}>Borrar</button>
      </div>

      <div className="mt-4 rounded-xl border border-beige-200 bg-white">
        <div className="flex items-baseline justify-between border-b border-beige-200 px-4 py-3">
          <h2 className="font-semibold">Materiales</h2>
          <span className="text-xs text-cafe-500">Precios al {formatearFecha(r.created_at)}</span>
        </div>
        <ul className="divide-y divide-beige-200">
          {items.map((i) => {
            const unidad = unidadDeUso({ categoria: i.categoria_snapshot, unidad_base: i.unidad_snapshot })
            return (
              <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{i.nombre_snapshot}</p>
                  <p className="text-cafe-500">
                    {formatearNumero(i.cantidad)} {unidad === 'etiqueta' && Number(i.cantidad) !== 1 ? 'etiquetas' : unidad} × {formatearPesos(i.costo_unitario_snapshot)}
                  </p>
                </div>
                <span className="font-semibold">{formatearPesos(i.subtotal)}</span>
              </li>
            )
          })}
        </ul>
        <dl className="space-y-1 rounded-b-xl bg-beige-100 px-4 py-4 text-sm">
          <Fila nombre="Costo de materiales" valor={formatearPesos(r.costo_materiales_unitario)} />
          <Fila
            nombre={manual ? 'Precio fijado a mano' : 'Mano de obra'}
            valor={manual ? formatearPesos(r.precio_unitario_manual) : `${formatearDecimal(r.porcentaje_mano_obra)} %`}
          />
          {manual && <Fila nombre="% resultante" valor={`${formatearDecimal(r.porcentaje_mano_obra)} %`} />}
          <Fila nombre="Precio" valor={formatearPesos(r.precio_unitario)} />
          <Fila nombre="Ganancia" valor={formatearPesos(r.ganancia_unitaria)} negativo={Number(r.ganancia_unitaria) < 0} />
        </dl>
      </div>

      <div className="mt-4 rounded-xl border border-beige-200 bg-white p-4">
        <h2 className="mb-2 font-semibold">
          Total para {formatearNumero(r.cantidad)} {Number(r.cantidad) === 1 ? 'vela' : 'velas'}
        </h2>
        <dl className="space-y-1 text-sm">
          <Fila nombre="Costo del lote" valor={formatearPesos(r.costo_total)} />
          <Fila nombre="Precio total" valor={formatearPesos(r.precio_total)} grande />
          <Fila nombre="Ganancia total" valor={formatearPesos(r.ganancia_total)} grande negativo={Number(r.ganancia_total) < 0} />
        </dl>
      </div>

      {dialogo === 'editar' && (
        <DialogoRegistro
          titulo="Editar"
          campos={esVenta ? ['nombre', 'cliente', 'fecha', 'notas'] : ['nombre', 'notas']}
          inicial={{ nombre: r.nombre, cliente: r.cliente ?? '', fecha: r.fecha_venta ?? '', notas: r.notas ?? '' }}
          onGuardar={editar}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {dialogo === 'venta' && (
        <DialogoRegistro
          titulo="Convertir en venta"
          campos={['cliente', 'cantidad', 'fecha', 'notas']}
          inicial={{ cantidad: String(r.cantidad), fecha: hoyLocal() }}
          textoBoton="Registrar venta"
          resumen={(v) => {
            const n = parsearCantidad(v.cantidad)
            return n ? (
              <>
                Con los precios de este cálculo: {formatearNumero(n)} × {formatearPesos(r.precio_unitario)} ={' '}
                <strong>{formatearPesos(Number(r.precio_unitario) * n)}</strong>
              </>
            ) : (
              'Indicá la cantidad.'
            )
          }}
          onGuardar={convertirEnVenta}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {dialogo === 'presupuesto' && (
        <DialogoPresupuesto
          inicial={{ producto: r.nombre, cliente: r.cliente ?? '', cantidad: r.cantidad }}
          precioUnitario={Number(r.precio_unitario)}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {dialogo === 'plantilla' && (
        <DialogoPlantilla
          nombreInicial={r.nombre}
          porcentajeActual={Number(r.porcentaje_mano_obra)}
          porcentajeDefault={config?.porcentaje_mano_obra_default ?? CONFIGURACION_DEFAULT.porcentaje_mano_obra_default}
          onGuardar={guardarComoPlantilla}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {confirmacion && <Confirmar {...confirmacion} onCancelar={() => setConfirmacion(null)} />}
    </section>
  )
}

function Fila({ nombre, valor, grande = false, negativo = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-cafe-700">{nombre}</dt>
      <dd className={`${grande ? 'text-base font-semibold' : 'font-medium'} ${negativo ? 'text-red-700' : ''}`}>{valor}</dd>
    </div>
  )
}
