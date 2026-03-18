// Lista de gastos
import { useState, useEffect } from 'react'
import axios from 'axios'
import { Filter, X } from 'lucide-react'
import DetalleGasto from '../components/DetalleGasto'

function ListaGastos() {
  const [gastos, setGastos] = useState([])
  const [gastosFiltrados, setGastosFiltrados] = useState([])
  const [categorias, setCategorias] = useState([])
  const [loading, setLoading] = useState(true)
  const [gastoSeleccionado, setGastoSeleccionado] = useState(null)

  // Filtros
  const [filtroCategoria, setFiltroCategoria] = useState('')

  useEffect(() => {
    cargarDatos()
  }, [])

  useEffect(() => {
    aplicarFiltros()
  }, [gastos, filtroCategoria])

  const cargarDatos = async () => {
    try {
      const [gastosRes, categoriasRes] = await Promise.all([
        axios.get('http://localhost:5001/api/gastos'),
        axios.get('http://localhost:5001/api/categorias')
      ])
      setGastos(gastosRes.data)
      setCategorias(categoriasRes.data)
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const aplicarFiltros = () => {
    let resultado = [...gastos]

    // Filtrar por categoría
    if (filtroCategoria) {
      resultado = resultado.filter(g => g.categoria_id === parseInt(filtroCategoria))
    }

    setGastosFiltrados(resultado)
  }

  const limpiarFiltros = () => {
    setFiltroCategoria('')
  }

  const handleVerGasto = (gastoId) => {
    setGastoSeleccionado(gastoId)
  }

  const handleCerrarModal = () => {
    setGastoSeleccionado(null)
  }

  const handleActualizarGastos = () => {
    cargarDatos()
  }

  if (loading) return <div className="text-center py-8">Cargando gastos...</div>

  const hayFiltrosActivos = filtroCategoria !== ''

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Lista de Gastos</h2>

      {/* Filtros */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold">Filtros</h3>
          {hayFiltrosActivos && (
            <button
              onClick={limpiarFiltros}
              className="ml-auto text-sm text-red-600 hover:text-red-800 flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Categoría</label>
            <select
              className="input"
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {categorias.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.icono} {cat.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hayFiltrosActivos && (
          <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
            <span>Mostrando {gastosFiltrados.length} de {gastos.length} gastos</span>
          </div>
        )}
      </div>

      {/* Tabla de gastos */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Fecha</th>
                <th className="text-left py-2">Concepto</th>
                <th className="text-left py-2">Categoría</th>
                <th className="text-left py-2">Pagador</th>
                <th className="text-right py-2">Total</th>
                <th className="text-center py-2">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {gastosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    {hayFiltrosActivos ? 'No se encontraron gastos con los filtros aplicados' : 'No hay gastos registrados'}
                  </td>
                </tr>
              ) : (
                gastosFiltrados.map((gasto) => (
                  <tr key={gasto.id} className="border-b hover:bg-gray-50">
                    <td className="py-2">{new Date(gasto.fecha).toLocaleDateString('es-ES')}</td>
                    <td className="py-2">{gasto.concepto}</td>
                    <td className="py-2">
                      <span className="inline-flex items-center gap-1">
                        {gasto.categoria_icono} {gasto.categoria}
                      </span>
                    </td>
                    <td className="py-2">{gasto.pagador}</td>
                    <td className="py-2 text-right font-semibold">
                      {gasto.moneda === 'EUR' ? '€' : '$'}{gasto.total?.toFixed(2)} {gasto.moneda || 'EUR'}
                    </td>
                    <td className="py-2 text-center">
                      <button
                        className="text-primary-600 hover:text-primary-800 font-medium"
                        onClick={() => handleVerGasto(gasto.id)}
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de detalle/edición */}
      {gastoSeleccionado && (
        <DetalleGasto
          gastoId={gastoSeleccionado}
          onClose={handleCerrarModal}
          onUpdate={handleActualizarGastos}
        />
      )}
    </div>
  )
}

export default ListaGastos
