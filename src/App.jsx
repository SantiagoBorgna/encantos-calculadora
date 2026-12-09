import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth.jsx'
import { configuracionFaltante } from './lib/supabase.js'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Insumos from './pages/Insumos.jsx'
import Ajustes from './pages/Ajustes.jsx'
import Calcular from './pages/Calcular.jsx'
import Plantillas from './pages/Plantillas.jsx'
import EditorPlantilla from './pages/EditorPlantilla.jsx'
import Historial from './pages/Historial.jsx'
import DetalleHistorial from './pages/DetalleHistorial.jsx'

export default function App() {
  const { session, cargando } = useAuth()

  if (configuracionFaltante) {
    return (
      <div className="mx-auto max-w-md p-6">
        <h1 className="text-xl font-semibold">Falta configurar Supabase</h1>
        <p className="mt-2 text-cafe-700">
          Definí <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> (ver{' '}
          <code>.env.example</code>).
        </p>
      </div>
    )
  }

  if (cargando) {
    return <div className="grid min-h-screen place-items-center text-cafe-500">Cargando…</div>
  }

  if (!session) return <Login />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/calcular" replace />} />
        <Route path="calcular" element={<Calcular />} />
        <Route path="plantillas" element={<Plantillas />} />
        <Route path="plantillas/:id" element={<EditorPlantilla />} />
        <Route path="historial" element={<Historial />} />
        <Route path="historial/:id" element={<DetalleHistorial />} />
        <Route path="insumos" element={<Insumos />} />
        <Route path="ajustes" element={<Ajustes />} />
        <Route path="*" element={<Navigate to="/calcular" replace />} />
      </Route>
    </Routes>
  )
}
