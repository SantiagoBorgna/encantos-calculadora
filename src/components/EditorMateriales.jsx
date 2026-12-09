import { useMemo, useRef, useState } from 'react'
import { cantidadInicial, costoUnitario, parsearNumero, unidadDeUso } from '../lib/insumos.js'
import { cantidadEsenciaAutomatica, costoMateriales, resumenCera, subtotalLinea } from '../lib/calculos.js'
import { formatearNumero, formatearPesos } from '../lib/formato.js'
import SelectorInsumo from './SelectorInsumo.jsx'
import { IconoCerrar, IconoMas } from './Iconos.jsx'

// Une cada línea guardada ({ insumo_id, cantidad, auto?, costoAnterior? }) con el insumo actual (precio de hoy).
// Las esencias con auto: true calculan su cantidad según la cera (cm3PorKg).
export function enriquecerLineas(lineas, insumos, cm3PorKg = 0) {
  const porId = new Map(insumos.map((i) => [i.id, i]))
  const esAuto = (l) => l.auto && porId.get(l.insumo_id)?.categoria === 'esencia'
  const gramosCera = lineas
    .filter((l) => porId.get(l.insumo_id)?.categoria === 'cera')
    .reduce((t, l) => t + (parsearNumero(l.cantidad) > 0 ? parsearNumero(l.cantidad) : 0), 0)
  const autoEsencia = cantidadEsenciaAutomatica(gramosCera, cm3PorKg, lineas.filter(esAuto).length)
  return lineas.map((l) => {
    const insumo = porId.get(l.insumo_id) ?? null
    const costo = insumo ? costoUnitario(insumo) : null
    const auto = esAuto(l)
    const cantidadNumero = auto ? autoEsencia : parsearNumero(l.cantidad)
    return {
      ...l,
      ...(auto ? { cantidad: autoEsencia > 0 ? String(autoEsencia).replace('.', ',') : '' } : {}),
      auto,
      insumo,
      categoria: insumo?.categoria,
      costoUnitario: costo,
      cantidadNumero,
      subtotal: subtotalLinea({ cantidad: cantidadNumero, costoUnitario: costo }),
    }
  })
}

export function totalesDeLineas(lineas) {
  const paraCalcular = lineas.map((l) => ({ categoria: l.categoria, cantidad: l.cantidadNumero, costoUnitario: l.costoUnitario }))
  return { total: costoMateriales(paraCalcular), cera: resumenCera(paraCalcular) }
}

