import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PlusCircle, TrendingUp, Users, DollarSign } from 'lucide-react'
import axios from 'axios'

function Dashboard() {
  const [balances, setBalances] = useState([])
  const [estadisticas, setEstadisticas] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    try {
      const [balancesRes, statsRes] = await Promise.all([
        axios.get('http://localhost:5001/api/balances'),
        axios.get('http://localhost:5001/api/estadisticas')
      ])

      // balancesRes.data ahora es un objeto con claves por moneda
      // Aplanamos todos los balances en un solo array para el dashboard
      const todosLosBalances = Object.values(balancesRes.data).flat()
      setBalances(todosLosBalances)
      setEstadisticas(statsRes.data)
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Cargando...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <Link to="/nuevo-gasto" className="btn-primary flex items-center gap-2">
          <PlusCircle className="w-5 h-5" />
          Nuevo Gasto
        </Link>
      </div>

      {/* Resumen rápido */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Gastos</p>
              <p className="text-2xl font-bold text-primary-600">
                €{estadisticas?.total?.total?.toFixed(2) || '0.00'}
              </p>
            </div>
            <DollarSign className="w-10 h-10 text-primary-200" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Gastos Este Mes</p>
              <p className="text-2xl font-bold text-green-600">
                €{estadisticas?.mesActual?.reduce((sum, d) => sum + d.total, 0).toFixed(2) || '0.00'}
              </p>
            </div>
            <TrendingUp className="w-10 h-10 text-green-200" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Participantes</p>
              <p className="text-2xl font-bold text-blue-600">
                {balances.length}
              </p>
            </div>
            <Users className="w-10 h-10 text-blue-200" />
          </div>
        </div>
      </div>

      {/* Balances actuales */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Balances Actuales</h3>
        <div className="space-y-3">
          {balances.map((balance) => (
            <div key={balance.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: balance.color }}
                >
                  {balance.nombre[0]}
                </div>
                <div>
                  <p className="font-medium">{balance.nombre}</p>
                  <p className="text-sm text-gray-600">
                    Pagado: €{balance.total_pagado?.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Balance</p>
                <p className={`text-lg font-bold ${
                  balance.balance > 0 ? 'text-green-600' : 
                  balance.balance < 0 ? 'text-red-600' : 
                  'text-gray-600'
                }`}>
                  {balance.balance > 0 ? '+' : ''}€{balance.balance?.toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top categorías */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Gastos por Categoría</h3>
        <div className="space-y-2">
          {estadisticas?.porCategoria?.slice(0, 5).map((cat) => (
            <div key={cat.nombre} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span>{cat.icono}</span>
                <span className="font-medium">{cat.nombre}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${(cat.total / estadisticas.total.total) * 100}%`,
                      backgroundColor: cat.color
                    }}
                  />
                </div>
                <span className="text-sm text-gray-600 w-20 text-right">
                  €{cat.total?.toFixed(2) || '0.00'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
