import { useState, useEffect } from 'react'
import { Plus, Trash2, Users, ShoppingCart, Upload, X } from 'lucide-react'
import axios from 'axios'
import { format } from 'date-fns'

function NuevoGasto() {
  const [usuarios, setUsuarios] = useState([])
  const [categorias, setCategorias] = useState([])
  const [loading, setLoading] = useState(false)
  
  const [gasto, setGasto] = useState({
    fecha: format(new Date(), 'yyyy-MM-dd'),
    concepto: '',
    lugar: '',
    total: 0,
    categoria_id: '',
    pagador_id: '',
    metodo_pago: 'tarjeta',
    notas: '',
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
      console.log('Cargando datos...');
      const [usuariosRes, categoriasRes] = await Promise.all([
        axios.get('http://localhost:5001/api/usuarios'),
        axios.get('http://localhost:5001/api/categorias')
      ])
      console.log('Datos cargados:', usuariosRes.data, categoriasRes.data);
      setUsuarios(usuariosRes.data)
      setCategorias(categoriasRes.data)
    } catch (error) {
      console.error('Error cargando datos:', error)
      alert('Error conectando con el backend: ' + error)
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
      id: Date.now(), // ID temporal para el frontend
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

    // Limpiar formulario de item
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
      const response = await axios.post('http://localhost:5001/api/gastos', gasto)
      alert('Gasto guardado correctamente')
      
      // Limpiar formulario
      setGasto({
        fecha: format(new Date(), 'yyyy-MM-dd'),
        concepto: '',
        lugar: '',
        total: 0,
        categoria_id: '',
        pagador_id: '',
        metodo_pago: 'tarjeta',
        notas: '',
        items: []
      })
    } catch (error) {
      console.error('Error guardando gasto:', error)
      alert('Error al guardar el gasto')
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
                onChange={(e) => setGasto({...gasto, categoria_id: parseInt(e.target.value)})}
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
                <select
                  className="input"
                  value={nuevoItem.categoria_id}
                  onChange={(e) => setNuevoItem({...nuevoItem, categoria_id: parseInt(e.target.value)})}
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
                        €{item.importe.toFixed(2)} • Dividido entre:{' '}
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
                  <span className="text-primary-600">€{gasto.total.toFixed(2)}</span>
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