import { useState, useEffect } from 'react'
import { X, Upload, Save } from 'lucide-react'
import axios from 'axios'

function ModalLiquidacion({ onClose, onSuccess, liquidacionInicial = null, deudaSugerida = null }) {
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(false)
  const [archivo, setArchivo] = useState(null)

  const formatDate = (date) => {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const [datos, setDatos] = useState({
    fecha: formatDate(new Date()),
    pagador_id: deudaSugerida?.de_id || liquidacionInicial?.pagador_id || '',
    receptor_id: deudaSugerida?.para_id || liquidacionInicial?.receptor_id || '',
    importe: deudaSugerida?.cantidad || liquidacionInicial?.importe || '',
    concepto: liquidacionInicial?.concepto || 'Liquidación de deuda',
    metodo_pago: liquidacionInicial?.metodo_pago || 'bizum'
  })

  useEffect(() => {
    cargarUsuarios()
  }, [])

  const cargarUsuarios = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/usuarios')
      setUsuarios(response.data)
    } catch (error) {
      console.error('Error cargando usuarios:', error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!datos.pagador_id || !datos.receptor_id || !datos.importe) {
      alert('Por favor completa todos los campos requeridos')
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

      if (archivo) {
        formData.append('comprobante', archivo)
      }

      if (liquidacionInicial) {
        // Editar liquidación existente
        await axios.put(`http://localhost:5001/api/liquidaciones/${liquidacionInicial.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        alert('Liquidación actualizada correctamente')
      } else {
        // Crear nueva liquidación
        await axios.post('http://localhost:5001/api/liquidaciones', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        alert('Liquidación registrada correctamente')
      }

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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold">
            {liquidacionInicial ? 'Editar Liquidación' : 'Registrar Liquidación'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
                placeholder="Ej: Liquidación de deuda"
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
            {liquidacionInicial?.comprobante && !archivo && (
              <p className="text-sm text-gray-600 mt-2">
                Comprobante actual:{' '}
                <a
                  href={`http://localhost:5001${liquidacionInicial.comprobante}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-600 hover:underline"
                >
                  Ver archivo
                </a>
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
              {loading ? 'Guardando...' : (liquidacionInicial ? 'Actualizar' : 'Registrar')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ModalLiquidacion
