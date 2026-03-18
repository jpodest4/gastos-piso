import { useState, useEffect } from 'react'
import { X, Edit2, Trash2, Save, Download, Eye, Upload } from 'lucide-react'
import axios from 'axios'

function DetalleGasto({ gastoId, onClose, onUpdate }) {
  const [gasto, setGasto] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState(false)
  const [datosEditados, setDatosEditados] = useState(null)
  const [usuarios, setUsuarios] = useState([])
  const [categorias, setCategorias] = useState([])
  const [archivo, setArchivo] = useState(null)

  useEffect(() => {
    cargarDatos()
  }, [gastoId])

  const cargarDatos = async () => {
    setLoading(true)
    try {
      const [gastoRes, usuariosRes, categoriasRes] = await Promise.all([
        axios.get(`/api/gastos/${gastoId}`),
        axios.get('/api/usuarios'),
        axios.get('/api/categorias')
      ])
      setGasto(gastoRes.data)
      setUsuarios(usuariosRes.data)
      setCategorias(categoriasRes.data)
      setDatosEditados(gastoRes.data)
    } catch (error) {
      console.error('Error cargando gasto:', error)
      alert('Error al cargar el gasto')
    } finally {
      setLoading(false)
    }
  }

  const handleEditar = () => {
    setEditando(true)
  }

  const handleCancelar = () => {
    setEditando(false)
    setDatosEditados(gasto)
    setArchivo(null)
  }

  const handleGuardar = async () => {
    try {
      const formData = new FormData()
      formData.append('fecha', datosEditados.fecha)
      formData.append('concepto', datosEditados.concepto)
      formData.append('lugar', datosEditados.lugar || '')
      formData.append('total', datosEditados.total)
      formData.append('categoria_id', datosEditados.categoria_id || '')
      formData.append('pagador_id', datosEditados.pagador_id)
      formData.append('metodo_pago', datosEditados.metodo_pago)
      formData.append('notas', datosEditados.notas || '')
      formData.append('moneda', datosEditados.moneda || 'EUR')
      formData.append('items', JSON.stringify(datosEditados.items))

      if (archivo) {
        formData.append('ticket', archivo)
      }

      await axios.put(`/api/gastos/${gastoId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      alert('Gasto actualizado correctamente')
      setEditando(false)
      setArchivo(null)
      await cargarDatos()
      if (onUpdate) onUpdate()
    } catch (error) {
      console.error('Error actualizando gasto:', error)
      alert('Error al actualizar el gasto: ' + (error.response?.data?.error || error.message))
    }
  }

  const handleEliminar = async () => {
    if (!confirm('¿Estás seguro de que quieres eliminar este gasto?')) {
      return
    }

    try {
      await axios.delete(`/api/gastos/${gastoId}`)
      alert('Gasto eliminado correctamente')
      if (onUpdate) onUpdate()
      onClose()
    } catch (error) {
      console.error('Error eliminando gasto:', error)
      alert('Error al eliminar el gasto')
    }
  }

  const verArchivo = () => {
    if (gasto.ticket_foto) {
      window.open(`http://localhost:5001${gasto.ticket_foto}`, '_blank')
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <p>Cargando...</p>
        </div>
      </div>
    )
  }

  if (!gasto) {
    return null
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold">
            {editando ? 'Editar Gasto' : 'Detalle del Gasto'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 space-y-6">
          {/* Información General */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Información General</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Fecha</label>
                {editando ? (
                  <input
                    type="date"
                    className="input"
                    value={datosEditados.fecha}
                    onChange={(e) => setDatosEditados({...datosEditados, fecha: e.target.value})}
                  />
                ) : (
                  <p className="text-gray-900">{new Date(gasto.fecha).toLocaleDateString('es-ES')}</p>
                )}
              </div>

              <div>
                <label className="label">Concepto</label>
                {editando ? (
                  <input
                    type="text"
                    className="input"
                    value={datosEditados.concepto}
                    onChange={(e) => setDatosEditados({...datosEditados, concepto: e.target.value})}
                  />
                ) : (
                  <p className="text-gray-900">{gasto.concepto}</p>
                )}
              </div>

              <div>
                <label className="label">Lugar</label>
                {editando ? (
                  <input
                    type="text"
                    className="input"
                    value={datosEditados.lugar || ''}
                    onChange={(e) => setDatosEditados({...datosEditados, lugar: e.target.value})}
                  />
                ) : (
                  <p className="text-gray-900">{gasto.lugar || '-'}</p>
                )}
              </div>

              <div>
                <label className="label">Pagado por</label>
                {editando ? (
                  <select
                    className="input"
                    value={datosEditados.pagador_id || ''}
                    onChange={(e) => setDatosEditados({...datosEditados, pagador_id: parseInt(e.target.value)})}
                  >
                    <option value="">Selecciona...</option>
                    {usuarios.map(u => (
                      <option key={u.id} value={u.id}>{u.nombre}</option>
                    ))}
                  </select>
                ) : (
                  <p className="text-gray-900">{gasto.pagador_nombre}</p>
                )}
              </div>

              <div>
                <label className="label">Categoría General</label>
                {editando ? (
                  <select
                    className="input"
                    value={datosEditados.categoria_id || ''}
                    onChange={(e) => setDatosEditados({...datosEditados, categoria_id: parseInt(e.target.value)})}
                  >
                    <option value="">Sin categoría</option>
                    {categorias.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.icono} {c.nombre}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-gray-900">
                    {gasto.categoria_icono} {gasto.categoria_nombre || '-'}
                  </p>
                )}
              </div>

              <div>
                <label className="label">Método de Pago</label>
                {editando ? (
                  <select
                    className="input"
                    value={datosEditados.metodo_pago}
                    onChange={(e) => setDatosEditados({...datosEditados, metodo_pago: e.target.value})}
                  >
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                    <option value="transferencia">Transferencia</option>
                    <option value="bizum">Bizum</option>
                  </select>
                ) : (
                  <p className="text-gray-900 capitalize">{gasto.metodo_pago}</p>
                )}
              </div>

              <div>
                <label className="label">Moneda</label>
                {editando ? (
                  <select
                    className="input"
                    value={datosEditados.moneda || 'EUR'}
                    onChange={(e) => setDatosEditados({...datosEditados, moneda: e.target.value})}
                  >
                    <option value="EUR">€ Euros (EUR)</option>
                    <option value="USD">$ Dólares (USD)</option>
                    <option value="UYU">$ Pesos Uruguayos (UYU)</option>
                  </select>
                ) : (
                  <p className="text-gray-900">{gasto.moneda === 'EUR' ? '€ Euros' : gasto.moneda === 'USD' ? '$ Dólares' : '$ Pesos Uruguayos'}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="label">Total</label>
                <p className="text-2xl font-bold text-primary-600">
                  {gasto.moneda === 'EUR' ? '€' : '$'}{parseFloat(gasto.total).toFixed(2)} {gasto.moneda || 'EUR'}
                </p>
              </div>

              {gasto.notas && (
                <div className="md:col-span-2">
                  <label className="label">Notas</label>
                  {editando ? (
                    <textarea
                      className="input"
                      rows="2"
                      value={datosEditados.notas || ''}
                      onChange={(e) => setDatosEditados({...datosEditados, notas: e.target.value})}
                    />
                  ) : (
                    <p className="text-gray-900">{gasto.notas}</p>
                  )}
                </div>
              )}

              {/* Ticket/Factura */}
              <div className="md:col-span-2">
                <label className="label">Ticket/Factura</label>
                {editando ? (
                  <div>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,application/pdf"
                      className="input"
                      onChange={(e) => setArchivo(e.target.files[0])}
                    />
                    {archivo && (
                      <p className="text-sm text-gray-600 mt-2">
                        Nuevo archivo: {archivo.name}
                      </p>
                    )}
                    {gasto.ticket_foto && !archivo && (
                      <p className="text-sm text-gray-600 mt-2">
                        Archivo actual: <a href={`http://localhost:5001${gasto.ticket_foto}`} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">Ver archivo</a>
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    {gasto.ticket_foto ? (
                      <button
                        onClick={verArchivo}
                        className="btn-secondary flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        Ver Archivo Adjunto
                      </button>
                    ) : (
                      <p className="text-gray-500">Sin archivo adjunto</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Desglose de Items */}
          {gasto.items && gasto.items.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Desglose de Items</h3>
              <div className="space-y-3">
                {gasto.items.map((item, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gray-50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold">{item.concepto}</p>
                        <p className="text-sm text-gray-600">
                          {item.categoria_icono} {item.categoria_nombre}
                        </p>
                      </div>
                      <p className="text-lg font-bold text-primary-600">
                        €{parseFloat(item.importe).toFixed(2)}
                      </p>
                    </div>
                    {item.participantes && item.participantes.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm text-gray-600">Participantes:</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {item.participantes.map((p, pIndex) => (
                            <span
                              key={pIndex}
                              className="px-2 py-1 bg-white rounded text-sm"
                              style={{ borderLeft: `3px solid ${p.usuario_color}` }}
                            >
                              {p.usuario_nombre} (€{parseFloat(p.importe_calculado).toFixed(2)})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer con acciones */}
        <div className="sticky bottom-0 bg-gray-50 border-t px-6 py-4 flex justify-between">
          {editando ? (
            <>
              <button
                onClick={handleCancelar}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                onClick={handleGuardar}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Guardar Cambios
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleEliminar}
                className="btn-danger flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Eliminar
              </button>
              <button
                onClick={handleEditar}
                className="btn-primary flex items-center gap-2"
              >
                <Edit2 className="w-4 h-4" />
                Editar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default DetalleGasto
