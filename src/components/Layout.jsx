import { NavLink, Outlet } from 'react-router-dom'
import { IconoAjustes, IconoCalcular, IconoHistorial, IconoInsumos, IconoPlantillas } from './Iconos.jsx'

const SECCIONES = [
  { a: '/calcular', nombre: 'Calcular', Icono: IconoCalcular },
  { a: '/plantillas', nombre: 'Plantillas', Icono: IconoPlantillas },
  { a: '/historial', nombre: 'Historial', Icono: IconoHistorial },
  { a: '/insumos', nombre: 'Insumos', Icono: IconoInsumos },
  { a: '/ajustes', nombre: 'Ajustes', Icono: IconoAjustes },
]

export default function Layout() {
  return (
    <div className="min-h-screen md:flex">
      {/* Lateral en PC */}
      <aside className="hidden w-56 shrink-0 border-r border-crema-200 bg-crema-50 md:block">
        <div className="sticky top-0 p-4">
          <div className="mb-6 px-2">
            <p className="text-lg font-semibold text-terracota-600">Encantos</p>
            <p className="text-sm text-cafe-500">Calculadora</p>
          </div>
          <nav className="flex flex-col gap-1">
            {SECCIONES.map(({ a, nombre, Icono }) => (
              <NavLink
                key={a}
                to={a}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 ${
                    isActive ? 'bg-terracota-500 text-white' : 'text-cafe-700 hover:bg-crema-200'
                  }`
                }
              >
                <Icono className="h-5 w-5" />
                {nombre}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 md:pb-8">
        <div className="mx-auto max-w-4xl px-4 pt-4 md:px-8 md:pt-8">
          <Outlet />
        </div>
      </main>

      {/* Barra inferior en celular */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-crema-200 bg-crema-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="grid grid-cols-5">
          {SECCIONES.map(({ a, nombre, Icono }) => (
            <li key={a}>
              <NavLink
                to={a}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2 text-[11px] ${
                    isActive ? 'text-terracota-600' : 'text-cafe-500'
                  }`
                }
              >
                <Icono className="h-6 w-6" />
                {nombre}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
