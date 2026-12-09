import { useEffect, useState } from 'react'

// El cálculo en curso se guarda en el navegador para no perderlo al cambiar de sección o recargar.
const CLAVE = 'encantos:calculo-en-curso:v1'

export function leerCalculoEnCurso() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE))
    if (datos && Array.isArray(datos.lineas)) return datos
  } catch {
    // dato corrupto: se descarta
  }
  return { lineas: [] }
}

export function useCalculoEnCurso() {
  const [calculo, setCalculo] = useState(leerCalculoEnCurso)

  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(calculo))
  }, [calculo])

  return [calculo, setCalculo]
}

// Para reemplazar el cálculo en curso desde otra pantalla (ej. "Duplicar" en el historial).
export function guardarCalculoEnCurso(calculo) {
  localStorage.setItem(CLAVE, JSON.stringify(calculo))
}

export function borrarCalculoEnCurso() {
  localStorage.removeItem(CLAVE)
}
