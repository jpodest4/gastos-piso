import { useState, useEffect } from 'react'
import axios from 'axios'
import { ArrowRight, Plus, Edit2, Trash2, Eye, FileText, CheckCircle } from 'lucide-react'
import ModalLiquidacion from '../components/ModalLiquidacion'
import ModalLiquidarGastoItem from '../components/ModalLiquidarGastoItem'

function Balances() {
  const [balancesPorMoneda, setBalancesPorMoneda] = useState({})
  const [liquidacionesPorMoneda, setLiquidacionesPorMoneda] = useState({})
  const [historialLiquidaciones, setHistorialLiquidaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [monedasDisponibles, setMonedasDisponibles] = useState([])

  // Modales
  const [modalLiquidacionRapida, setModalLiquidacionRapida] = useState(false)
  const [modalLiquidacionGastoItem, setModalLiquidacionGastoItem] = useState(false)
  const [deudaSeleccionada, setDeudaSeleccionada] = useState(null)
  const [liquidacionEditar, setLiquidacionEditar] = useState(null)

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    try {
      const [balancesRes, liquidacionesRes, historialRes] = await Promise.all([
        axios.get('http://localhost:5001/api/balances'),
        axios.get('http://localhost:5001/api/liquidaciones/sugeridas'),
        axios.get('http://localhost:5001/api/liquidaciones')
      ])

      // balancesRes.data y liquidacionesRes.data ahora son objetos con claves por moneda
      setBalancesPorMoneda(balancesRes.data)
      setLiquidacionesPorMoneda(liquidacionesRes.data)
      setHistorialLiquidaciones(historialRes.data)

      // Obtener lista de monedas disponibles
      setMonedasDisponibles(Object.keys(balancesRes.data))
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLiquidarRapido = (deuda) => {
    setDeudaSeleccionada(deuda)
    setModalLiquidacionRapida(true)
  }

  const handleEditarLiquidacion = (liquidacion) => {
    setLiquidacionEditar(liquidacion)
    setModalLiquidacionRapida(true)
  }

  const handleEliminarLiquidacion = async (liquidacionId) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta liquidación?')) {
      return
    }

    try {
      await axios.delete(`http://localhost:5001/api/liquidaciones/${liquidacionId}`)
      alert('Liquidación eliminada correctamente')
      cargarDatos()
    } catch (error) {
      console.error('Error eliminando liquidación:', error)
      alert('Error al eliminar la liquidación')
    }
  }

  const handleVerComprobante = (comprobante) => {
    window.open(`http://localhost:5001${comprobante}`, '_blank')
  }

  const cerrarModales = () => {
    setModalLiquidacionRapida(false)
    setModalLiquidacionGastoItem(false)
    setDeudaSeleccionada(null)
    setLiquidacionEditar(null)
  }

  if (loading) return <div className="text-center py-8">Cargando balances...</div>

  const getCurrencySymbol = (moneda) => {
    return moneda === 'EUR' ? '€' : '$'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Balances y Liquidaciones</h2>
        <div className="flex gap-3">
          <button
            onClick={() => setModalLiquidacionGastoItem(true)}
            className="btn-secondary flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Liquidar Gasto/Item
          </button>
          <button
            onClick={() => setModalLiquidacionRapida(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Nueva Liquidación
          </button>
        </div>
      </div>

      {/* Mostrar balances separados por moneda */}
      {monedasDisponibles.map((moneda) => {
        const balances = balancesPorMoneda[moneda] || []
        const liquidaciones = liquidacionesPorMoneda[moneda] || []

        return (
          <div key={moneda} className="space-y-6">
            <div className="bg-primary-50 border-l-4 border-primary-600 p-4">
              <h3 className="text-xl font-bold text-primary-800">
                {moneda === 'EUR' ? '🇪🇺 Euros (EUR)' : moneda === 'USD' ? '🇺🇸 Dólares (USD)' : '🇺🇾 Pesos Uruguayos (UYU)'}
              </h3>
            </div>

            {/* Balances detallados */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Estado de Cuentas</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {balances.map((balance) => (
                  <div key={balance.id} className="border rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                        style={{ backgroundColor: balance.color }}
                      >
                        {balance.nombre[0]}
                      </div>
                      <h4 className="font-semibold text-lg">{balance.nombre}</h4>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total pagado:</span>
                        <span className="font-medium">{getCurrencySymbol(moneda)}{balance.total_pagado?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Le corresponde:</span>
                        <span className="font-medium">{getCurrencySymbol(moneda)}{balance.total_debe?.toFixed(2)}</span>
                      </div>
                      <div className="border-t pt-2 flex justify-between">
                        <span className="font-medium">Balance:</span>
                        <span className={`font-bold text-lg ${
                          balance.balance > 0 ? 'text-green-600' :
                          balance.balance < 0 ? 'text-red-600' :
                          'text-gray-600'
                        }`}>
                          {balance.balance > 0 ? '+' : ''}{getCurrencySymbol(moneda)}{balance.balance?.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Liquidaciones sugeridas */}
            {liquidaciones.length > 0 && (
              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Liquidación Sugerida</h3>
                <div className="space-y-3">
                  {liquidaciones.map((liq, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-4 flex-1">
                        <span className="font-medium text-lg">{liq.de}</span>
                        <ArrowRight className="w-5 h-5 text-gray-400" />
                        <span className="font-medium text-lg">{liq.para}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-2xl font-bold text-primary-600">
                          {getCurrencySymbol(moneda)}{liq.cantidad.toFixed(2)}
                        </span>
                        <button
                          onClick={() => handleLiquidarRapido({...liq, moneda})}
                          className="btn-primary text-sm"
                        >
                          Liquidar
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-800">
                      💡 <strong>Consejo:</strong> Haz clic en "Liquidar" para registrar el pago una vez realizado.
                      Puedes adjuntar el comprobante de Bizum, transferencia, etc.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {liquidaciones.length === 0 && (
              <div className="card">
                <div className="text-center py-8">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-3" />
                  <p className="text-lg font-medium text-gray-800">¡Las cuentas están equilibradas en {moneda}!</p>
                  <p className="text-gray-600">No hay pagos pendientes.</p>
                </div>
              </div>
            )}
          </div>
        )
      })}

      {/* Historial de liquidaciones */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Historial de Liquidaciones</h3>

        {historialLiquidaciones.length === 0 ? (
          <p className="text-gray-600 text-center py-4">
            No hay liquidaciones registradas aún.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Fecha</th>
                  <th className="text-left py-2">Pagador</th>
                  <th className="text-left py-2">Receptor</th>
                  <th className="text-right py-2">Importe</th>
                  <th className="text-left py-2">Método</th>
                  <th className="text-left py-2">Concepto</th>
                  <th className="text-center py-2">Comprobante</th>
                  <th className="text-center py-2">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {historialLiquidaciones.map((liq) => (
                  <tr key={liq.id} className="border-b hover:bg-gray-50">
                    <td className="py-2">{new Date(liq.fecha).toLocaleDateString('es-ES')}</td>
                    <td className="py-2">
                      <span
                        className="inline-block w-3 h-3 rounded-full mr-2"
                        style={{ backgroundColor: liq.pagador_color }}
                      />
                      {liq.pagador_nombre}
                    </td>
                    <td className="py-2">
                      <span
                        className="inline-block w-3 h-3 rounded-full mr-2"
                        style={{ backgroundColor: liq.receptor_color }}
                      />
                      {liq.receptor_nombre}
                    </td>
                    <td className="py-2 text-right font-semibold text-green-600">
                      {liq.moneda === 'EUR' ? '€' : '$'}{liq.importe?.toFixed(2)} {liq.moneda || 'EUR'}
                    </td>
                    <td className="py-2 capitalize">{liq.metodo_pago}</td>
                    <td className="py-2">
                      <div>
                        {liq.concepto || '-'}
                        {liq.gasto_concepto && (
                          <p className="text-xs text-gray-500">Gasto: {liq.gasto_concepto}</p>
                        )}
                        {liq.item_concepto && (
                          <p className="text-xs text-gray-500">Item: {liq.item_concepto}</p>
                        )}
                      </div>
                    </td>
                    <td className="py-2 text-center">
                      {liq.comprobante ? (
                        <button
                          onClick={() => handleVerComprobante(liq.comprobante)}
                          className="text-primary-600 hover:text-primary-800"
                        >
                          <Eye className="w-4 h-4 inline" />
                        </button>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-2 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => handleEditarLiquidacion(liq)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEliminarLiquidacion(liq.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modales */}
      {modalLiquidacionRapida && (
        <ModalLiquidacion
          onClose={cerrarModales}
          onSuccess={cargarDatos}
          deudaSugerida={deudaSeleccionada}
          liquidacionInicial={liquidacionEditar}
        />
      )}

      {modalLiquidacionGastoItem && (
        <ModalLiquidarGastoItem
          onClose={cerrarModales}
          onSuccess={cargarDatos}
        />
      )}
    </div>
  )
}

export default Balances
