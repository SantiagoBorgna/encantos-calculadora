import { useEffect, useState } from 'react'
import { IconoCerrar } from './Iconos.jsx'

// Diálogo para guardar en el historial, registrar/convertir en venta o editar un registro.
// campos: lista de 'nombre' | 'cantidad' | 'cliente' | 'fecha' | 'notas'.
export default function DialogoRegistro({ titulo, campos, inicial, textoBoton = 'Guardar', resumen, onGuardar, onCerrar }) {
  const [valores, setValores] = useState({ nombre: '', cantidad: '1', cliente: '', fecha: '', notas: '', ...inicial })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const tiene = (c) => campos.includes(c)

  useEffect(() => {
    const alEscape = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alEscape)
    return () => window.removeEventListener('keydown', alEscape)
  }, [onCerrar])

  const cambiar = (campo) => (e) => {
    setValores((v) => ({ ...v, [campo]: e.target.value }))
    setError('')
  }

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const problema = await onGuardar(valores)
      if (problema) {
        setError(problema)
        setGuardando(false)
      }
    } catch (err) {
      setError(err.message || 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-cafe-900/40 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <form onSubmit={enviar} className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl md:max-w-md md:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-cafe-500 hover:bg-beige-200" aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>

        {tiene('nombre') && (
          <>
            <label htmlFor="reg-nombre" className="etiqueta">Nombre</label>
            <input id="reg-nombre" className="campo mb-4" autoFocus placeholder="Ej. Vela frasco 200 g vainilla" value={valores.nombre} onChange={cambiar('nombre')} />
          </>
        )}

        {tiene('cliente') && (
          <>
            <label htmlFor="reg-cliente" className="etiqueta">Cliente <span className="font-normal text-cafe-500">(opcional)</span></label>
            <input id="reg-cliente" className="campo mb-4" autoFocus={!tiene('nombre')} value={valores.cliente} onChange={cambiar('cliente')} />
          </>
        )}

        {(tiene('cantidad') || tiene('fecha')) && (
          <div className="mb-4 grid grid-cols-2 gap-3">
            {tiene('cantidad') && (
              <div>
                <label htmlFor="reg-cantidad" className="etiqueta">Cantidad de velas</label>
                <input id="reg-cantidad" inputMode="numeric" className="campo text-right" value={valores.cantidad} onChange={cambiar('cantidad')} />
              </div>
            )}
            {tiene('fecha') && (
              <div>
                <label htmlFor="reg-fecha" className="etiqueta">Fecha de venta</label>
                <input id="reg-fecha" type="date" className="campo" value={valores.fecha} onChange={cambiar('fecha')} />
              </div>
            )}
          </div>
        )}

        {tiene('notas') && (
          <>
            <label htmlFor="reg-notas" className="etiqueta">Notas <span className="font-normal text-cafe-500">(opcional)</span></label>
            <textarea id="reg-notas" rows={2} className="campo" value={valores.notas} onChange={cambiar('notas')} />
          </>
        )}

        {resumen && <div className="mt-4 rounded-lg bg-beige-100 px-3 py-2 text-sm">{resumen(valores)}</div>}

        {error && <p className="error-campo" role="alert">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : textoBoton}</button>
        </div>
      </form>
    </div>
  )
}
