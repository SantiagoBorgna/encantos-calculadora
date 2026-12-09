import { calcularLote } from '../lib/calculos.js'
import { formatearNumero, formatearPesos } from '../lib/formato.js'

// Bloque C: simulador mayorista. Celular: tarjeta de la cantidad elegida. PC: tabla con todas.
export default function BloqueSimulador({ base, cantidadesRapidas, cantidad, cantidadLibreTexto, cantidadLibre, onElegir, onCambiarLibre }) {
  const filas = [...cantidadesRapidas]
  if (cantidad && !filas.includes(cantidad)) filas.push(cantidad)
  filas.sort((a, b) => a - b)
  const elegido = calcularLote(base, cantidad)
  const libreInvalida = cantidadLibreTexto !== '' && cantidadLibreTexto !== undefined && !cantidadLibre

  return (
    <div className="mt-4 rounded-xl border border-crema-200 bg-white">
      <div className="border-b border-crema-200 px-4 py-3">
        <h2 className="font-semibold">Simulador mayorista</h2>
      </div>

      <div className="flex flex-wrap items-center gap-2 p-4">
        {cantidadesRapidas.map((n) => {
          const activa = !cantidadLibre && cantidad === n
          return (
            <button
              key={n}
              type="button"
              onClick={() => onElegir(n)}
              aria-pressed={activa}
              className={`min-w-12 rounded-full border px-3 py-1.5 text-sm font-medium ${
                activa ? 'border-terracota-500 bg-terracota-500 text-white' : 'border-crema-300 bg-white text-cafe-700 hover:bg-crema-200'
              }`}
            >
              {formatearNumero(n)}
            </button>
          )
        })}
        <label className="flex items-center gap-2 text-sm text-cafe-700">
          <span className="sr-only">Otra cantidad</span>
          <input
            inputMode="numeric"
            aria-label="Otra cantidad"
            placeholder="Otra"
            className={`campo w-24 py-1.5 text-right ${cantidadLibre ? 'border-terracota-400' : ''} ${libreInvalida ? 'border-red-400' : ''}`}
            value={cantidadLibreTexto ?? ''}
            onChange={(e) => onCambiarLibre(e.target.value)}
          />
          velas
        </label>
      </div>
      {libreInvalida && <p className="-mt-2 px-4 pb-3 text-sm text-red-700">Escribí un número entero mayor a 0.</p>}

      {/* Celular: la cantidad elegida */}
      <dl className="space-y-1.5 rounded-b-xl bg-crema-100 px-4 py-4 text-sm md:hidden">
        <p className="mb-2 font-medium text-cafe-700">
          Para {formatearNumero(elegido.cantidad)} {elegido.cantidad === 1 ? 'vela' : 'velas'}
        </p>
        <Fila nombre="Costo del lote" valor={elegido.costoLote} />
        <Fila nombre="Costo por unidad" valor={elegido.costoUnitario} />
        <Fila nombre="Precio al cliente por unidad" valor={elegido.precioUnitario} />
        <Fila nombre="Precio al cliente total" valor={elegido.precioTotal} grande />
        <Fila nombre="Ganancia neta por unidad" valor={elegido.gananciaUnitaria} signo />
        <Fila nombre="Ganancia neta total" valor={elegido.gananciaTotal} signo grande />
      </dl>

      {/* PC: todas las cantidades */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-right text-sm">
          <thead className="bg-crema-100 text-xs text-cafe-500">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Cantidad</th>
              <th className="px-3 py-2 font-medium">Costo lote</th>
              <th className="px-3 py-2 font-medium">Costo x u.</th>
              <th className="px-3 py-2 font-medium">Precio x u.</th>
              <th className="px-3 py-2 font-medium">Precio total</th>
              <th className="px-3 py-2 font-medium">Ganancia x u.</th>
              <th className="px-3 py-2 font-medium">Ganancia total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-crema-200">
            {filas.map((n) => {
              const l = calcularLote(base, n)
              const activa = n === cantidad
              return (
                <tr
                  key={n}
                  onClick={() => (cantidadesRapidas.includes(n) ? onElegir(n) : null)}
                  className={`${activa ? 'bg-crema-200/70 font-semibold' : 'hover:bg-crema-50'} ${cantidadesRapidas.includes(n) ? 'cursor-pointer' : ''}`}
                >
                  <td className="px-3 py-2 text-left">{formatearNumero(n)}</td>
                  <td className="px-3 py-2">{formatearPesos(l.costoLote)}</td>
                  <td className="px-3 py-2">{formatearPesos(l.costoUnitario)}</td>
                  <td className="px-3 py-2">{formatearPesos(l.precioUnitario)}</td>
                  <td className="px-3 py-2">{formatearPesos(l.precioTotal)}</td>
                  <td className={`px-3 py-2 ${l.gananciaUnitaria < 0 ? 'text-red-700' : ''}`}>{formatearPesos(l.gananciaUnitaria)}</td>
                  <td className={`px-3 py-2 ${l.gananciaTotal < 0 ? 'text-red-700' : 'text-terracota-700'}`}>{formatearPesos(l.gananciaTotal)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Fila({ nombre, valor, grande = false, signo = false }) {
  const negativo = signo && valor !== null && valor < 0
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-cafe-700">{nombre}</dt>
      <dd className={`${grande ? 'text-base font-semibold' : ''} ${negativo ? 'text-red-700' : ''}`}>{formatearPesos(valor)}</dd>
    </div>
  )
}
