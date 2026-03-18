import { useState, useEffect } from 'react'
import { ArrowLeft, Users, User } from 'lucide-react'
import axios from 'axios'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

function Estadisticas() {
  const [vistaActual, setVistaActual] = useState('grupal') // 'grupal' o 'personal'
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState('total') // 'total' o 'mes'
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null)
  const [monedaSeleccionada, setMonedaSeleccionada] = useState('EUR')
  const [monedasDisponibles, setMonedasDisponibles] = useState(['EUR'])
  const [usuarios, setUsuarios] = useState([])
  const [estadisticas, setEstadisticas] = useState(null)
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null)
  const [detalleCategoria, setDetalleCategoria] = useState(null)
  const [loading, setLoading] = useState(true)
  const [totalCentro, setTotalCentro] = useState(null)

  useEffect(() => {
    cargarUsuarios()
    cargarMonedasDisponibles()
  }, [])

  useEffect(() => {
    if (vistaActual === 'grupal') {
      cargarEstadisticas()
    } else if (vistaActual === 'personal' && usuarioSeleccionado) {
      cargarEstadisticasPersonales(usuarioSeleccionado)
    }
  }, [vistaActual, usuarioSeleccionado, monedaSeleccionada, periodoSeleccionado])

  const cargarUsuarios = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/usuarios')
      setUsuarios(response.data)
      // Seleccionar el primer usuario por defecto
      if (response.data.length > 0) {
        setUsuarioSeleccionado(response.data[0].id)
      }
    } catch (error) {
      console.error('Error cargando usuarios:', error)
    }
  }

  const cargarMonedasDisponibles = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/balances')
      const monedas = Object.keys(response.data)
      setMonedasDisponibles(monedas.length > 0 ? monedas : ['EUR'])
    } catch (error) {
      console.error('Error cargando monedas:', error)
    }
  }

  const cargarEstadisticas = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`http://localhost:5001/api/estadisticas?moneda=${monedaSeleccionada}&periodo=${periodoSeleccionado}`)
      setEstadisticas(response.data)
      setTotalCentro(response.data.total.total)
      setCategoriaSeleccionada(null)
      setDetalleCategoria(null)
    } catch (error) {
      console.error('Error cargando estadísticas:', error)
    } finally {
      setLoading(false)
    }
  }

  const cargarEstadisticasPersonales = async (usuarioId) => {
    try {
      setLoading(true)
      const response = await axios.get(`http://localhost:5001/api/estadisticas/personal/${usuarioId}?moneda=${monedaSeleccionada}&periodo=${periodoSeleccionado}`)
      setEstadisticas(response.data)
      setTotalCentro(response.data.total.total)
      setCategoriaSeleccionada(null)
      setDetalleCategoria(null)
    } catch (error) {
      console.error('Error cargando estadísticas personales:', error)
    } finally {
      setLoading(false)
    }
  }

  const cargarDetalleCategoria = async (categoriaId) => {
    try {
      setLoading(true)
      const url = vistaActual === 'grupal'
        ? `http://localhost:5001/api/estadisticas/categoria/${categoriaId}?moneda=${monedaSeleccionada}&periodo=${periodoSeleccionado}`
        : `http://localhost:5001/api/estadisticas/personal/${usuarioSeleccionado}/categoria/${categoriaId}?moneda=${monedaSeleccionada}&periodo=${periodoSeleccionado}`
      const response = await axios.get(url)
      setDetalleCategoria(response.data)
      setTotalCentro(response.data.total)
    } catch (error) {
      console.error('Error cargando detalle de categoría:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClickCategoria = async (categoria) => {
    // Buscar el ID de la categoría en los datos originales
    const catData = estadisticas.porCategoria.find(c => c.nombre === categoria.nombre)
    if (catData && catData.id) {
      setCategoriaSeleccionada(catData)
      await cargarDetalleCategoria(catData.id)
    }
  }

  const handleVolver = () => {
    setCategoriaSeleccionada(null)
    setDetalleCategoria(null)
    setTotalCentro(estadisticas?.total.total)
  }

  const getCurrencySymbol = (moneda) => {
    return moneda === 'EUR' ? '€' : '$'
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border">
          <p className="font-semibold">{payload[0].payload.icono} {payload[0].name}</p>
          <p className="text-primary-600 font-bold">
            {getCurrencySymbol(monedaSeleccionada)}{payload[0].value.toFixed(2)}
          </p>
          <p className="text-sm text-gray-600">
            {((payload[0].value / (totalCentro || 1)) * 100).toFixed(1)}%
          </p>
        </div>
      )
    }
    return null
  }

  const CustomLabel = ({ cx, cy }) => {
    return (
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
        <tspan x={cx} dy="-0.5em" className="text-2xl font-bold fill-gray-800">
          {getCurrencySymbol(monedaSeleccionada)}{(totalCentro || 0).toFixed(2)}
        </tspan>
        <tspan x={cx} dy="1.5em" className="text-sm fill-gray-500">
          Total
        </tspan>
      </text>
    )
  }

  if (loading && !estadisticas) {
    return <div className="text-center py-8">Cargando estadísticas...</div>
  }

  // Vista de detalle de subcategorías
  if (categoriaSeleccionada && detalleCategoria) {
    const datos = detalleCategoria.subcategorias.map(sub => ({
      name: sub.nombre,
      value: sub.total || 0,
      color: sub.color,
      icono: sub.icono
    }))

    return (
      <div className="space-y-6">
        {/* Header con botón volver */}
        <div className="flex items-center gap-4">
          <button
            onClick={handleVolver}
            className="btn-secondary flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </button>
          <h2 className="text-2xl font-bold">
            {categoriaSeleccionada.icono} {categoriaSeleccionada.nombre}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gráfica de dona para subcategorías */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Distribución por Subcategorías</h3>
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  data={datos}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={CustomLabel}
                  outerRadius={120}
                  innerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  onMouseEnter={(data) => setTotalCentro(data.value)}
                  onMouseLeave={() => setTotalCentro(detalleCategoria.total)}
                >
                  {datos.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Lista de subcategorías */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Detalle de Gastos</h3>
            <div className="space-y-3">
              {detalleCategoria.subcategorias.map((sub) => (
                <div key={sub.id}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="flex items-center gap-2">
                      {sub.icono} {sub.nombre}
                    </span>
                    <span className="font-medium">{getCurrencySymbol(monedaSeleccionada)}{(sub.total || 0).toFixed(2)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{
                        width: `${((sub.total || 0) / (detalleCategoria.total || 1)) * 100}%`,
                        backgroundColor: sub.color
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {((sub.total || 0) / (detalleCategoria.total || 1) * 100).toFixed(1)}% del total
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Vista principal de categorías
  const datosCategoria = estadisticas?.porCategoria?.map(cat => ({
    name: cat.nombre,
    value: cat.total || 0,
    color: cat.color,
    icono: cat.icono
  })) || []

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Estadísticas</h2>
      </div>

      {/* Toggle entre Grupales y Personales */}
      <div className="card">
        <div className="flex gap-3 mb-4">
          <button
            onClick={() => setVistaActual('grupal')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
              vistaActual === 'grupal'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Users className="w-5 h-5" />
            Grupales
          </button>
          <button
            onClick={() => setVistaActual('personal')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
              vistaActual === 'personal'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <User className="w-5 h-5" />
            Personales
          </button>
        </div>

        {/* Toggle entre Total y Este Mes */}
        <div className="flex gap-3 mb-4">
          <button
            onClick={() => setPeriodoSeleccionado('total')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
              periodoSeleccionado === 'total'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Total
          </button>
          <button
            onClick={() => setPeriodoSeleccionado('mes')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
              periodoSeleccionado === 'mes'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Este Mes
          </button>
        </div>

        {/* Selector de moneda */}
        <div>
          <label className="label">Moneda</label>
          <select
            className="input"
            value={monedaSeleccionada}
            onChange={(e) => setMonedaSeleccionada(e.target.value)}
          >
            {monedasDisponibles.map(moneda => (
              <option key={moneda} value={moneda}>
                {moneda === 'EUR' ? '🇪🇺 Euros (EUR)' : moneda === 'USD' ? '🇺🇸 Dólares (USD)' : '🇺🇾 Pesos Uruguayos (UYU)'}
              </option>
            ))}
          </select>
        </div>

        {/* Selector de usuario (solo visible en vista personal) */}
        {vistaActual === 'personal' && (
          <div>
            <label className="label">Selecciona un usuario</label>
            <select
              className="input"
              value={usuarioSeleccionado || ''}
              onChange={(e) => setUsuarioSeleccionado(parseInt(e.target.value))}
            >
              {usuarios.map(u => (
                <option key={u.id} value={u.id}>{u.nombre}</option>
              ))}
            </select>
          </div>
        )}

        {/* Descripción */}
        <p className="text-sm text-gray-600">
          {vistaActual === 'grupal'
            ? `Mostrando ${periodoSeleccionado === 'mes' ? 'los gastos de este mes' : 'el total de gastos'} pagados por el grupo en ${monedaSeleccionada}`
            : `Mostrando ${periodoSeleccionado === 'mes' ? 'los gastos de este mes' : 'el total'} de lo que ${usuarios.find(u => u.id === usuarioSeleccionado)?.nombre} consumió (su parte proporcional) en ${monedaSeleccionada}`
          }
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfica de dona principal */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Gastos por Categoría</h3>
          <p className="text-sm text-gray-600 mb-4">Haz clic en una categoría para ver el detalle</p>
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={datosCategoria}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={CustomLabel}
                outerRadius={120}
                innerRadius={80}
                fill="#8884d8"
                dataKey="value"
                onMouseEnter={(data) => setTotalCentro(data.value)}
                onMouseLeave={() => setTotalCentro(estadisticas?.total.total)}
                onClick={(data) => handleClickCategoria(data)}
                style={{ cursor: 'pointer' }}
              >
                {datosCategoria.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Lista de categorías */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Detalle de Categorías</h3>
          <div className="space-y-3">
            {estadisticas?.porCategoria?.map((cat) => (
              <div
                key={cat.nombre}
                className="cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors"
                onClick={() => handleClickCategoria(cat)}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="flex items-center gap-2">
                    {cat.icono} {cat.nombre}
                  </span>
                  <span className="font-medium">{getCurrencySymbol(monedaSeleccionada)}{cat.total?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: `${(cat.total / estadisticas.total.total) * 100}%`,
                      backgroundColor: cat.color
                    }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {((cat.total / estadisticas.total.total) * 100).toFixed(1)}% del total
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Por usuario */}
        <div className="card lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Gastos por Usuario</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {estadisticas?.porUsuario?.map((user) => (
              <div key={user.nombre} className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: user.color }}
                >
                  {user.nombre[0]}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{user.nombre}</p>
                  <p className="text-sm text-gray-600">{user.cantidad_pagos} pagos</p>
                  <p className="font-semibold text-primary-600">{getCurrencySymbol(monedaSeleccionada)}{user.total_pagado?.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Estadisticas
