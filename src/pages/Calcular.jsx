import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { parsearNumero } from '../lib/insumos.js'
import { calcularPrecio, parsearCantidad } from '../lib/calculos.js'
import { formatearNumero, formatearPesos, hoyLocal } from '../lib/formato.js'
import { armarRegistro } from '../lib/historial.js'
import { guardarRegistro } from '../lib/historialApi.js'
import DialogoRegistro from '../components/DialogoRegistro.jsx'
import DialogoPlantilla from '../components/DialogoPlantilla.jsx'
import DialogoPresupuesto from '../components/DialogoPresupuesto.jsx'
import SelectorPlantilla from '../components/SelectorPlantilla.jsx'
import { estadoDesdePlantilla, itemsDesdeLineas, validarPlantilla } from '../lib/plantillas.js'
import { actualizarPlantilla, crearPlantilla } from '../lib/plantillasApi.js'
import { listarInsumos } from '../lib/insumosApi.js'
import { useCalculoEnCurso } from '../lib/useCalculoEnCurso.js'
import { CONFIGURACION_DEFAULT, useConfiguracion } from '../lib/configuracionApi.js'
import EditorMateriales, { enriquecerLineas, totalesDeLineas } from '../components/EditorMateriales.jsx'
import Confirmar from '../components/Confirmar.jsx'
import BloquePrecio from '../components/BloquePrecio.jsx'
import BloqueSimulador from '../components/BloqueSimulador.jsx'
import { IconoCerrar } from '../components/Iconos.jsx'

