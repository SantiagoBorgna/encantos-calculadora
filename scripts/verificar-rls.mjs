// Verifica que, SIN iniciar sesión, no se pueda leer ni escribir ningún dato.
// Uso: npm run verificar-rls   (lee VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY de .env.local)
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
)
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env.local')
  process.exit(1)
}

const tablas = ['insumos', 'configuracion', 'plantillas', 'plantilla_items', 'calculos', 'calculo_items']
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
let ok = true

for (const t of tablas) {
  const lectura = await fetch(`${url}/rest/v1/${t}?select=*&limit=1`, { headers })
  const datos = lectura.ok ? await lectura.json() : null
  const leeAlgo = Array.isArray(datos) && datos.length > 0
  const escritura = await fetch(`${url}/rest/v1/${t}`, { method: 'POST', headers, body: JSON.stringify({}) })
  const escribe = escritura.ok
  const bien = !leeAlgo && !escribe
  ok &&= bien
  console.log(`${bien ? 'OK   ' : 'FALLA'} ${t.padEnd(16)} lectura: ${lectura.status}${leeAlgo ? ' (¡devolvió datos!)' : ''} · escritura: ${escritura.status}`)
}

// El registro público tiene que estar deshabilitado.
const alta = await fetch(`${url}/auth/v1/signup`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ email: `prueba-${Date.now()}@example.com`, password: 'Prueba-123456' }),
})
const altaOk = !alta.ok
ok &&= altaOk
console.log(`${altaOk ? 'OK   ' : 'FALLA'} registro público  status: ${alta.status}${altaOk ? '' : ' (¡se pudo crear una cuenta! deshabilitá "Allow new users to sign up")'}`)

console.log(ok ? '\nTodo bien: sin sesión no se puede leer ni escribir nada.' : '\nHay problemas: revisá las líneas con FALLA.')
process.exit(ok ? 0 : 1)
