import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'

export default function Ajustes() {
  const { session } = useAuth()
  const [saliendo, setSaliendo] = useState(false)

  async function cerrarSesion() {
    setSaliendo(true)
    await supabase.auth.signOut()
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold">Ajustes</h1>

      <div className="mt-6 rounded-xl border border-dashed border-crema-300 bg-crema-50 p-4 text-sm text-cafe-500">
        El % de mano de obra por defecto y las cantidades rápidas del simulador se configuran acá a partir
        de la fase 3.
      </div>

      <div className="mt-6 rounded-xl border border-crema-200 bg-white p-4">
        <p className="text-sm text-cafe-500">Sesión iniciada como</p>
        <p className="font-medium break-all">{session?.user?.email}</p>
        <button type="button" className="btn-secundario mt-4" onClick={cerrarSesion} disabled={saliendo}>
          {saliendo ? 'Cerrando…' : 'Cerrar sesión'}
        </button>
      </div>
    </section>
  )
}
