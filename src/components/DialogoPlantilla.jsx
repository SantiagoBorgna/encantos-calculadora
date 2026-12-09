import { useEffect, useState } from 'react'
import { formatearDecimal } from '../lib/formato.js'
import { IconoCerrar } from './Iconos.jsx'

// Guardar como plantilla (desde Calcular o desde el historial).
// plantillaOrigen: { id, nombre } si se partió de una plantilla (ofrece actualizarla).
export default function DialogoPlantilla({ nombreInicial = '', porcentajeActual, porcentajeDefault, plantillaOrigen, onGuardar, onCerrar }) {
  const [modo, setModo] = useState(plantillaOrigen ? 'actualizar' : 'nueva')
  const [nombre, setNombre] = useState(plantillaOrigen?.nombre ?? nombreInicial)
  const [usarDefault, setUsarDefault] = useState(true)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    const alEscape = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alEscape)
    return () => window.removeEventListener('keydown', alEscape)
  }, [onCerrar])

  function cambiarModo(m) {
    setModo(m)
    setNombre(m === 'actualizar' ? plantillaOrigen.nombre : nombreInicial && nombreInicial !== plantillaOrigen?.nombre ? nombreInicial : '')
    setError('')
  }

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const problema = await onGuardar({
        modo,
        nombre,
        porcentaje: usarDefault || porcentajeActual === null || porcentajeActual === undefined ? null : porcentajeActual,
      })
      if (problema) {
        setError(problema)
        setGuardando(false)
      }
    } catch (err) {
      setError(err.message || 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  const hayPorcentajePropio = porcentajeActual !== null && porcentajeActual !== undefined

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-cafe-900/40 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <form onSubmit={enviar} className="w-full rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl md:max-w-md md:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Guardar como plantilla</h2>
          <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-cafe-500 hover:bg-crema-200" aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>

        {plantillaOrigen && (
          <fieldset className="mb-4 space-y-2">
            <legend className="sr-only">Qué hacer</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="modo" className="accent-terracota-500" checked={modo === 'actualizar'} onChange={() => cambiarModo('actualizar')} />
              Actualizar "{plantillaOrigen.nombre}"
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="modo" className="accent-terracota-500" checked={modo === 'nueva'} onChange={() => cambiarModo('nueva')} />
              Crear una nueva
            </label>
          </fieldset>
        )}

        <label htmlFor="pl-nombre" className="etiqueta">Nombre</label>
        <input id="pl-nombre" className="campo" autoFocus placeholder="Ej. Vela frasco 200 g" value={nombre} onChange={(e) => { setNombre(e.target.value); setError('') }} />

        <label className="mt-4 flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 accent-terracota-500" checked={usarDefault || !hayPorcentajePropio} disabled={!hayPorcentajePropio} onChange={(e) => setUsarDefault(e.target.checked)} />
          <span>
            Usar el % por defecto de Ajustes ({formatearDecimal(porcentajeDefault)} %)
            {hayPorcentajePropio && !usarDefault && (
              <span className="block text-cafe-500">La plantilla va a usar siempre {formatearDecimal(porcentajeActual)} %.</span>
            )}
          </span>
        </label>

        <p className="mt-3 text-xs text-cafe-500">Se guardan los insumos y cantidades, sin precios: la plantilla siempre usa los precios de hoy.</p>

        {error && <p className="error-campo" role="alert">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar plantilla'}</button>
        </div>
      </form>
    </div>
  )
}