export default function Calcular() {
  const [insumos, setInsumos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [calculo, setCalculo] = useCalculoEnCurso()
  const [confirmarLimpiar, setConfirmarLimpiar] = useState(false)
  const [dialogo, setDialogo] = useState(null) // 'calculo' | 'venta' | 'plantilla' | 'presupuesto'
  const [selectorPlantilla, setSelectorPlantilla] = useState(false)
  const [confirmacion, setConfirmacion] = useState(null)
  const [aviso, setAviso] = useState(null)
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

  const cm3PorKg = config?.esencia_cm3_por_kg ?? CONFIGURACION_DEFAULT.esencia_cm3_por_kg
  const lineas = useMemo(() => enriquecerLineas(calculo.lineas, insumos, cm3PorKg), [calculo.lineas, insumos, cm3PorKg])
  const { total } = totalesDeLineas(lineas)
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

  const pctDefaultNumero = config?.porcentaje_mano_obra_default ?? CONFIGURACION_DEFAULT.porcentaje_mano_obra_default
  const archivadosEnUso = lineas.filter((l) => l.insumo && !l.insumo.activo).map((l) => l.insumo.nombre)

  function elegirPlantilla(p) {
    setSelectorPlantilla(false)
    const cargar = () => {
      setAviso(null)
      setCalculo(estadoDesdePlantilla(p, p.items, pctDefaultNumero, cantidadesRapidas))
      setConfirmacion(null)
    }
    if (calculo.lineas.length > 0) {
      setConfirmacion({
        titulo: 'Reemplazar el cálculo en curso',
        mensaje: `Se van a reemplazar las líneas actuales por la plantilla "${p.nombre}".`,
        textoConfirmar: 'Reemplazar',
        onConfirmar: cargar,
      })
    } else {
      cargar()
    }
  }

  async function guardarPlantilla({ modo: modoPlantilla, nombre, porcentaje }) {
    const items = itemsDesdeLineas(lineas.map((l) => ({ insumo_id: l.insumo ? l.insumo_id : null, cantidad: l.cantidadNumero })))
    const problema = validarPlantilla({ nombre, items })
    if (problema) return problema
    const datos = { nombre: nombre.trim(), porcentaje_mano_obra: porcentaje }
    let id = calculo.plantillaId
    if (modoPlantilla === 'actualizar' && id) {
      await actualizarPlantilla(id, datos, items)
    } else {
      id = (await crearPlantilla(datos, items)).id
    }
    setCalculo((c) => ({ ...c, plantillaId: id, plantillaNombre: datos.nombre }))
    setDialogo(null)
    setAviso({ id, tipo: 'plantilla' })
    return null
  }

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Calcular</h1>
        <div className="flex gap-2">
          <button type="button" className="btn-secundario" onClick={() => setSelectorPlantilla(true)} disabled={cargando}>
            Usar plantilla
          </button>
          {lineas.length > 0 && (
            <button type="button" className="btn-secundario" onClick={() => setConfirmarLimpiar(true)}>
              Limpiar
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}{' '}
          <button type="button" className="font-medium text-rosa-600 hover:text-rosa-700" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {calculo.plantillaId && calculo.plantillaNombre && !calculo.origen && (
        <p className="mt-3 text-sm text-cafe-500">
          Plantilla: <Link to={`/plantillas/${calculo.plantillaId}`} className="font-medium text-rosa-600 hover:text-rosa-700">{calculo.plantillaNombre}</Link>, con los precios de hoy.
        </p>
      )}
      {archivadosEnUso.length > 0 && (
        <p className="mt-2 rounded-lg bg-rosa-100 px-3 py-2 text-sm text-rosa-700">
          Ojo: {archivadosEnUso.length === 1 ? 'este insumo está archivado' : 'estos insumos están archivados'}: {archivadosEnUso.join(', ')}.
        </p>
      )}
      {calculo.origen && (
        <p className="mt-3 text-sm text-cafe-500">
          Copia de <Link to={`/historial/${calculo.origen.id}`} className="font-medium text-rosa-600 hover:text-rosa-700">{calculo.origen.nombre}</Link>, con los precios de hoy.
        </p>
      )}

      <EditorMateriales
        cm3PorKg={cm3PorKg}
        insumos={insumos}
        lineas={lineas}
        cargando={cargando}
        onCambiarLineas={(f) => setCalculo((c) => ({ ...c, lineas: f(c.lineas) }))}
      />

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
        <button type="button" className="btn-secundario" disabled={total <= 0} onClick={() => setDialogo('plantilla')}>
          Guardar como plantilla
        </button>
        <button type="button" className="btn-secundario" disabled={!puedeGuardar || !(precio.precioUnitario > 0)} onClick={() => setDialogo('presupuesto')}>
          Generar presupuesto
        </button>
      </div>

      {aviso && (
        <div role="status" className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          <span>{{ venta: 'Venta registrada.', plantilla: 'Plantilla guardada.' }[aviso.tipo] ?? 'Guardado en historial.'}</span>
          <span className="flex items-center gap-3">
            <Link to={aviso.tipo === 'plantilla' ? `/plantillas/${aviso.id}` : `/historial/${aviso.id}`} className="font-medium hover:opacity-80">Ver</Link>
            <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso"><IconoCerrar className="h-4 w-4" /></button>
          </span>
        </div>
      )}

      <p className="mt-4 text-sm text-cafe-500">
        Los precios salen de <Link to="/insumos" className="font-medium text-rosa-600 hover:text-rosa-700">Insumos</Link> y se actualizan solos si los cambiás.
      </p>

      {selectorPlantilla && (
        <SelectorPlantilla insumos={insumos} porcentajeDefault={pctDefaultNumero} onElegir={elegirPlantilla} onCerrar={() => setSelectorPlantilla(false)} />
      )}

      {dialogo === 'plantilla' && (
        <DialogoPlantilla
          nombreInicial={calculo.origen?.nombre ?? ''}
          porcentajeActual={precio.porcentaje}
          porcentajeDefault={pctDefaultNumero}
          plantillaOrigen={calculo.plantillaId && calculo.plantillaNombre ? { id: calculo.plantillaId, nombre: calculo.plantillaNombre } : null}
          onGuardar={guardarPlantilla}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {dialogo === 'presupuesto' && (
        <DialogoPresupuesto
          inicial={{ producto: calculo.origen?.nombre ?? calculo.plantillaNombre ?? '', cantidad: cantidadElegida }}
          precioUnitario={precio.precioUnitario}
          onCerrar={() => setDialogo(null)}
        />
      )}

      {confirmacion && <Confirmar {...confirmacion} onCancelar={() => setConfirmacion(null)} />}

      {(dialogo === 'calculo' || dialogo === 'venta') && (
        <DialogoRegistro
          titulo={dialogo === 'venta' ? 'Registrar como venta' : 'Guardar en historial'}
          campos={dialogo === 'venta' ? ['nombre', 'cliente', 'cantidad', 'fecha', 'notas'] : ['nombre', 'cantidad', 'notas']}
          inicial={{ nombre: calculo.origen?.nombre ?? calculo.plantillaNombre ?? '', cantidad: String(cantidadElegida), fecha: hoyLocal() }}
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
