import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function ingresar(e) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setEnviando(false)
    if (error) {
      setError(
        error.message === 'Invalid login credentials'
          ? 'Email o contraseña incorrectos.'
          : 'No se pudo ingresar. Revisá la conexión e intentá de nuevo.',
      )
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={ingresar} className="w-full max-w-sm rounded-2xl border border-crema-200 bg-white p-6 shadow-sm">
        <div className="mb-6 text-center">
          <p className="text-2xl font-semibold text-terracota-600">Encantos</p>
          <p className="text-cafe-500">Calculadora de costos</p>
        </div>

        <label className="etiqueta" htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" required className="campo" value={email} onChange={(e) => setEmail(e.target.value)} />

        <label className="etiqueta mt-4" htmlFor="password">Contraseña</label>
        <input id="password" type="password" autoComplete="current-password" required className="campo" value={password} onChange={(e) => setPassword(e.target.value)} />

        {error && <p className="error-campo" role="alert">{error}</p>}

        <button type="submit" className="btn-primario mt-6 w-full" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}
