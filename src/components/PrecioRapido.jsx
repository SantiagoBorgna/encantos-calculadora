import { useState } from 'react'
import { parsearNumero } from '../lib/insumos.js'
import { formatearPesos } from '../lib/formato.js'
import { IconoCerrar, IconoCheck, IconoLapiz } from './Iconos.jsx'

// Precio de la presentación editable en el lugar (lo que más se va a usar).
export default function PrecioRapido({ precio, onGuardar }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(false)

  function abrir() {
    setValor(String(precio).replace('.', ','))
    setError(false)
    setEditando(true)
  }

  async function guardar() {
    const n = parsearNumero(valor)
    if (n === null || n < 0) {
      setError(true)
      return
    }
    if (n === Number(precio)) {
      setEditando(false)
      return
    }
    setGuardando(true)
    try {
      await onGuardar(n)
      setEditando(false)
    } catch {
      setError(true)
    } finally {
      setGuardando(false)
    }
  }

  if (!editando) {
    return (
      <button
        type="button"
        onClick={abrir}
        className="group inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-semibold text-cafe-900 hover:bg-crema-200"
        title="Cambiar precio"
      >
        {formatearPesos(precio)}
        <IconoLapiz className="h-4 w-4 text-cafe-500 group-hover:text-terracota-500" />
      </button>
    )
  }

  return (
    <span className="inline-flex items-center gap-1">
      <span className="relative">
        <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-sm text-cafe-500">$</span>
        <input
          autoFocus
          inputMode="decimal"
          aria-label="Nuevo precio"
          className={`campo w-32 py-1 pl-5 ${error ? 'border-red-400' : ''}`}
          value={valor}
          onChange={(e) => {
            setValor(e.target.value)
            setError(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') guardar()
            if (e.key === 'Escape') setEditando(false)
          }}
          disabled={guardando}
        />
      </span>
      <button type="button" onClick={guardar} disabled={guardando} className="rounded-md p-1.5 text-white bg-terracota-500 hover:bg-terracota-600" aria-label="Guardar precio">
        <IconoCheck className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => setEditando(false)} disabled={guardando} className="rounded-md p-1.5 text-cafe-500 hover:bg-crema-200" aria-label="Cancelar">
        <IconoCerrar className="h-4 w-4" />
      </button>
    </span>
  )
}
