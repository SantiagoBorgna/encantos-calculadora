import { useEffect, useMemo, useRef, useState } from 'react'
import { armarPresupuesto, mensajePresupuesto, VALIDEZ_DEFAULT } from '../lib/presupuesto.js'
import { formatearFecha, formatearNumero, formatearPesos, hoyLocal } from '../lib/formato.js'
import { parsearCantidad } from '../lib/calculos.js'
import { IconoCerrar } from './Iconos.jsx'

// Presupuesto para el cliente: imagen (canvas) para descargar y mensaje para copiar.
export default function DialogoPresupuesto({ inicial, precioUnitario, onCerrar }) {
  const [valores, setValores] = useState({
    cliente: inicial.cliente ?? '',
    producto: inicial.producto ?? '',
    cantidad: String(inicial.cantidad ?? 1),
    validez: String(VALIDEZ_DEFAULT),
  })
  const [copiado, setCopiado] = useState(false)
  const canvasRef = useRef(null)

  useEffect(() => {
    const alEscape = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alEscape)
    return () => window.removeEventListener('keydown', alEscape)
  }, [onCerrar])

  const { presupuesto, error } = useMemo(
    () =>
      armarPresupuesto({
        cliente: valores.cliente,
        producto: valores.producto,
        cantidad: parsearCantidad(valores.cantidad),
        precioUnitario,
        fecha: hoyLocal(),
        validezDias: parsearCantidad(valores.validez) ?? (valores.validez.trim() === '0' ? 0 : NaN),
      }),
    [valores, precioUnitario],
  )
  const mensaje = presupuesto ? mensajePresupuesto(presupuesto) : ''

  useEffect(() => {
    if (presupuesto && canvasRef.current) dibujarPresupuesto(canvasRef.current, presupuesto)
  }, [presupuesto])

  const cambiar = (campo) => (e) => {
    setValores((v) => ({ ...v, [campo]: e.target.value }))
    setCopiado(false)
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje)
    } catch {
      // Navegadores sin permiso de portapapeles: se copia con un textarea temporal.
      const t = document.createElement('textarea')
      t.value = mensaje
      document.body.appendChild(t)
      t.select()
      document.execCommand('copy')
      t.remove()
    }
    setCopiado(true)
  }

  function descargar() {
    canvasRef.current.toBlob((blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `presupuesto-${nombreArchivo(presupuesto.cliente || presupuesto.producto)}-${presupuesto.fecha}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-cafe-900/40 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl md:max-w-3xl md:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Generar presupuesto</h2>
          <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-cafe-500 hover:bg-beige-200" aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="pr-cliente" className="etiqueta">Cliente <span className="font-normal text-cafe-500">(opcional)</span></label>
            <input id="pr-cliente" className="campo mb-4" value={valores.cliente} onChange={cambiar('cliente')} />

            <label htmlFor="pr-producto" className="etiqueta">Producto</label>
            <input id="pr-producto" className="campo mb-4" placeholder="Ej. Vela frasco 200 g vainilla" value={valores.producto} onChange={cambiar('producto')} />

            <div className="mb-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pr-cantidad" className="etiqueta">Cantidad</label>
                <input id="pr-cantidad" inputMode="numeric" className="campo text-right" value={valores.cantidad} onChange={cambiar('cantidad')} />
              </div>
              <div>
                <label htmlFor="pr-validez" className="etiqueta">Válido por (días)</label>
                <input id="pr-validez" inputMode="numeric" className="campo text-right" value={valores.validez} onChange={cambiar('validez')} />
              </div>
            </div>

            {error ? (
              <p className="error-campo" role="alert">{error}</p>
            ) : (
              <>
                <span className="etiqueta">Mensaje</span>
                <pre className="rounded-lg bg-beige-100 p-3 font-sans text-sm whitespace-pre-wrap text-cafe-900">{mensaje}</pre>
              </>
            )}
          </div>

          <div>
            <span className="etiqueta">Imagen</span>
            <canvas
              ref={canvasRef}
              width={1080}
              height={1350}
              aria-label="Vista previa del presupuesto"
              className={`w-full rounded-lg border border-beige-200 ${error ? 'opacity-30' : ''}`}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secundario" onClick={copiar} disabled={!presupuesto}>
            {copiado ? '¡Mensaje copiado!' : 'Copiar mensaje'}
          </button>
          <button type="button" className="btn-primario" onClick={descargar} disabled={!presupuesto}>
            Descargar imagen
          </button>
        </div>
      </div>
    </div>
  )
}

function nombreArchivo(texto) {
  return (
    texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'cliente'
  )
}

// ---------------------------------------------------------------------------
// Dibujo de la imagen (1080 × 1350, vertical para WhatsApp/Instagram)
// ---------------------------------------------------------------------------
const C = {
  fondo: '#f7f0e6',
  tarjeta: '#fffdfa',
  linea: '#efe4d4',
  rosa: '#f3cbd5',
  rosaFuerte: '#9b4d63',
  texto: '#3d2d23',
  suave: '#7d6656',
}
const FUENTE = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

function rectRedondeado(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Corta el texto en renglones que entren en el ancho; como máximo `max` renglones.
function renglones(ctx, texto, ancho, max = 3) {
  const palabras = texto.split(/\s+/)
  const salida = []
  let actual = ''
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p
    if (ctx.measureText(prueba).width <= ancho || !actual) actual = prueba
    else {
      salida.push(actual)
      actual = p
    }
  }
  if (actual) salida.push(actual)
  if (salida.length > max) {
    const cortadas = salida.slice(0, max)
    cortadas[max - 1] = cortadas[max - 1].replace(/\s*\S*$/, '') + '…'
    return cortadas
  }
  return salida
}

function vela(ctx, cx, y) {
  ctx.fillStyle = '#d98fa2'
  rectRedondeado(ctx, cx - 26, y + 34, 52, 62, 10)
  ctx.fill()
  ctx.fillStyle = C.texto
  ctx.fillRect(cx - 2, y + 22, 4, 14)
  ctx.fillStyle = '#e8a33d'
  ctx.beginPath()
  ctx.moveTo(cx, y)
  ctx.bezierCurveTo(cx + 14, y + 12, cx + 10, y + 22, cx, y + 26)
  ctx.bezierCurveTo(cx - 10, y + 22, cx - 14, y + 12, cx, y)
  ctx.fill()
}

export function dibujarPresupuesto(canvas, p) {
  const ctx = canvas.getContext('2d')
  const W = canvas.width
  const H = canvas.height
  const M = 90 // margen interno de la tarjeta

  ctx.fillStyle = C.fondo
  ctx.fillRect(0, 0, W, H)

  // Tarjeta
  ctx.fillStyle = C.tarjeta
  rectRedondeado(ctx, 60, 60, W - 120, H - 120, 40)
  ctx.fill()

  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'center'

  // Encabezado
  vela(ctx, W / 2, 130)
  ctx.fillStyle = C.rosaFuerte
  ctx.font = `600 64px ${FUENTE}`
  ctx.fillText('Encantos', W / 2, 310)
  ctx.fillStyle = C.suave
  ctx.font = `400 32px ${FUENTE}`
  ctx.fillText('Velas de soja', W / 2, 360)

  // Banda "Presupuesto"
  ctx.fillStyle = C.rosa
  rectRedondeado(ctx, W / 2 - 170, 405, 340, 64, 32)
  ctx.fill()
  ctx.fillStyle = C.texto
  ctx.font = `600 32px ${FUENTE}`
  ctx.fillText('PRESUPUESTO', W / 2, 449)

  // Fecha y cliente
  ctx.textAlign = 'left'
  let y = 560
  ctx.fillStyle = C.suave
  ctx.font = `400 30px ${FUENTE}`
  ctx.fillText(`Fecha: ${formatearFecha(p.fecha)}`, 60 + M, y)
  if (p.cliente) {
    y += 50
    ctx.fillText('Para: ', 60 + M, y)
    const ancho = ctx.measureText('Para: ').width
    ctx.fillStyle = C.texto
    ctx.font = `600 30px ${FUENTE}`
    ctx.fillText(renglones(ctx, p.cliente, W - 120 - 2 * M - ancho, 1)[0], 60 + M + ancho, y)
  }

  // Producto
  y += 90
  ctx.fillStyle = C.texto
  ctx.font = `600 44px ${FUENTE}`
  for (const r of renglones(ctx, p.producto, W - 120 - 2 * M, 2)) {
    ctx.fillText(r, 60 + M, y)
    y += 56
  }

  // Detalle
  y += 20
  const izq = 60 + M
  const der = W - 60 - M
  const fila = (etiqueta, valor) => {
    ctx.strokeStyle = C.linea
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(izq, y - 52)
    ctx.lineTo(der, y - 52)
    ctx.stroke()
    ctx.textAlign = 'left'
    ctx.fillStyle = C.suave
    ctx.font = `400 34px ${FUENTE}`
    ctx.fillText(etiqueta, izq, y)
    ctx.textAlign = 'right'
    ctx.fillStyle = C.texto
    ctx.font = `600 34px ${FUENTE}`
    ctx.fillText(valor, der, y)
    y += 84
  }
  y += 40
  fila('Cantidad', formatearNumero(p.cantidad))
  fila('Precio unitario', formatearPesos(p.precioUnitario))

  // Total
  ctx.fillStyle = C.rosa
  rectRedondeado(ctx, izq - 30, y - 40, der - izq + 60, 120, 24)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = C.texto
  ctx.font = `600 38px ${FUENTE}`
  ctx.fillText('Total', izq, y + 34)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.rosaFuerte
  ctx.font = `700 54px ${FUENTE}`
  ctx.fillText(formatearPesos(p.total), der, y + 40)

  // Pie
  ctx.textAlign = 'center'
  ctx.fillStyle = C.suave
  ctx.font = `400 30px ${FUENTE}`
  ctx.fillText(`Válido hasta el ${formatearFecha(p.validoHasta)}`, W / 2, H - 120)
}
