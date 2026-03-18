import { useState, useEffect } from 'react'
import { Plus, Trash2, Users, List, ShoppingCart, Upload } from 'lucide-react'
import axios from 'axios'

function NuevoGasto() {
  const [usuarios, setUsuarios] = useState([])
  const [categorias, setCategorias] = useState([])
  const [loading, setLoading] = useState(false)
  const [archivo, setArchivo] = useState(null)
  
  // Función helper para formatear fecha
  const formatDate = (date) => {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  
  const [gasto, setGasto] = useState({
    fecha: formatDate(new Date()),
    concepto: '',
    lugar: '',
    total: 0,
    categoria_id: '',
    pagador_id: '',
    metodo_pago: 'tarjeta',
    notas: '',
    moneda: 'EUR',
    items: []
  })

  const [nuevoItem, setNuevoItem] = useState({
    concepto: '',
    importe: '',
    categoria_id: '',
    participantes: [],
    notas: ''
  })

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    try {
      const [usuariosRes, categoriasRes] = await Promise.all([
        axios.get('/api/usuarios'),
        axios.get('/api/categorias')
      ])
      setUsuarios(usuariosRes.data)
      setCategorias(categoriasRes.data)
    } catch (error) {
      console.error('Error cargando datos:', error)
    }
  }

  const agregarItem = () => {
    if (!nuevoItem.concepto || !nuevoItem.importe || nuevoItem.participantes.length === 0) {
      alert('Por favor completa todos los campos del item')
      return
    }

    const itemConParticipantes = {
      ...nuevoItem,
      importe: parseFloat(nuevoItem.importe),
      id: Date.now(),
      participantes: nuevoItem.participantes.map(userId => ({
        usuario_id: userId,
        usuario_nombre: usuarios.find(u => u.id === userId)?.nombre
      }))
    }

    setGasto(prev => ({
      ...prev,
      items: [...prev.items, itemConParticipantes],
      total: prev.total + parseFloat(nuevoItem.importe)
    }))

    setNuevoItem({
      concepto: '',
      importe: '',
      categoria_id: '',
      participantes: [],
      notas: ''
    })
  }

  const eliminarItem = (itemId) => {
    setGasto(prev => {
      const item = prev.items.find(i => i.id === itemId)
      return {
        ...prev,
        items: prev.items.filter(i => i.id !== itemId),
        total: prev.total - (item?.importe || 0)
      }
    })
  }

  const toggleParticipante = (usuarioId) => {
    setNuevoItem(prev => ({
      ...prev,
      participantes: prev.participantes.includes(usuarioId)
        ? prev.participantes.filter(id => id !== usuarioId)
        : [...prev.participantes, usuarioId]
    }))
  }

  const guardarGasto = async () => {
    if (!gasto.concepto || !gasto.pagador_id || gasto.items.length === 0) {
      alert('Por favor completa todos los campos requeridos')
      return
    }

    setLoading(true)
    try {
      // Crear FormData para enviar archivo y datos
      const formData = new FormData()
      formData.append('fecha', gasto.fecha)
      formData.append('concepto', gasto.concepto)
      formData.append('lugar', gasto.lugar)
      formData.append('total', gasto.total)
      formData.append('categoria_id', gasto.categoria_id)
      formData.append('pagador_id', gasto.pagador_id)
      formData.append('metodo_pago', gasto.metodo_pago)
      formData.append('notas', gasto.notas)
      formData.append('items', JSON.stringify(gasto.items))

      // Agregar archivo si existe
      if (archivo) {
        formData.append('ticket', archivo)
      }

      const response = await axios.post('/api/gastos', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      alert('Gasto guardado correctamente')

      setGasto({
        fecha: formatDate(new Date()),
        concepto: '',
        lugar: '',
        total: 0,
        categoria_id: '',
        pagador_id: '',
        metodo_pago: 'tarjeta',
        notas: '',
        moneda: 'EUR',
        items: []
      })
      setArchivo(null)
    } catch (error) {
      console.error('Error guardando gasto:', error)
      alert('Error al guardar el gasto: ' + (error.response?.data?.error || error.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Nuevo Gasto</h2>

      <div className="space-y-6">
        {/* Información general del gasto */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary-600" />
            Información General
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Fecha</label>
              <input
                type="date"
                className="input"
                value={gasto.fecha}
                onChange={(e) => setGasto({...gasto, fecha: e.target.value})}
              />
            </div>
            
            <div>
              <label className="label">Concepto General</label>
              <input
                type="text"
                className="input"
                placeholder="Ej: Compra Carrefour"
                value={gasto.concepto}
                onChange={(e) => setGasto({...gasto, concepto: e.target.value})}
              />
            </div>
            
            <div>
              <label className="label">Lugar</label>
              <input
                type="text"
                className="input"
                placeholder="Ej: Carrefour Santiago"
                value={gasto.lugar}
                onChange={(e) => setGasto({...gasto, lugar: e.target.value})}
              />
            </div>

            <div>
              <label className="label">Pagado por</label>
              <select
                className="input"
                value={gasto.pagador_id}
                onChange={(e) => setGasto({...gasto, pagador_id: parseInt(e.target.value)})}
              >
                <option value="">Selecciona...</option>
                {usuarios.map(u => (
                  <option key={u.id} value={u.id}>{u.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Categoría General</label>
              <select
                className="input"
                value={gasto.categoria_id}
                onChange={(e) => {
                  const nuevaCategoria = parseInt(e.target.value)
                  // Si ya hay items agregados y cambia la categoría, avisar
                  if (gasto.items.length > 0 && gasto.categoria_id !== nuevaCategoria) {
                    if (confirm('Al cambiar la categoría general se borrarán los items agregados. ¿Continuar?')) {
                      setGasto({...gasto, categoria_id: nuevaCategoria, items: [], total: 0})
                    }
                  } else {
                    setGasto({...gasto, categoria_id: nuevaCategoria})
                  }
                }}
              >
                <option value="">Selecciona...</option>
                {categorias.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.icono} {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Método de Pago</label>
              <select
                className="input"
                value={gasto.metodo_pago}
                onChange={(e) => setGasto({...gasto, metodo_pago: e.target.value})}
              >
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
                <option value="bizum">Bizum</option>
              </select>
            </div>

            <div>
              <label className="label">Moneda</label>
              <select
                className="input"
                value={gasto.moneda}
                onChange={(e) => setGasto({...gasto, moneda: e.target.value})}
              >
                <option value="EUR">€ Euros (EUR)</option>
                <option value="USD">$ Dólares (USD)</option>
                <option value="UYU">$ Pesos Uruguayos (UYU)</option>
              </select>
            </div>
          </div>
          
          <div className="mt-4">
            <label className="label">Notas</label>
            <textarea
              className="input"
              rows="2"
              placeholder="Notas adicionales..."
              value={gasto.notas}
              onChange={(e) => setGasto({...gasto, notas: e.target.value})}
            />
          </div>

          <div className="mt-4">
            <label className="label flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Subir Ticket/Factura (JPG, PNG, PDF)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/gif,application/pdf"
              className="input"
              onChange={(e) => setArchivo(e.target.files[0])}
            />
            {archivo && (
              <p className="text-sm text-gray-600 mt-2">
                Archivo seleccionado: {archivo.name}
              </p>
            )}
          </div>
        </div>

        {/* Desglose de items */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <List className="w-5 h-5 text-primary-600" />
            Desglose de Items
          </h3>
          
          {/* Formulario para nuevo item */}
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="label">Concepto del item</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Ej: Productos limpieza"
                  value={nuevoItem.concepto}
                  onChange={(e) => setNuevoItem({...nuevoItem, concepto: e.target.value})}
                />
              </div>
              
              <div>
                <label className="label">Importe (€)</label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  placeholder="0.00"
                  value={nuevoItem.importe}
                  onChange={(e) => setNuevoItem({...nuevoItem, importe: e.target.value})}
                />
              </div>
              
              <div>
                <label className="label">Categoría del item</label>
                {!gasto.categoria_id ? (
                  <p className="input bg-gray-100 text-gray-500 italic">
                    Primero selecciona una categoría general
                  </p>
                ) : (
                  <select
                    className="input"
                    value={nuevoItem.categoria_id}
                    onChange={(e) => setNuevoItem({...nuevoItem, categoria_id: parseInt(e.target.value)})}
                  >
                    <option value="">Selecciona...</option>
                    {(() => {
                      // Buscar la categoría general seleccionada
                      const categoriaGeneral = categorias.find(c => c.id === gasto.categoria_id)
                      if (!categoriaGeneral) return null

                      // Si tiene subcategorías, mostrarlas
                      if (categoriaGeneral.subcategorias && categoriaGeneral.subcategorias.length > 0) {
                        return categoriaGeneral.subcategorias.map(sub => (
                          <option key={sub.id} value={sub.id}>
                            {sub.icono} {sub.nombre}
                          </option>
                        ))
                      } else {
                        // Si no tiene subcategorías, mostrar la misma categoría
                        return (
                          <option key={categoriaGeneral.id} value={categoriaGeneral.id}>
                            {categoriaGeneral.icono} {categoriaGeneral.nombre}
                          </option>
                        )
                      }
                    })()}
                  </select>
                )}
              </div>
              
              <div>
                <label className="label">Notas del item</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Opcional"
                  value={nuevoItem.notas}
                  onChange={(e) => setNuevoItem({...nuevoItem, notas: e.target.value})}
                />
              </div>
            </div>
            
            <div className="mt-3">
              <label className="label">Participantes de este item</label>
              <div className="flex gap-3">
                {usuarios.map(u => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleParticipante(u.id)}
                    className={`px-3 py-2 rounded-lg border-2 transition-all ${
                      nuevoItem.participantes.includes(u.id)
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-300 bg-white hover:border-gray-400'
                    }`}
                  >
                    <Users className="w-4 h-4 inline mr-1" />
                    {u.nombre}
                  </button>
                ))}
              </div>
            </div>
            
            <button
              type="button"
              onClick={agregarItem}
              className="btn-primary mt-4 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Agregar Item
            </button>
          </div>
          
          {/* Lista de items agregados */}
          {gasto.items.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-gray-700">Items agregados:</h4>
              {gasto.items.map((item) => (
                <div key={item.id} className="bg-white border border-gray-200 rounded-lg p-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-medium">{item.concepto}</div>
                      <div className="text-sm text-gray-600 mt-1">
                        {gasto.moneda === 'EUR' ? '€' : '$'}{item.importe.toFixed(2)} {gasto.moneda} • Dividido entre:{' '}
                        {item.participantes.map(p => p.usuario_nombre).join(', ')}
                      </div>
                      {item.notas && (
                        <div className="text-sm text-gray-500 mt-1">{item.notas}</div>
                      )}
                    </div>
                    <button
                      onClick={() => eliminarItem(item.id)}
                      className="text-red-500 hover:text-red-700 ml-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total:</span>
                  <span className="text-primary-600">{gasto.moneda === 'EUR' ? '€' : '$'}{gasto.total.toFixed(2)} {gasto.moneda}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Botón de guardar */}
        <div className="flex gap-3">
          <button
            onClick={guardarGasto}
            disabled={loading || gasto.items.length === 0}
            className="btn-primary flex-1 disabled:opacity-50"
          >
            {loading ? 'Guardando...' : 'Guardar Gasto'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default NuevoGasto