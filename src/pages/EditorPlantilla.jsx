import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { actualizarPlantilla, crearPlantilla, obtenerPlantilla } from '../lib/plantillasApi.js'
import { listarInsumos } from '../lib/insumosApi.js'
import { itemsDesdeLineas, validarPlantilla } from '../lib/plantillas.js'
import { calcularPrecio } from '../lib/calculos.js'
import { parsearNumero } from '../lib/insumos.js'
import { formatearDecimal, formatearPesos } from '../lib/formato.js'
import { CONFIGURACION_DEFAULT, useConfiguracion } from '../lib/configuracionApi.js'
import EditorMateriales, { enriquecerLineas, totalesDeLineas } from '../components/EditorMateriales.jsx'
import Confirmar from '../components/Confirmar.jsx'
import { usarPlantilla } from './Plantillas.jsx'

const aTexto = (n) => String(Number(n)).replace('.', ',')

export default function EditorPlantilla() {
  const { id } = useParams()
  const nueva = id === 'nueva'
  const navigate = useNavigate()
  const { config } = useConfiguracion()
  const porcentajeDefault = config?.porcentaje_mano_obra_default ?? CONFIGURACION_DEFAULT.porcentaje_mano_obra_default

  const [insumos, setInsumos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [noExiste, setNoExiste] = useState(false)
  const [error, setError] = useState('')
  const [nombre, setNombre] = useState('')
  const [notas, setNotas] = useState('')
  const [usarDefault, setUsarDefault] = useState(true)
  const [porcentaje, setPorcentaje] = useState('')
  const [lineasRaw, setLineasRaw] = useState([])
  const [guardando, setGuardando] = useState(false)
  const [guardada, setGuardada] = useState(null) // plantilla tal como quedó guardada (para "Usar")
  const [confirmacion, setConfirmacion] = useState(null)

  useEffect(() => {
    let vigente = true
    Promise.all([listarInsumos(), nueva ? null : obtenerPlantilla(id)])
      .then(([i, p]) => {
        if (!vigente) return
        setInsumos(i)
        if (!nueva) {
          if (!p) return setNoExiste(true)
          setNombre(p.nombre)
          setNotas(p.notas ?? '')
          setUsarDefault(p.porcentaje_mano_obra === null)
          setPorcentaje(p.porcentaje_mano_obra === null ? '' : aTexto(p.porcentaje_mano_obra))
          setLineasRaw(p.items.map((it) => ({ insumo_id: it.insumo_id, cantidad: aTexto(it.cantidad) })))
          setGuardada(p)
        }
      })
      .catch((err) => vigente && setError(err.message || 'No se pudo cargar.'))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [id, nueva])

  const cm3PorKg = config?.esencia_cm3_por_kg ?? CONFIGURACION_DEFAULT.esencia_cm3_por_kg
  const lineas = useMemo(() => enriquecerLineas(lineasRaw, insumos, cm3PorKg), [lineasRaw, insumos, cm3PorKg])
  const { total } = totalesDeLineas(lineas)
  const porcentajeEfectivo = usarDefault ? porcentajeDefault : parsearNumero(porcentaje)
  const precio = calcularPrecio({ costoMateriales: total, porcentaje: porcentajeEfectivo })

  async function guardar() {
    setError('')
    const items = itemsDesdeLineas(lineas.map((l) => ({ insumo_id: l.insumo ? l.insumo_id : null, cantidad: l.cantidadNumero })))
    const problema = validarPlantilla({ nombre, items })
    if (problema) return setError(problema)
    let pct = null
    if (!usarDefault) {
      pct = parsearNumero(porcentaje)
      if (pct === null || pct < 0) return setError('Ingresá un % válido o usá el de Ajustes.')
    }
    const datos = { nombre: nombre.trim(), porcentaje_mano_obra: pct, notas: notas.trim() || null }
    setGuardando(true)
    try {
      if (nueva) {
        const { id: nuevoId } = await crearPlantilla(datos, items)
        navigate(`/plantillas/${nuevoId}`, { replace: true })
      } else {
        await actualizarPlantilla(id, datos, items)
        setGuardada({ id, ...datos, items })
        setError('')
      }
      setConfirmacion({ titulo: 'Plantilla guardada', mensaje: `"${datos.nombre}" quedó guardada.`, soloAceptar: true })
    } catch (err) {
      setError(err.message || 'No se pudo guardar.')
    } finally {
      setGuardando(false)
    }
  }

  if (noExiste) {
    return (
      <section>
        <Link to="/plantillas" className="text-sm text-cafe-500 hover:text-rosa-600">← Plantillas</Link>
        <p className="mt-6 text-cafe-700">Esta plantilla no existe o fue borrada.</p>
      </section>
    )
  }

  return (
    <section>
      <Link to="/plantillas" className="text-sm text-cafe-500 hover:text-rosa-600">← Plantillas</Link>
      <h1 className="mt-3 text-2xl font-semibold">{nueva ? 'Nueva plantilla' : 'Editar plantilla'}</h1>

      <div className="mt-4 rounded-xl border border-beige-200 bg-white p-4">
        <label htmlFor="pl-nombre" className="etiqueta">Nombre</label>
        <input id="pl-nombre" className="campo" placeholder="Ej. Vela frasco 200 g" value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={cargando} />

        <span className="etiqueta mt-4">% de mano de obra</span>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-rosa-500" checked={usarDefault} onChange={(e) => setUsarDefault(e.target.checked)} />
          Usar el % por defecto de Ajustes ({formatearDecimal(porcentajeDefault)} %)
        </label>
        {!usarDefault && (
          <div className="relative mt-2 w-32">
            <input aria-label="% propio de la plantilla" inputMode="decimal" className="campo pr-8 text-right" value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-cafe-500">%</span>
          </div>
        )}

        <label htmlFor="pl-notas" className="etiqueta mt-4">Notas <span className="font-normal text-cafe-500">(opcional)</span></label>
        <textarea id="pl-notas" rows={2} className="campo" value={notas} onChange={(e) => setNotas(e.target.value)} />
      </div>

      <EditorMateriales
        cm3PorKg={cm3PorKg}
        insumos={insumos}
        lineas={lineas}
        cargando={cargando}
        onCambiarLineas={(f) => setLineasRaw((ls) => f(ls))}
        textoVacio="Agregá los insumos de la receta con sus cantidades."
      />

      <dl className="mt-4 space-y-1 rounded-xl border border-beige-200 bg-white px-4 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-cafe-700">Mano de obra (ganancia) a precios de hoy</dt>
          <dd className="font-semibold">{formatearPesos(precio.gananciaUnitaria)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="font-medium text-cafe-700">Precio a precios de hoy</dt>
          <dd className="text-xl font-semibold text-rosa-700">{formatearPesos(precio.precioUnitario)}</dd>
        </div>
      </dl>

      {error && <p className="error-campo" role="alert">{error}</p>}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn-primario" onClick={guardar} disabled={cargando || guardando}>
          {guardando ? 'Guardando…' : 'Guardar plantilla'}
        </button>
        {guardada && (
          <button
            type="button"
            className="btn-secundario"
            onClick={() => usarPlantilla({ plantilla: guardada, config, alTerminar: () => navigate('/calcular'), confirmar: setConfirmacion })}
          >
            Usar en Calcular
          </button>
        )}
      </div>
      {guardada && <p className="mt-2 text-xs text-cafe-500">"Usar en Calcular" usa la versión guardada.</p>}

      {confirmacion && <Confirmar {...confirmacion} onCancelar={() => setConfirmacion(null)} />}
    </section>
  )
}
