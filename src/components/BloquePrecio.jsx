import { formatearDecimal, formatearPesos } from '../lib/formato.js'

// Bloque B: % de mano de obra y precio, vinculados.
// Queda fijo el último campo que se escribió; el otro se recalcula.
export default function BloquePrecio({ costo, modo, porcentajeTexto, precioTexto, resultado, onCambiarPorcentaje, onCambiarPrecio, onVolverAPorcentaje }) {
  const valorPorcentaje = modo === 'porcentaje' ? porcentajeTexto ?? '' : formatearDecimal(resultado.porcentaje)
  const valorPrecio = modo === 'precio' ? precioTexto ?? '' : formatearDecimal(resultado.precioUnitario, { fijo: true })
  const negativa = resultado.gananciaUnitaria !== null && resultado.gananciaUnitaria < 0

  return (
    <div className="mt-4 rounded-xl border border-beige-200 bg-white">
      <div className="border-b border-beige-200 px-4 py-3">
        <h2 className="font-semibold">Mano de obra y precio</h2>
      </div>

      <div className="grid grid-cols-2 gap-3 p-4">
        <div>
          <label htmlFor="porcentaje" className="etiqueta">% mano de obra</label>
          <div className="relative">
            <input
              id="porcentaje"
              inputMode="decimal"
              className={`campo pr-8 text-right ${modo === 'porcentaje' ? 'border-rosa-400' : 'bg-beige-50'}`}
              value={valorPorcentaje}
              placeholder={costo > 0 ? '' : '—'}
              onChange={(e) => onCambiarPorcentaje(e.target.value)}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-cafe-500">%</span>
          </div>
        </div>
        <div>
          <label htmlFor="precio-venta" className="etiqueta">Precio</label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-cafe-500">$</span>
            <input
              id="precio-venta"
              inputMode="decimal"
              className={`campo pl-7 text-right ${modo === 'precio' ? 'border-rosa-400' : 'bg-beige-50'}`}
              value={valorPrecio}
              onChange={(e) => onCambiarPrecio(e.target.value)}
            />
          </div>
        </div>
      </div>

      {modo === 'precio' && (
        <div className="mx-4 -mt-1 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-beige-100 px-3 py-2 text-sm">
          <span className="text-cafe-700">Precio fijado a mano: el % se recalcula.</span>
          <button type="button" className="font-medium text-rosa-600 hover:text-rosa-700" onClick={onVolverAPorcentaje}>
            Volver al {porcentajeTexto || '—'} %
          </button>
        </div>
      )}

      {modo === 'precio' && costo <= 0 && (
        <p className="mx-4 mb-3 text-sm text-cafe-500">Sin costo de materiales no se puede calcular el %.</p>
      )}

      <dl className="space-y-1 rounded-b-xl bg-beige-100 px-4 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-cafe-700">Mano de obra (ganancia)</dt>
          <dd className={`font-semibold ${negativa ? 'text-red-700' : ''}`}>{formatearPesos(resultado.gananciaUnitaria)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="font-medium text-cafe-700">Precio final</dt>
          <dd className="text-2xl font-semibold text-rosa-700">{formatearPesos(resultado.precioUnitario)}</dd>
        </div>
        {negativa && (
          <p role="alert" className="pt-1 text-sm text-red-700">
            El precio está por debajo del costo de materiales: perdés {formatearPesos(-resultado.gananciaUnitaria)} en cada una.
          </p>
        )}
      </dl>
    </div>
  )
}
