const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configurar multer para subida de archivos
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, gif) y PDFs'));
    }
  }
});

// Conectar a la base de datos
const dbDir = path.join(__dirname, '../database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'gastos.db');
const db = new sqlite3.Database(dbPath);

// Función helper para promisify queries
const runQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const getQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const allQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// ===== ENDPOINTS =====

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Backend funcionando correctamente' });
});

// --- USUARIOS ---
app.get('/api/usuarios', async (req, res) => {
  try {
    const usuarios = await allQuery('SELECT * FROM usuarios WHERE activo = 1');
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/usuarios', async (req, res) => {
  const { nombre, email, color } = req.body;
  try {
    const result = await runQuery(
      'INSERT INTO usuarios (nombre, email, color) VALUES (?, ?, ?)',
      [nombre, email, color || '#3B82F6']
    );
    res.json({ id: result.id, nombre, email, color });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- CATEGORÍAS ---
app.get('/api/categorias', async (req, res) => {
  try {
    const todasCategorias = await allQuery('SELECT * FROM categorias ORDER BY nombre');

    // Organizar en estructura jerárquica
    const principales = todasCategorias.filter(c => !c.padre_id);
    const subcategorias = todasCategorias.filter(c => c.padre_id);

    // Agregar subcategorías a cada categoría principal
    const categoriasJerarquicas = principales.map(padre => ({
      ...padre,
      subcategorias: subcategorias.filter(sub => sub.padre_id === padre.id)
    }));

    res.json(categoriasJerarquicas);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- GASTOS ---
app.get('/api/gastos', async (req, res) => {
  try {
    const { desde, hasta, categoria, pagador, liquidado } = req.query;
    let sql = 'SELECT * FROM vista_gastos_completos WHERE 1=1';
    const params = [];

    if (desde) {
      sql += ' AND fecha >= ?';
      params.push(desde);
    }
    if (hasta) {
      sql += ' AND fecha <= ?';
      params.push(hasta);
    }
    if (categoria) {
      sql += ' AND categoria = ?';
      params.push(categoria);
    }
    if (pagador) {
      sql += ' AND pagador = ?';
      params.push(pagador);
    }
    if (liquidado !== undefined) {
      sql += ' AND liquidado = ?';
      params.push(liquidado === 'true' ? 1 : 0);
    }

    const gastos = await allQuery(sql, params);
    res.json(gastos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/gastos/:id', async (req, res) => {
  try {
    const gasto = await getQuery(
      'SELECT * FROM vista_gastos_completos WHERE id = ?',
      [req.params.id]
    );
    
    if (!gasto) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    // Obtener items del gasto
    const items = await allQuery(
      `SELECT 
        i.*,
        c.nombre as categoria_nombre,
        c.color as categoria_color,
        c.icono as categoria_icono
      FROM items_gasto i
      LEFT JOIN categorias c ON i.categoria_id = c.id
      WHERE i.gasto_id = ?`,
      [req.params.id]
    );

    // Obtener participantes de cada item
    for (let item of items) {
      item.participantes = await allQuery(
        `SELECT 
          p.*,
          u.nombre as usuario_nombre,
          u.color as usuario_color
        FROM participantes_item p
        JOIN usuarios u ON p.usuario_id = u.id
        WHERE p.item_id = ?`,
        [item.id]
      );
    }

    gasto.items = items;
    res.json(gasto);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/gastos', upload.single('ticket'), async (req, res) => {
  const {
    fecha,
    concepto,
    lugar,
    total,
    categoria_id,
    pagador_id,
    metodo_pago,
    notas,
    moneda
  } = req.body;

  // Parsear items si viene como string (cuando se usa FormData)
  let items = req.body.items;
  if (typeof items === 'string') {
    try {
      items = JSON.parse(items);
    } catch (e) {
      return res.status(400).json({ error: 'Formato de items inválido' });
    }
  }

  try {
    // Iniciar transacción
    await runQuery('BEGIN TRANSACTION');

    // Obtener ruta del archivo si se subió
    const ticketFoto = req.file ? `/uploads/${req.file.filename}` : null;

    // Insertar gasto principal
    const gastoResult = await runQuery(
      `INSERT INTO gastos (fecha, concepto, lugar, total, categoria_id, pagador_id, metodo_pago, notas, ticket_foto, moneda)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [fecha, concepto, lugar, total, categoria_id, pagador_id, metodo_pago, notas, ticketFoto, moneda || 'EUR']
    );

    const gastoId = gastoResult.id;

    // Insertar items y participantes
    if (items && items.length > 0) {
      for (const item of items) {
        const itemResult = await runQuery(
          `INSERT INTO items_gasto (gasto_id, concepto, importe, categoria_id, notas)
           VALUES (?, ?, ?, ?, ?)`,
          [gastoId, item.concepto, item.importe, item.categoria_id, item.notas]
        );

        // Insertar participantes del item
        if (item.participantes && item.participantes.length > 0) {
          const numParticipantes = item.participantes.length;
          const importePorPersona = item.importe / numParticipantes;

          for (const participante of item.participantes) {
            await runQuery(
              `INSERT INTO participantes_item (item_id, usuario_id, porcentaje, importe_calculado)
               VALUES (?, ?, ?, ?)`,
              [itemResult.id, participante.usuario_id, participante.porcentaje || (100/numParticipantes), importePorPersona]
            );
          }
        }
      }
    }

    // Confirmar transacción
    await runQuery('COMMIT');

    // Actualizar balances
    await actualizarBalances();

    res.json({ 
      id: gastoId, 
      message: 'Gasto creado correctamente',
      gasto_id: gastoId 
    });
  } catch (error) {
    await runQuery('ROLLBACK');
    res.status(500).json({ error: error.message });
  }
});

// Editar gasto
app.put('/api/gastos/:id', upload.single('ticket'), async (req, res) => {
  const gastoId = req.params.id;
  const {
    fecha,
    concepto,
    lugar,
    total,
    categoria_id,
    pagador_id,
    metodo_pago,
    notas,
    moneda
  } = req.body;

  // Parsear items si viene como string
  let items = req.body.items;
  if (typeof items === 'string') {
    try {
      items = JSON.parse(items);
    } catch (e) {
      return res.status(400).json({ error: 'Formato de items inválido' });
    }
  }

  try {
    // Verificar que el gasto existe
    const gastoExistente = await getQuery('SELECT * FROM gastos WHERE id = ?', [gastoId]);
    if (!gastoExistente) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    // Iniciar transacción
    await runQuery('BEGIN TRANSACTION');

    // Actualizar foto del ticket si se subió nueva
    const ticketFoto = req.file ? `/uploads/${req.file.filename}` : undefined;

    // Construir query de actualización dinámicamente
    const updateFields = [];
    const updateValues = [];

    if (fecha !== undefined) { updateFields.push('fecha = ?'); updateValues.push(fecha); }
    if (concepto !== undefined) { updateFields.push('concepto = ?'); updateValues.push(concepto); }
    if (lugar !== undefined) { updateFields.push('lugar = ?'); updateValues.push(lugar); }
    if (total !== undefined) { updateFields.push('total = ?'); updateValues.push(total); }
    if (categoria_id !== undefined) { updateFields.push('categoria_id = ?'); updateValues.push(categoria_id); }
    if (pagador_id !== undefined) { updateFields.push('pagador_id = ?'); updateValues.push(pagador_id); }
    if (metodo_pago !== undefined) { updateFields.push('metodo_pago = ?'); updateValues.push(metodo_pago); }
    if (notas !== undefined) { updateFields.push('notas = ?'); updateValues.push(notas); }
    if (moneda !== undefined) { updateFields.push('moneda = ?'); updateValues.push(moneda); }
    if (ticketFoto !== undefined) { updateFields.push('ticket_foto = ?'); updateValues.push(ticketFoto); }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(gastoId);

    // Actualizar gasto principal
    if (updateFields.length > 0) {
      await runQuery(
        `UPDATE gastos SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    // Si se proporcionaron items, actualizar el desglose
    if (items && items.length > 0) {
      // Eliminar items existentes y sus participantes
      const itemsExistentes = await allQuery('SELECT id FROM items_gasto WHERE gasto_id = ?', [gastoId]);
      for (const item of itemsExistentes) {
        await runQuery('DELETE FROM participantes_item WHERE item_id = ?', [item.id]);
      }
      await runQuery('DELETE FROM items_gasto WHERE gasto_id = ?', [gastoId]);

      // Insertar nuevos items
      for (const item of items) {
        const itemResult = await runQuery(
          `INSERT INTO items_gasto (gasto_id, concepto, importe, categoria_id, notas)
           VALUES (?, ?, ?, ?, ?)`,
          [gastoId, item.concepto, item.importe, item.categoria_id, item.notas]
        );

        // Insertar participantes del item
        if (item.participantes && item.participantes.length > 0) {
          const numParticipantes = item.participantes.length;
          const importePorPersona = item.importe / numParticipantes;

          for (const participante of item.participantes) {
            await runQuery(
              `INSERT INTO participantes_item (item_id, usuario_id, porcentaje, importe_calculado)
               VALUES (?, ?, ?, ?)`,
              [itemResult.id, participante.usuario_id, participante.porcentaje || (100/numParticipantes), importePorPersona]
            );
          }
        }
      }
    }

    // Confirmar transacción
    await runQuery('COMMIT');

    // Actualizar balances
    await actualizarBalances();

    res.json({
      id: gastoId,
      message: 'Gasto actualizado correctamente'
    });
  } catch (error) {
    await runQuery('ROLLBACK');
    res.status(500).json({ error: error.message });
  }
});

// Eliminar gasto
app.delete('/api/gastos/:id', async (req, res) => {
  const gastoId = req.params.id;

  try {
    // Verificar que el gasto existe
    const gasto = await getQuery('SELECT * FROM gastos WHERE id = ?', [gastoId]);
    if (!gasto) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    // Iniciar transacción
    await runQuery('BEGIN TRANSACTION');

    // Eliminar participantes de los items
    const items = await allQuery('SELECT id FROM items_gasto WHERE gasto_id = ?', [gastoId]);
    for (const item of items) {
      await runQuery('DELETE FROM participantes_item WHERE item_id = ?', [item.id]);
    }

    // Eliminar items
    await runQuery('DELETE FROM items_gasto WHERE gasto_id = ?', [gastoId]);

    // Eliminar foto del ticket si existe
    if (gasto.ticket_foto) {
      const fs = require('fs');
      const filePath = path.join(__dirname, gasto.ticket_foto);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Eliminar gasto
    await runQuery('DELETE FROM gastos WHERE id = ?', [gastoId]);

    // Confirmar transacción
    await runQuery('COMMIT');

    // Actualizar balances
    await actualizarBalances();

    res.json({ message: 'Gasto eliminado correctamente' });
  } catch (error) {
    await runQuery('ROLLBACK');
    res.status(500).json({ error: error.message });
  }
});

// Upload de ticket
app.post('/api/gastos/:id/ticket', upload.single('ticket'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó archivo' });
    }

    const filePath = `/uploads/${req.file.filename}`;
    await runQuery(
      'UPDATE gastos SET ticket_foto = ? WHERE id = ?',
      [filePath, req.params.id]
    );

    res.json({ 
      message: 'Ticket subido correctamente',
      path: filePath 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- BALANCES ---
app.get('/api/balances', async (req, res) => {
  try {
    // Obtener todas las monedas únicas que se están usando
    const monedasUsadas = await allQuery(`
      SELECT DISTINCT moneda FROM gastos WHERE moneda IS NOT NULL
      UNION
      SELECT DISTINCT moneda FROM liquidaciones WHERE moneda IS NOT NULL
    `);

    const usuarios = await allQuery('SELECT * FROM usuarios WHERE activo = 1');

    // Calcular balances por moneda
    const balancesPorMoneda = {};

    for (const monedaRow of monedasUsadas) {
      const moneda = monedaRow.moneda;
      const balances = [];

      for (const usuario of usuarios) {
        // Total pagado en esta moneda
        const pagado = await getQuery(`
          SELECT COALESCE(SUM(total), 0) as total
          FROM gastos
          WHERE pagador_id = ? AND liquidado = 0 AND moneda = ?
        `, [usuario.id, moneda]);

        // Total debe en esta moneda (basado en items de gastos en esta moneda)
        const debe = await getQuery(`
          SELECT COALESCE(SUM(pi.importe_calculado), 0) as total
          FROM participantes_item pi
          JOIN items_gasto i ON pi.item_id = i.id
          JOIN gastos g ON i.gasto_id = g.id
          WHERE pi.usuario_id = ? AND g.liquidado = 0 AND g.moneda = ?
        `, [usuario.id, moneda]);

        // Liquidaciones recibidas en esta moneda
        const liqRecibidas = await getQuery(`
          SELECT COALESCE(SUM(importe), 0) as total
          FROM liquidaciones
          WHERE receptor_id = ? AND moneda = ?
        `, [usuario.id, moneda]);

        // Liquidaciones pagadas en esta moneda
        const liqPagadas = await getQuery(`
          SELECT COALESCE(SUM(importe), 0) as total
          FROM liquidaciones
          WHERE pagador_id = ? AND moneda = ?
        `, [usuario.id, moneda]);

        const balance = pagado.total - debe.total - liqRecibidas.total + liqPagadas.total;

        balances.push({
          id: usuario.id,
          nombre: usuario.nombre,
          color: usuario.color,
          total_pagado: pagado.total,
          total_debe: debe.total,
          balance: balance
        });
      }

      balancesPorMoneda[moneda] = balances;
    }

    res.json(balancesPorMoneda);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- LIQUIDACIONES ---
app.get('/api/liquidaciones/sugeridas', async (req, res) => {
  try {
    // Obtener todas las monedas únicas
    const monedasUsadas = await allQuery(`
      SELECT DISTINCT moneda FROM gastos WHERE moneda IS NOT NULL
      UNION
      SELECT DISTINCT moneda FROM liquidaciones WHERE moneda IS NOT NULL
    `);

    const usuarios = await allQuery('SELECT * FROM usuarios WHERE activo = 1');
    const liquidacionesPorMoneda = {};

    // Calcular liquidaciones sugeridas por moneda
    for (const monedaRow of monedasUsadas) {
      const moneda = monedaRow.moneda;
      const balances = [];

      for (const usuario of usuarios) {
        const pagado = await getQuery(`
          SELECT COALESCE(SUM(total), 0) as total
          FROM gastos WHERE pagador_id = ? AND liquidado = 0 AND moneda = ?
        `, [usuario.id, moneda]);

        const debe = await getQuery(`
          SELECT COALESCE(SUM(pi.importe_calculado), 0) as total
          FROM participantes_item pi
          JOIN items_gasto i ON pi.item_id = i.id
          JOIN gastos g ON i.gasto_id = g.id
          WHERE pi.usuario_id = ? AND g.liquidado = 0 AND g.moneda = ?
        `, [usuario.id, moneda]);

        const liqRecibidas = await getQuery(`
          SELECT COALESCE(SUM(importe), 0) as total
          FROM liquidaciones WHERE receptor_id = ? AND moneda = ?
        `, [usuario.id, moneda]);

        const liqPagadas = await getQuery(`
          SELECT COALESCE(SUM(importe), 0) as total
          FROM liquidaciones WHERE pagador_id = ? AND moneda = ?
        `, [usuario.id, moneda]);

        const balance = pagado.total - debe.total - liqRecibidas.total + liqPagadas.total;

        balances.push({
          id: usuario.id,
          nombre: usuario.nombre,
          balance: balance
        });
      }

      // Algoritmo simplificado de liquidación
      const deudores = balances.filter(b => b.balance < 0).sort((a, b) => a.balance - b.balance);
      const acreedores = balances.filter(b => b.balance > 0).sort((a, b) => b.balance - a.balance);
      const liquidaciones = [];

      for (let deudor of deudores) {
        let deuda = Math.abs(deudor.balance);

        for (let acreedor of acreedores) {
          if (deuda <= 0.01) break;
          if (acreedor.balance <= 0.01) continue;

          const pago = Math.min(deuda, acreedor.balance);
          liquidaciones.push({
            de: deudor.nombre,
            de_id: deudor.id,
            para: acreedor.nombre,
            para_id: acreedor.id,
            cantidad: Math.round(pago * 100) / 100,
            moneda: moneda
          });

          deuda -= pago;
          acreedor.balance -= pago;
        }
      }

      liquidacionesPorMoneda[moneda] = liquidaciones;
    }

    res.json(liquidacionesPorMoneda);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Registrar nueva liquidación (con soporte para comprobante)
app.post('/api/liquidaciones', upload.single('comprobante'), async (req, res) => {
  const { fecha, pagador_id, receptor_id, importe, concepto, metodo_pago, gasto_id, item_id, moneda } = req.body;

  try {
    const comprobante = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await runQuery(
      `INSERT INTO liquidaciones (fecha, pagador_id, receptor_id, importe, concepto, metodo_pago, comprobante, gasto_id, item_id, moneda)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [fecha, pagador_id, receptor_id, importe, concepto, metodo_pago, comprobante, gasto_id || null, item_id || null, moneda || 'EUR']
    );

    res.json({
      id: result.id,
      message: 'Liquidación registrada correctamente'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obtener historial de liquidaciones
app.get('/api/liquidaciones', async (req, res) => {
  try {
    const liquidaciones = await allQuery(`
      SELECT
        l.*,
        pagador.nombre as pagador_nombre,
        pagador.color as pagador_color,
        receptor.nombre as receptor_nombre,
        receptor.color as receptor_color,
        g.concepto as gasto_concepto,
        i.concepto as item_concepto
      FROM liquidaciones l
      JOIN usuarios pagador ON l.pagador_id = pagador.id
      JOIN usuarios receptor ON l.receptor_id = receptor.id
      LEFT JOIN gastos g ON l.gasto_id = g.id
      LEFT JOIN items_gasto i ON l.item_id = i.id
      ORDER BY l.fecha DESC, l.created_at DESC
    `);

    res.json(liquidaciones);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Editar liquidación
app.put('/api/liquidaciones/:id', upload.single('comprobante'), async (req, res) => {
  const liquidacionId = req.params.id;
  const { fecha, pagador_id, receptor_id, importe, concepto, metodo_pago, moneda } = req.body;

  try {
    const comprobante = req.file ? `/uploads/${req.file.filename}` : undefined;

    const updateFields = [];
    const updateValues = [];

    if (fecha !== undefined) { updateFields.push('fecha = ?'); updateValues.push(fecha); }
    if (pagador_id !== undefined) { updateFields.push('pagador_id = ?'); updateValues.push(pagador_id); }
    if (receptor_id !== undefined) { updateFields.push('receptor_id = ?'); updateValues.push(receptor_id); }
    if (importe !== undefined) { updateFields.push('importe = ?'); updateValues.push(importe); }
    if (concepto !== undefined) { updateFields.push('concepto = ?'); updateValues.push(concepto); }
    if (metodo_pago !== undefined) { updateFields.push('metodo_pago = ?'); updateValues.push(metodo_pago); }
    if (moneda !== undefined) { updateFields.push('moneda = ?'); updateValues.push(moneda); }
    if (comprobante !== undefined) { updateFields.push('comprobante = ?'); updateValues.push(comprobante); }

    updateValues.push(liquidacionId);

    await runQuery(
      `UPDATE liquidaciones SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    res.json({ message: 'Liquidación actualizada correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Eliminar liquidación
app.delete('/api/liquidaciones/:id', async (req, res) => {
  const liquidacionId = req.params.id;

  try {
    // Obtener info de la liquidación para borrar el comprobante
    const liquidacion = await getQuery('SELECT * FROM liquidaciones WHERE id = ?', [liquidacionId]);

    if (!liquidacion) {
      return res.status(404).json({ error: 'Liquidación no encontrada' });
    }

    // Eliminar archivo de comprobante si existe
    if (liquidacion.comprobante) {
      const fs = require('fs');
      const filePath = path.join(__dirname, liquidacion.comprobante);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await runQuery('DELETE FROM liquidaciones WHERE id = ?', [liquidacionId]);

    res.json({ message: 'Liquidación eliminada correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- ESTADÍSTICAS ---
app.get('/api/estadisticas', async (req, res) => {
  try {
    const moneda = req.query.moneda || 'EUR'; // Por defecto EUR
    const periodo = req.query.periodo || 'total'; // 'total' o 'mes'
    const stats = {};

    // Construir la condición de fecha según el periodo
    const condicionFecha = periodo === 'mes'
      ? "AND strftime('%Y-%m', g.fecha) = strftime('%Y-%m', 'now')"
      : '';

    // Total general para la moneda específica
    const queryTotal = periodo === 'mes'
      ? `SELECT SUM(total) as total FROM gastos WHERE liquidado = 0 AND moneda = ? AND strftime('%Y-%m', fecha) = strftime('%Y-%m', 'now')`
      : 'SELECT SUM(total) as total FROM gastos WHERE liquidado = 0 AND moneda = ?';

    stats.total = await getQuery(queryTotal, [moneda]);
    stats.moneda = moneda;
    stats.periodo = periodo;

    // Por categoría (agrupando por categoría principal de los items)
    stats.porCategoria = await allQuery(`
      SELECT
        COALESCE(cp.nombre, c.nombre) as nombre,
        COALESCE(cp.color, c.color) as color,
        COALESCE(cp.icono, c.icono) as icono,
        COALESCE(cp.id, c.id) as id,
        COUNT(DISTINCT i.id) as cantidad,
        SUM(i.importe) as total
      FROM items_gasto i
      JOIN gastos g ON i.gasto_id = g.id AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
      LEFT JOIN categorias c ON i.categoria_id = c.id
      LEFT JOIN categorias cp ON c.padre_id = cp.id
      WHERE i.categoria_id IS NOT NULL
      GROUP BY COALESCE(cp.id, c.id), COALESCE(cp.nombre, c.nombre), COALESCE(cp.color, c.color), COALESCE(cp.icono, c.icono)
      HAVING total > 0
      ORDER BY total DESC
    `, [moneda]);

    // Por usuario (filtrado por moneda y periodo)
    const queryUsuario = periodo === 'mes'
      ? `SELECT
          u.nombre,
          u.color,
          COUNT(g.id) as cantidad_pagos,
          SUM(g.total) as total_pagado
        FROM usuarios u
        LEFT JOIN gastos g ON g.pagador_id = u.id AND g.liquidado = 0 AND g.moneda = ? AND strftime('%Y-%m', g.fecha) = strftime('%Y-%m', 'now')
        WHERE u.activo = 1
        GROUP BY u.id, u.nombre, u.color`
      : `SELECT
          u.nombre,
          u.color,
          COUNT(g.id) as cantidad_pagos,
          SUM(g.total) as total_pagado
        FROM usuarios u
        LEFT JOIN gastos g ON g.pagador_id = u.id AND g.liquidado = 0 AND g.moneda = ?
        WHERE u.activo = 1
        GROUP BY u.id, u.nombre, u.color`;

    stats.porUsuario = await allQuery(queryUsuario, [moneda]);

    // Últimos 30 días (filtrado por moneda)
    stats.ultimos30Dias = await allQuery(`
      SELECT
        DATE(fecha) as dia,
        SUM(total) as total
      FROM gastos
      WHERE fecha >= date('now', '-30 days') AND liquidado = 0 AND moneda = ?
      GROUP BY DATE(fecha)
      ORDER BY dia
    `, [moneda]);

    // Gastos del mes actual (filtrado por moneda)
    stats.mesActual = await allQuery(`
      SELECT
        DATE(fecha) as dia,
        SUM(total) as total
      FROM gastos
      WHERE strftime('%Y-%m', fecha) = strftime('%Y-%m', 'now') AND liquidado = 0 AND moneda = ?
      GROUP BY DATE(fecha)
      ORDER BY dia
    `, [moneda]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Estadísticas detalladas por subcategorías de una categoría principal
app.get('/api/estadisticas/categoria/:id', async (req, res) => {
  try {
    const categoriaId = req.params.id;
    const moneda = req.query.moneda || 'EUR';
    const periodo = req.query.periodo || 'total';

    // Obtener info de la categoría principal
    const categoria = await getQuery('SELECT * FROM categorias WHERE id = ?', [categoriaId]);
    if (!categoria) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    // Construir la condición de fecha según el periodo
    const condicionFecha = periodo === 'mes'
      ? "AND strftime('%Y-%m', g.fecha) = strftime('%Y-%m', 'now')"
      : '';

    // Total de esta categoría (filtrado por moneda y periodo)
    const total = await getQuery(`
      SELECT SUM(i.importe) as total
      FROM items_gasto i
      JOIN gastos g ON i.gasto_id = g.id AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
      LEFT JOIN categorias c ON i.categoria_id = c.id
      WHERE (c.id = ? OR c.padre_id = ?)
    `, [moneda, categoriaId, categoriaId]);

    // Subcategorías con sus totales (filtrado por moneda y periodo)
    const subcategorias = await allQuery(`
      SELECT
        c.id,
        c.nombre,
        c.color,
        c.icono,
        COUNT(DISTINCT i.id) as cantidad,
        SUM(i.importe) as total
      FROM categorias c
      LEFT JOIN items_gasto i ON i.categoria_id = c.id
      LEFT JOIN gastos g ON i.gasto_id = g.id AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
      WHERE c.padre_id = ?
      GROUP BY c.id, c.nombre, c.color, c.icono
      HAVING total > 0
      ORDER BY total DESC
    `, [moneda, categoriaId]);

    // Si la categoría no tiene subcategorías, devolver la misma categoría
    const resultado = {
      categoria,
      total: total.total || 0,
      subcategorias: subcategorias.length > 0 ? subcategorias : [{
        id: categoria.id,
        nombre: categoria.nombre,
        color: categoria.color,
        icono: categoria.icono,
        cantidad: 0,
        total: total.total || 0
      }]
    };

    res.json(resultado);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Estadísticas personales de un usuario (solo lo que consumió, no lo que pagó)
app.get('/api/estadisticas/personal/:usuarioId', async (req, res) => {
  try {
    const usuarioId = req.params.usuarioId;
    const moneda = req.query.moneda || 'EUR';
    const periodo = req.query.periodo || 'total';

    // Verificar que el usuario existe
    const usuario = await getQuery('SELECT * FROM usuarios WHERE id = ?', [usuarioId]);
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const stats = {};

    // Construir la condición de fecha según el periodo
    const condicionFecha = periodo === 'mes'
      ? "AND strftime('%Y-%m', g.fecha) = strftime('%Y-%m', 'now')"
      : '';

    // Total consumido por el usuario (su parte proporcional en cada item, filtrado por moneda y periodo)
    stats.total = await getQuery(`
      SELECT SUM(pi.importe_calculado) as total
      FROM participantes_item pi
      JOIN items_gasto i ON pi.item_id = i.id
      JOIN gastos g ON i.gasto_id = g.id
      WHERE pi.usuario_id = ? AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
    `, [usuarioId, moneda]);
    stats.moneda = moneda;
    stats.periodo = periodo;

    // Por categoría (agrupando por categoría principal de los items en los que participó, filtrado por moneda y periodo)
    stats.porCategoria = await allQuery(`
      SELECT
        COALESCE(cp.nombre, c.nombre) as nombre,
        COALESCE(cp.color, c.color) as color,
        COALESCE(cp.icono, c.icono) as icono,
        COALESCE(cp.id, c.id) as id,
        COUNT(DISTINCT i.id) as cantidad,
        SUM(pi.importe_calculado) as total
      FROM participantes_item pi
      JOIN items_gasto i ON pi.item_id = i.id
      JOIN gastos g ON i.gasto_id = g.id AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
      LEFT JOIN categorias c ON i.categoria_id = c.id
      LEFT JOIN categorias cp ON c.padre_id = cp.id
      WHERE pi.usuario_id = ? AND i.categoria_id IS NOT NULL
      GROUP BY COALESCE(cp.id, c.id), COALESCE(cp.nombre, c.nombre), COALESCE(cp.color, c.color), COALESCE(cp.icono, c.icono)
      HAVING total > 0
      ORDER BY total DESC
    `, [moneda, usuarioId]);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Estadísticas personales detalladas por subcategorías de una categoría principal
app.get('/api/estadisticas/personal/:usuarioId/categoria/:categoriaId', async (req, res) => {
  try {
    const { usuarioId, categoriaId } = req.params;
    const moneda = req.query.moneda || 'EUR';
    const periodo = req.query.periodo || 'total';

    // Obtener info de la categoría principal
    const categoria = await getQuery('SELECT * FROM categorias WHERE id = ?', [categoriaId]);
    if (!categoria) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    // Construir la condición de fecha según el periodo
    const condicionFecha = periodo === 'mes'
      ? "AND strftime('%Y-%m', g.fecha) = strftime('%Y-%m', 'now')"
      : '';

    // Total de esta categoría para el usuario (filtrado por moneda y periodo)
    const total = await getQuery(`
      SELECT SUM(pi.importe_calculado) as total
      FROM participantes_item pi
      JOIN items_gasto i ON pi.item_id = i.id
      JOIN gastos g ON i.gasto_id = g.id AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
      LEFT JOIN categorias c ON i.categoria_id = c.id
      WHERE pi.usuario_id = ? AND (c.id = ? OR c.padre_id = ?)
    `, [moneda, usuarioId, categoriaId, categoriaId]);

    // Subcategorías con sus totales para el usuario (filtrado por moneda y periodo)
    const subcategorias = await allQuery(`
      SELECT
        c.id,
        c.nombre,
        c.color,
        c.icono,
        COUNT(DISTINCT i.id) as cantidad,
        SUM(pi.importe_calculado) as total
      FROM categorias c
      LEFT JOIN items_gasto i ON i.categoria_id = c.id
      LEFT JOIN gastos g ON i.gasto_id = g.id AND g.liquidado = 0 AND g.moneda = ? ${condicionFecha}
      LEFT JOIN participantes_item pi ON pi.item_id = i.id AND pi.usuario_id = ?
      WHERE c.padre_id = ?
      GROUP BY c.id, c.nombre, c.color, c.icono
      HAVING total > 0
      ORDER BY total DESC
    `, [moneda, usuarioId, categoriaId]);

    // Si la categoría no tiene subcategorías, devolver la misma categoría
    const resultado = {
      categoria,
      total: total.total || 0,
      subcategorias: subcategorias.length > 0 ? subcategorias : [{
        id: categoria.id,
        nombre: categoria.nombre,
        color: categoria.color,
        icono: categoria.icono,
        cantidad: 0,
        total: total.total || 0
      }]
    };

    res.json(resultado);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Función auxiliar para actualizar balances
async function actualizarBalances() {
  try {
    await runQuery('DELETE FROM balances');

    const usuarios = await allQuery('SELECT id FROM usuarios WHERE activo = 1');

    for (const usuario of usuarios) {
      const pagado = await getQuery(
        'SELECT COALESCE(SUM(total), 0) as total FROM gastos WHERE pagador_id = ? AND liquidado = 0',
        [usuario.id]
      );

      const debe = await getQuery(
        `SELECT COALESCE(SUM(pi.importe_calculado), 0) as total
         FROM participantes_item pi
         JOIN items_gasto i ON pi.item_id = i.id
         JOIN gastos g ON i.gasto_id = g.id
         WHERE pi.usuario_id = ? AND g.liquidado = 0`,
        [usuario.id]
      );

      // Liquidaciones recibidas (dinero que otros le pagaron a este usuario)
      // Esto REDUCE el balance positivo (te están pagando lo que te debían)
      const liquidacionesRecibidas = await getQuery(
        'SELECT COALESCE(SUM(importe), 0) as total FROM liquidaciones WHERE receptor_id = ?',
        [usuario.id]
      );

      // Liquidaciones pagadas (dinero que este usuario pagó a otros)
      // Esto MEJORA el balance negativo (estás pagando tu deuda)
      const liquidacionesPagadas = await getQuery(
        'SELECT COALESCE(SUM(importe), 0) as total FROM liquidaciones WHERE pagador_id = ?',
        [usuario.id]
      );

      // Balance = Pagado - Debe - Recibido + Pagado_en_liquidaciones
      const balance = pagado.total - debe.total - liquidacionesRecibidas.total + liquidacionesPagadas.total;

      await runQuery(
        'INSERT INTO balances (usuario_id, total_pagado, total_debe, balance) VALUES (?, ?, ?, ?)',
        [usuario.id, pagado.total, debe.total, balance]
      );
    }
  } catch (error) {
    console.error('Error actualizando balances:', error);
  }
}

// Servir archivos estáticos de uploads
app.use('/uploads', express.static(uploadDir));

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`✅ Backend corriendo en http://localhost:${PORT}`);
  console.log(`📊 Base de datos: ${dbPath}`);
  console.log(`📁 Uploads: ${uploadDir}`);
});

// Manejar cierre graceful
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Base de datos cerrada.');
    process.exit(0);
  });
});
