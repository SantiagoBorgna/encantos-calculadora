// Diálogo de confirmación simple (evita window.confirm, que se ve mal en celular).
export default function Confirmar({ titulo, mensaje, textoConfirmar = 'Confirmar', peligro = false, soloAceptar = false, onConfirmar, onCancelar }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-cafe-900/40 px-4" onMouseDown={(e) => e.target === e.currentTarget && onCancelar()}>
      <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <p className="mt-2 text-cafe-700">{mensaje}</p>
        <div className="mt-5 flex justify-end gap-2">
          {soloAceptar ? (
            <button type="button" className="btn-primario" onClick={onCancelar}>Entendido</button>
          ) : (
            <>
              <button type="button" className="btn-secundario" onClick={onCancelar}>Cancelar</button>
              <button type="button" className={peligro ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-primario'} onClick={onConfirmar}>
                {textoConfirmar}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
