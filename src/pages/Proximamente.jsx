export default function Proximamente({ titulo, fase }) {
  return (
    <section>
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-crema-300 bg-crema-50 p-8 text-center text-cafe-500">
        <p className="font-medium text-cafe-700">Próximamente</p>
        <p className="mt-1 text-sm">Esta sección llega en {fase}.</p>
      </div>
    </section>
  )
}