// Tarjeta "Materiales": líneas, agregar insumo y costo total. La usan Calcular y el editor de plantillas.
// onCambiarLineas recibe una función (lineasAnteriores) => lineasNuevas.
export default function EditorMateriales({ insumos, lineas, cargando, onCambiarLineas, textoVacio, cm3PorKg }) {
  const [selectorAbierto, setSelectorAbierto] = useState(false)
  const [resaltada, setResaltada] = useState(null)
  const inputs = useRef(new Map())
  const idsEnUso = useMemo(() => new Set(lineas.map((l) => l.insumo_id)), [lineas])
  const { total, cera } = totalesDeLineas(lineas)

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
      const auto = insumo.categoria === 'esencia' && cm3PorKg > 0
      onCambiarLineas((ls) => [...ls, { insumo_id: insumo.id, cantidad: cantidadInicial(insumo), ...(auto ? { auto: true } : {}) }])
    }
    enfocar(insumo.id)
  }

  // Escribir una cantidad pasa la línea a manual.
  const cambiarCantidad = (insumoId, cantidad) =>
    onCambiarLineas((ls) => ls.map((l) => (l.insumo_id === insumoId ? { ...l, cantidad, auto: false } : l)))
  const volverAAutomatico = (insumoId) =>
    onCambiarLineas((ls) => ls.map((l) => (l.insumo_id === insumoId ? { ...l, auto: true } : l)))
  const quitar = (insumoId) => onCambiarLineas((ls) => ls.filter((l) => l.insumo_id !== insumoId))

  return (
    <div className="mt-4 rounded-xl border border-beige-200 bg-white">
      <div className="border-b border-beige-200 px-4 py-3">
        <h2 className="font-semibold">Materiales</h2>
      </div>

      {cargando ? (
        <p className="p-6 text-center text-cafe-500">Cargando…</p>
      ) : lineas.length === 0 ? (
        <p className="p-6 text-center text-cafe-500">{textoVacio ?? 'Agregá la cera, la esencia y el resto de los insumos de la vela.'}</p>
      ) : (
        <ul className="divide-y divide-beige-200">
          {lineas.map((l) => (
            <LineaMaterial
              key={l.insumo_id}
              linea={l}
              resaltada={resaltada === l.insumo_id}
              refInput={(el) => (el ? inputs.current.set(l.insumo_id, el) : inputs.current.delete(l.insumo_id))}
              cm3PorKg={cm3PorKg}
              onCambiar={(v) => cambiarCantidad(l.insumo_id, v)}
              onAutomatico={() => volverAAutomatico(l.insumo_id)}
              onQuitar={() => quitar(l.insumo_id)}
            />
          ))}
        </ul>
      )}

      <div className="border-t border-beige-200 p-3">
        <button type="button" className="btn-secundario w-full sm:w-auto" onClick={() => setSelectorAbierto(true)} disabled={cargando}>
          <IconoMas className="h-5 w-5" />
          Agregar insumo
        </button>
      </div>

      <div className="rounded-b-xl bg-beige-100 px-4 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium text-cafe-700">Costo de materiales</span>
          <span className="text-2xl font-semibold text-rosa-700">{formatearPesos(total)}</span>
        </div>
        {(cera.gramosCera > 0 || cera.esencia > 0) && (
          <p className="mt-1 text-sm text-cafe-500">
            Cera: {formatearNumero(cera.gramosCera)} g · Esencia: {formatearNumero(cera.esencia)} cm³
            {cera.porcentajeEsencia !== null && ` (${formatearNumero(Math.round(cera.porcentajeEsencia * 100) / 100)} % sobre la cera)`}
          </p>
        )}
      </div>

      {selectorAbierto && (
        <SelectorInsumo insumos={insumos} idsEnUso={idsEnUso} onElegir={elegir} onCerrar={() => setSelectorAbierto(false)} />
      )}
    </div>
  )
}

function LineaMaterial({ linea, resaltada, refInput, onCambiar, onQuitar, onAutomatico, cm3PorKg }) {
  const { insumo } = linea
  const sinCantidad = !(linea.cantidadNumero > 0)

  if (!insumo) {
    return (
      <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
        <span className="text-red-700">Este insumo ya no existe. Quitalo de la vela.</span>
        <button type="button" onClick={onQuitar} className="rounded-lg p-1.5 text-cafe-500 hover:bg-beige-200" aria-label="Quitar línea">
          <IconoCerrar className="h-5 w-5" />
        </button>
      </li>
    )
  }

  const unidad = unidadDeUso(insumo)
  return (
    <li className={`px-4 py-3 transition-colors ${resaltada ? 'bg-beige-200' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{insumo.nombre}</p>
          <p className="text-sm text-cafe-500">
            {formatearPesos(linea.costoUnitario)} / {unidad}
            {!insumo.activo && <span className="ml-2 text-rosa-600">(archivado)</span>}
          </p>
          {linea.costoAnterior !== undefined && linea.costoUnitario !== null && Math.abs(linea.costoAnterior - linea.costoUnitario) > 1e-9 && (
            <p className="text-xs text-rosa-700">
              Antes {formatearPesos(linea.costoAnterior)} → ahora {formatearPesos(linea.costoUnitario)} / {unidad}
            </p>
          )}
        </div>
        <button type="button" onClick={onQuitar} className="-mt-1 -mr-1.5 rounded-lg p-1.5 text-cafe-500 hover:bg-beige-200" aria-label={`Quitar ${insumo.nombre}`}>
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
      {insumo.categoria === 'esencia' && cm3PorKg > 0 && (
        <p className="mt-1 text-xs text-cafe-500">
          {linea.auto ? (
            <>Automática: {formatearNumero(cm3PorKg)} cm³ por kg de cera{linea.cantidadNumero > 0 ? '' : ' (agregá la cera)'}.</>
          ) : (
            <>
              Cantidad a mano.{' '}
              <button type="button" className="font-medium text-rosa-600 hover:text-rosa-700" onClick={onAutomatico}>
                Calcular según la cera ({formatearNumero(cm3PorKg)} cm³/kg)
              </button>
            </>
          )}
        </p>
      )}
    </li>
  )
}
