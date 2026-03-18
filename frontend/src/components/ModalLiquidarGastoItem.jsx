import { useState, useEffect } from 'react'
import { X, Upload, Save, Search } from 'lucide-react'
import axios from 'axios'

function ModalLiquidarGastoItem({ onClose, onSuccess }) {
  const [usuarios, setUsuarios] = useState([])
  const [gastos, setGastos] = useState([])
  const [itemsDisponibles, setItemsDisponibles] = useState([])
  const [loading, setLoading] = useState(false)
  const [archivo, setArchivo] = useState(null)
  const [tipoLiquidacion, setTipoLiquidacion] = useState('gasto') // 'gasto' o 'item'

  const formatDate = (date) => {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const [datos, setDatos] = useState({
    fecha: formatDate(new Date()),
    pagador_id: '',
    receptor_id: '',
    importe: '',
    concepto: '',
    metodo_pago: 'bizum',
    gasto_id: '',
    item_id: ''
  })

  useEffect(() => {
    cargarDatos()
  }, [])

  useEffect(() => {
    if (datos.gasto_id && tipoLiquidacion === 'item') {
      cargarItemsDelGasto(datos.gasto_id)
    }
  }, [datos.gasto_id, tipoLiquidacion])

  const cargarDatos = async () => {
    try {
      const [usuariosRes, gastosRes] = await Promise.all([
        axios.get('http://localhost:5001/api/usuarios'),
        axios.get('http://localhost:5001/api/gastos?liquidado=0')
      ])
      setUsuarios(usuariosRes.data)
      setGastos(gastosRes.data)
    } catch (error) {
      console.error('Error cargando datos:', error)
    }
  }

  const cargarItemsDelGasto = async (gastoId) => {
    try {
      const response = await axios.get(`http://localhost:5001/api/gastos/${gastoId}`)
      setItemsDisponibles(response.data.items || [])
    } catch (error) {
      console.error('Error cargando items:', error)
    }
  }

  const handleGastoSeleccionado = (gastoId) => {
    const gasto = gastos.find(g => g.id === parseInt(gastoId))
    if (gasto) {
      setDatos({
        ...datos,
        gasto_id: gastoId,
        importe: tipoLiquidacion === 'gasto' ? gasto.total : '',
        concepto: `Liquidación ${tipoLiquidacion === 'gasto' ? 'del gasto' : 'de item de'}: ${gasto.concepto}`
      })
    }
  }

  const handleItemSeleccionado = (itemId) => {
    const item = itemsDisponibles.find(i => i.id === parseInt(itemId))
    if (item) {
      setDatos({
        ...datos,
        item_id: itemId,
        importe: item.importe,
        concepto: `Liquidación de item: ${item.concepto}`
      })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!datos.pagador_id || !datos.receptor_id || !datos.importe) {
      alert('Por favor completa todos los campos requeridos')
      return
    }

    if (tipoLiquidacion === 'gasto' && !datos.gasto_id) {
      alert('Por favor selecciona un gasto')
      return
    }

    if (tipoLiquidacion === 'item' && (!datos.gasto_id || !datos.item_id)) {
      alert('Por favor selecciona un gasto y un item')
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('fecha', datos.fecha)
      formData.append('pagador_id', datos.pagador_id)
      formData.append('receptor_id', datos.receptor_id)
      formData.append('importe', datos.importe)
      formData.append('concepto', datos.concepto)
      formData.append('metodo_pago', datos.metodo_pago)

      if (tipoLiquidacion === 'gasto') {
        formData.append('gasto_id', datos.gasto_id)
      } else {
        formData.append('gasto_id', datos.gasto_id)
        formData.append('item_id', datos.item_id)
      }

      if (archivo) {
        formData.append('comprobante', archivo)
      }

      await axios.post('http://localhost:5001/api/liquidaciones', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      alert('Liquidación registrada correctamente')
      if (onSuccess) onSuccess()
      onClose()
    } catch (error) {
      console.error('Error guardando liquidación:', error)
      alert('Error al guardar la liquidación: ' + (error.response?.data?.error || error.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Liquidar Gasto o Item</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Tipo de liquidación */}
          <div>
            <label className="label">Tipo de Liquidación</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="tipo"
                  value="gasto"
                  checked={tipoLiquidacion === 'gasto'}
                  onChange={(e) => {
                    setTipoLiquidacion(e.target.value)
                    setDatos({...datos, item_id: '', importe: '', concepto: ''})
                  }}
                />
                <span>Gasto Completo</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="tipo"
                  value="item"
                  checked={tipoLiquidacion === 'item'}
                  onChange={(e) => {
                    setTipoLiquidacion(e.target.value)
                    setDatos({...datos, importe: '', concepto: ''})
                  }}
                />
                <span>Item Individual</span>
              </label>
            </div>
          </div>

          {/* Selector de gasto */}
          <div>
            <label className="label flex items-center gap-2">
              <Search className="w-4 h-4" />
              Seleccionar Gasto
            </label>
            <select
              className="input"
              value={datos.gasto_id}
              onChange={(e) => handleGastoSeleccionado(e.target.value)}
              required
            >
              <option value="">Selecciona un gasto...</option>
              {gastos.map(g => (
                <option key={g.id} value={g.id}>
                  {new Date(g.fecha).toLocaleDateString('es-ES')} - {g.concepto} - €{g.total} ({g.pagador})
                </option>
              ))}
            </select>
          </div>

          {/* Selector de item (solo si es tipo 'item') */}
          {tipoLiquidacion === 'item' && datos.gasto_id && (
            <div>
              <label className="label">Seleccionar Item</label>
              <select
                className="input"
                value={datos.item_id}
                onChange={(e) => handleItemSeleccionado(e.target.value)}
                required
              >
                <option value="">Selecciona un item...</option>
                {itemsDisponibles.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.concepto} - €{item.importe}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Fecha */}
            <div>
              <label className="label">Fecha</label>
              <input
                type="date"
                className="input"
                value={datos.fecha}
                onChange={(e) => setDatos({...datos, fecha: e.target.value})}
                required
              />
            </div>

            {/* Importe */}
            <div>
              <label className="label">Importe (€)</label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={datos.importe}
                onChange={(e) => setDatos({...datos, importe: e.target.value})}
                placeholder="0.00"
                required
              />
            </div>

            {/* Pagador */}
            <div>
              <label className="label">Quién paga</label>
              <select
                className="input"
                value={datos.pagador_id}
                onChange={(e) => setDatos({...datos, pagador_id: parseInt(e.target.value)})}
                required
              >
                <option value="">Selecciona...</option>
                {usuarios.map(u => (
                  <option key={u.id} value={u.id}>{u.nombre}</option>
                ))}
              </select>
            </div>

            {/* Receptor */}
            <div>
              <label className="label">A quién</label>
              <select
                className="input"
                value={datos.receptor_id}
                onChange={(e) => setDatos({...datos, receptor_id: parseInt(e.target.value)})}
                required
              >
                <option value="">Selecciona...</option>
                {usuarios.map(u => (
                  <option key={u.id} value={u.id}>{u.nombre}</option>
                ))}
              </select>
            </div>

            {/* Método de pago */}
            <div>
              <label className="label">Método de Pago</label>
              <select
                className="input"
                value={datos.metodo_pago}
                onChange={(e) => setDatos({...datos, metodo_pago: e.target.value})}
                required
              >
                <option value="bizum">Bizum</option>
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="tarjeta">Tarjeta</option>
              </select>
            </div>

            {/* Concepto */}
            <div>
              <label className="label">Concepto</label>
              <input
                type="text"
                className="input"
                value={datos.concepto}
                onChange={(e) => setDatos({...datos, concepto: e.target.value})}
                placeholder="Automático según selección"
              />
            </div>
          </div>

          {/* Comprobante */}
          <div>
            <label className="label flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Subir Comprobante (JPG, PNG, PDF)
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

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary flex items-center gap-2"
              disabled={loading}
            >
              <Save className="w-4 h-4" />
              {loading ? 'Guardando...' : 'Registrar Liquidación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ModalLiquidarGastoItem
