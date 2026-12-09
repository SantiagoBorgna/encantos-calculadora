import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { costoUnitario, parsearNumero, unidadDeUso } from '../lib/insumos.js'
import { calcularPrecio, costoMateriales, parsearCantidad, resumenCera, subtotalLinea } from '../lib/calculos.js'
import { formatearNumero, formatearPesos, hoyLocal } from '../lib/formato.js'
import { armarRegistro } from '../lib/historial.js'
import { guardarRegistro } from '../lib/historialApi.js'
import DialogoRegistro from '../components/DialogoRegistro.jsx'
import { listarInsumos } from '../lib/insumosApi.js'
import { useCalculoEnCurso } from '../lib/useCalculoEnCurso.js'
import { CONFIGURACION_DEFAULT, useConfiguracion } from '../lib/configuracionApi.js'
import SelectorInsumo from '../components/SelectorInsumo.jsx'
import Confirmar from '../components/Confirmar.jsx'
import BloquePrecio from '../components/BloquePrecio.jsx'
import BloqueSimulador from '../components/BloqueSimulador.jsx'
import { IconoCerrar, IconoMas } from '../components/Iconos.jsx'

const POR_UNIDAD = new Set(['avio', 'contenedor', 'packaging', 'papeleria'])

export default function Calcular() {
  const [insumos, setInsumos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [calculo, setCalculo] = useCalculoEnCurso()
  const [selectorAbierto, setSelectorAbierto] = useState(false)
  const [confirmarLimpiar, setConfirmarLimpiar] = useState(false)
  const [resaltada, setResaltada] = useState(null)
  const [dialogo, setDialogo] = useState(null) // 'calculo' | 'venta'
  const [aviso, setAviso] = useState(null)
  const inputs = useRef(new Map())
  const { config } = useConfiguracion()
  const porcentajeDefault = config ? formatearNumero(config.porcentaje_mano_obra_default) : null

  // Un cálculo nuevo toma el % por defecto de Ajustes; después conserva el suyo.
  useEffect(() => {
    if (porcentajeDefault !== null && (calculo.porcentaje === undefined || calculo.porcentaje === null)) {
      setCalculo((c) => ({ ...c, porcentaje: porcentajeDefault, modo: c.modo ?? 'porcentaje' }))
    }
  }, [porcentajeDefault, calculo.porcentaje, setCalculo])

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

  // Une cada línea guardada con el insumo actual (precio de hoy).
  const lineas = useMemo(() => {
    const porId = new Map(insumos.map((i) => [i.id, i]))
    return calculo.lineas.map((l) => {
      const insumo = porId.get(l.insumo_id) ?? null
      const datos = {
        ...l,
        insumo,
        categoria: insumo?.categoria,
        costoUnitario: insumo ? costoUnitario(insumo) : null,
        cantidadNumero: parsearNumero(l.cantidad),
      }
      return { ...datos, subtotal: subtotalLinea({ cantidad: datos.cantidadNumero, costoUnitario: datos.costoUnitario }) }
    })
  }, [calculo.lineas, insumos])

  const paraCalcular = lineas.map((l) => ({ categoria: l.categoria, cantidad: l.cantidadNumero, costoUnitario: l.costoUnitario }))
  const total = costoMateriales(paraCalcular)
  const cera = resumenCera(paraCalcular)
  const modo = calculo.modo ?? 'porcentaje'
  const precio = calcularPrecio({
    costoMateriales: total,
    modo,
    porcentaje: parsearNumero(calculo.porcentaje),
    precioManual: parsearNumero(calculo.precioManual),
  })
  const cantidadesRapidas = config?.cantidades_rapidas?.length ? config.cantidades_rapidas : CONFIGURACION_DEFAULT.cantidades_rapidas
  const cantidadLibre = parsearCantidad(calculo.cantidadLibre)
  const cantidadElegida = cantidadLibre ?? calculo.cantidad ?? cantidadesRapidas[0]
  const puedeGuardar = total > 0 && precio.precioUnitario !== null

  async function guardar(tipo, valores) {
    const cantidad = parsearCantidad(valores.cantidad)
    if (!cantidad) return 'La cantidad tiene que ser un número entero mayor a 0.'
    const { registro, items, error } = armarRegistro({
      lineas: lineas.map((l) => ({ insumo: l.insumo, cantidad: l.cantidadNumero })),
      modo,
      porcentaje: parsearNumero(calculo.porcentaje),
      precioManual: parsearNumero(calculo.precioManual),
      cantidad,
      nombre: valores.nombre,
      tipo,
      cliente: valores.cliente,
      fechaVenta: valores.fecha,
      notas: valores.notas,
      plantillaId: calculo.plantillaId,
    })
    if (error) return error
    const { id } = await guardarRegistro({ registro, items })
    setDialogo(null)
    setAviso({ id, tipo })
    return null
  }

  const idsEnUso = useMemo(() => new Set(calculo.lineas.map((l) => l.insumo_id)), [calculo.lineas])

  function enfocar(insumoId) {
    setResaltada(insumoId)
    setTimeout(() => {
      const input = inputs.current.get(insumoId)
      input?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      input?.focus()
      input?.select()
    }, 50)
    setTimeout(() => setResaltada(null), 1500)
  }

  function elegir(insumo) {
    setSelectorAbierto(false)
    if (!idsEnUso.has(insumo.id)) {
      const cantidad = POR_UNIDAD.has(insumo.categoria) ? '1' : ''
      setCalculo((c) => ({ ...c, lineas: [...c.lineas, { insumo_id: insumo.id, cantidad }] }))
    }
    enfocar(insumo.id)
  }

  function cambiarCantidad(insumoId, cantidad) {
    setCalculo((c) => ({ ...c, lineas: c.lineas.map((l) => (l.insumo_id === insumoId ? { ...l, cantidad } : l)) }))
  }

  function quitar(insumoId) {
    setCalculo((c) => ({ ...c, lineas: c.lineas.filter((l) => l.insumo_id !== insumoId) }))
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Calcular</h1>
        {lineas.length > 0 && (
          <button type="button" className="btn-secundario" onClick={() => setConfirmarLimpiar(true)}>
            Limpiar
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}{' '}
          <button type="button" className="underline" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {calculo.origen && (
        <p className="mt-3 text-sm text-cafe-500">
          Copia de <Link to={`/historial/${calculo.origen.id}`} className="underline">{calculo.origen.nombre}</Link>, con los precios de hoy.
        </p>
      )}

      <div className="mt-4 rounded-xl border border-crema-200 bg-white">
        <div className="border-b border-crema-200 px-4 py-3">
          <h2 className="font-semibold">Materiales por vela</h2>
        </div>

        {cargando ? (
          <p className="p-6 text-center text-cafe-500">Cargando…</p>
        ) : lineas.length === 0 ? (
          <p className="p-6 text-center text-cafe-500">Agregá la cera, la esencia y el resto de los insumos de la vela.</p>
        ) : (
          <ul className="divide-y divide-crema-200">
            {lineas.map((l) => (
              <LineaMaterial
                key={l.insumo_id}
                linea={l}
                resaltada={resaltada === l.insumo_id}
                refInput={(el) => (el ? inputs.current.set(l.insumo_id, el) : inputs.current.delete(l.insumo_id))}
                onCambiar={(v) => cambiarCantidad(l.insumo_id, v)}
                onQuitar={() => quitar(l.insumo_id)}
              />
            ))}
          </ul>
        )}

        <div className="border-t border-crema-200 p-3">
          <button type="button" className="btn-secundario w-full sm:w-auto" onClick={() => setSelectorAbierto(true)} disabled={cargando}>
            <IconoMas className="h-5 w-5" />
            Agregar insumo
          </button>
        </div>

        <div className="rounded-b-xl bg-crema-100 px-4 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium text-cafe-700">Costo de materiales por vela</span>
            <span className="text-2xl font-semibold text-terracota-700">{formatearPesos(total)}</span>
          </div>
          {(cera.gramosCera > 0 || cera.esencia > 0) && (
            <p className="mt-1 text-sm text-cafe-500">
              Cera: {formatearNumero(cera.gramosCera)} g · Esencia: {formatearNumero(cera.esencia)} ml/g
              {cera.porcentajeEsencia !== null && ` (${formatearNumero(Math.round(cera.porcentajeEsencia * 100) / 100)} % sobre la cera)`}
            </p>
          )}
        </div>
      </div>

      <BloquePrecio
        costo={total}
        modo={modo}
        porcentajeTexto={calculo.porcentaje}
        precioTexto={calculo.precioManual}
        resultado={precio}
        onCambiarPorcentaje={(v) => setCalculo((c) => ({ ...c, modo: 'porcentaje', porcentaje: v }))}
        onCambiarPrecio={(v) => setCalculo((c) => ({ ...c, modo: 'precio', precioManual: v }))}
        onVolverAPorcentaje={() => setCalculo((c) => ({ ...c, modo: 'porcentaje' }))}
      />

      <BloqueSimulador
        base={{ costoMateriales: total, precioUnitario: precio.precioUnitario, gananciaUnitaria: precio.gananciaUnitaria }}
        cantidadesRapidas={cantidadesRapidas}
        cantidad={cantidadElegida}
        cantidadLibreTexto={calculo.cantidadLibre ?? ''}
        cantidadLibre={cantidadLibre}
        onElegir={(n) => setCalculo((c) => ({ ...c, cantidad: n, cantidadLibre: '' }))}
        onCambiarLibre={(v) => setCalculo((c) => ({ ...c, cantidadLibre: v }))}
      />

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn-primario" disabled={!puedeGuardar} onClick={() => setDialogo('calculo')}>
          Guardar en historial
        </button>
        <button type="button" className="btn-secundario" disabled={!puedeGuardar} onClick={() => setDialogo('venta')}>
          Registrar como venta
        </button>
      </div>

      {aviso && (
        <div role="status" className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          <span>{aviso.tipo === 'venta' ? 'Venta registrada.' : 'Guardado en historial.'}</span>
          <span className="flex items-center gap-3">
            <Link to={`/historial/${aviso.id}`} className="font-medium underline">Ver</Link>
            <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso"><IconoCerrar className="h-4 w-4" /></button>
          </span>
        </div>
      )}

      <p className="mt-4 text-sm text-cafe-500">
        Los precios salen de <Link to="/insumos" className="underline">Insumos</Link> y se actualizan solos si los cambiás.
      </p>

      {selectorAbierto && (
        <SelectorInsumo insumos={insumos} idsEnUso={idsEnUso} onElegir={elegir} onCerrar={() => setSelectorAbierto(false)} />
      )}

      {dialogo && (
        <DialogoRegistro
          titulo={dialogo === 'venta' ? 'Registrar como venta' : 'Guardar en historial'}
          campos={dialogo === 'venta' ? ['nombre', 'cliente', 'cantidad', 'fecha', 'notas'] : ['nombre', 'cantidad', 'notas']}
          inicial={{ nombre: calculo.origen?.nombre ?? '', cantidad: String(cantidadElegida), fecha: hoyLocal() }}
          textoBoton={dialogo === 'venta' ? 'Registrar venta' : 'Guardar'}
          resumen={(v) => {
            const n = parsearCantidad(v.cantidad)
            return n ? (
              <>
                {formatearNumero(n)} × {formatearPesos(precio.precioUnitario)} = <strong>{formatearPesos(precio.precioUnitario * n)}</strong>
                {' · '}ganancia {formatearPesos(precio.gananciaUnitaria * n)}
              </>
            ) : (
              'Indicá la cantidad.'
            )
          }}
          onGuardar={(v) => guardar(dialogo, v)}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {confirmarLimpiar && (
        <Confirmar
          titulo="Empezar de cero"
          mensaje="Se borran todas las líneas de esta vela."
          textoConfirmar="Limpiar"
          peligro
          onConfirmar={() => {
            setAviso(null)
            setCalculo({ lineas: [], modo: 'porcentaje', porcentaje: porcentajeDefault, precioManual: '', cantidad: cantidadesRapidas[0], cantidadLibre: '' })
            setConfirmarLimpiar(false)
          }}
          onCancelar={() => setConfirmarLimpiar(false)}
        />
      )}
    </section>
  )
}

function LineaMaterial({ linea, resaltada, refInput, onCambiar, onQuitar }) {
  const { insumo } = linea
  const sinCantidad = !(linea.cantidadNumero > 0)

  if (!insumo) {
    return (
      <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
        <span className="text-red-700">Este insumo ya no existe. Quitalo de la vela.</span>
        <button type="button" onClick={onQuitar} className="rounded-lg p-1.5 text-cafe-500 hover:bg-crema-200" aria-label="Quitar línea">
          <IconoCerrar className="h-5 w-5" />
        </button>
      </li>
    )
  }

  const unidad = unidadDeUso(insumo)
  return (
    <li className={`px-4 py-3 transition-colors ${resaltada ? 'bg-crema-200' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{insumo.nombre}</p>
          <p className="text-sm text-cafe-500">
            {formatearPesos(linea.costoUnitario)} / {unidad}
            {!insumo.activo && <span className="ml-2 text-terracota-600">(archivado)</span>}
          </p>
          {linea.costoAnterior !== undefined && linea.costoUnitario !== null && Math.abs(linea.costoAnterior - linea.costoUnitario) > 1e-9 && (
            <p className="text-xs text-terracota-700">
              Antes {formatearPesos(linea.costoAnterior)} → ahora {formatearPesos(linea.costoUnitario)} / {unidad}
            </p>
          )}
        </div>
        <button type="button" onClick={onQuitar} className="-mt-1 -mr-1.5 rounded-lg p-1.5 text-cafe-500 hover:bg-crema-200" aria-label={`Quitar ${insumo.nombre}`}>
          <IconoCerrar className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2">
          <input
            ref={refInput}
            inputMode="decimal"
            aria-label={`Cantidad de ${insumo.nombre}`}
            className={`campo w-24 py-1.5 text-right ${linea.cantidad !== '' && sinCantidad ? 'border-red-400' : ''}`}
            placeholder="0"
            value={linea.cantidad}
            onChange={(e) => onCambiar(e.target.value)}
          />
          <span className="text-sm text-cafe-700">{unidad === 'etiqueta' ? 'etiquetas' : unidad}</span>
        </label>
        <span className={`font-semibold ${sinCantidad ? 'text-cafe-500' : ''}`}>{formatearPesos(linea.subtotal)}</span>
      </div>
    </li>
  )
}
