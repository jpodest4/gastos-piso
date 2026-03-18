const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Asegurar que el directorio de la base de datos existe
const dbDir = path.join(__dirname, '../database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Crear o abrir la base de datos
const dbPath = path.join(dbDir, 'gastos.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  // Tabla de usuarios/integrantes del piso
  db.run(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL UNIQUE,
      email TEXT,
      color TEXT DEFAULT '#3B82F6',
      activo BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabla de categorías
  db.run(`
    CREATE TABLE IF NOT EXISTS categorias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL UNIQUE,
      color TEXT DEFAULT '#6B7280',
      icono TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabla principal de gastos
  db.run(`
    CREATE TABLE IF NOT EXISTS gastos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha DATE NOT NULL,
      concepto TEXT NOT NULL,
      lugar TEXT,
      total DECIMAL(10, 2) NOT NULL,
      categoria_id INTEGER,
      pagador_id INTEGER NOT NULL,
      metodo_pago TEXT CHECK(metodo_pago IN ('efectivo', 'tarjeta', 'transferencia', 'bizum')),
      notas TEXT,
      ticket_foto TEXT,
      liquidado BOOLEAN DEFAULT 0,
      moneda TEXT DEFAULT 'EUR',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (categoria_id) REFERENCES categorias(id),
      FOREIGN KEY (pagador_id) REFERENCIAS usuarios(id)
    )
  `);

  // Tabla de items/desglose de cada gasto
  db.run(`
    CREATE TABLE IF NOT EXISTS items_gasto (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gasto_id INTEGER NOT NULL,
      concepto TEXT NOT NULL,
      importe DECIMAL(10, 2) NOT NULL,
      categoria_id INTEGER,
      notas TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (gasto_id) REFERENCES gastos(id) ON DELETE CASCADE,
      FOREIGN KEY (categoria_id) REFERENCES categorias(id)
    )
  `);

  // Tabla de participantes por item
  db.run(`
    CREATE TABLE IF NOT EXISTS participantes_item (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      porcentaje DECIMAL(5, 2) DEFAULT 100,
      importe_calculado DECIMAL(10, 2),
      FOREIGN KEY (item_id) REFERENCES items_gasto(id) ON DELETE CASCADE,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
      UNIQUE(item_id, usuario_id)
    )
  `);

  // Tabla de liquidaciones/pagos entre usuarios
  db.run(`
    CREATE TABLE IF NOT EXISTS liquidaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha DATE NOT NULL,
      pagador_id INTEGER NOT NULL,
      receptor_id INTEGER NOT NULL,
      importe DECIMAL(10, 2) NOT NULL,
      concepto TEXT,
      metodo_pago TEXT,
      confirmado BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (pagador_id) REFERENCES usuarios(id),
      FOREIGN KEY (receptor_id) REFERENCES usuarios(id)
    )
  `);

  // Tabla de balances calculados (para optimizar consultas)
  db.run(`
    CREATE TABLE IF NOT EXISTS balances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      total_pagado DECIMAL(10, 2) DEFAULT 0,
      total_debe DECIMAL(10, 2) DEFAULT 0,
      balance DECIMAL(10, 2) DEFAULT 0,
      ultima_actualizacion DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    )
  `);

  // Insertar datos iniciales
  
  // Usuarios de ejemplo
  const usuarios = [
    ['Juan', 'juan@email.com', '#3B82F6'],
    ['Mati', 'mati@email.com', '#10B981'],
    ['Joaco', 'joaco@email.com', '#F59E0B']
  ];

  usuarios.forEach(([nombre, email, color]) => {
    db.run(`INSERT OR IGNORE INTO usuarios (nombre, email, color) VALUES (?, ?, ?)`, 
      [nombre, email, color]);
  });

  // Categorías predeterminadas
  const categorias = [
    ['Supermercado', '#10B981', '🛒'],
    ['Alquiler', '#EF4444', '🏠'],
    ['Servicios', '#3B82F6', '💡'],
    ['Limpieza', '#8B5CF6', '🧹'],
    ['Comida a domicilio', '#F59E0B', '🍕'],
    ['Transporte', '#6B7280', '🚇'],
    ['Ocio', '#EC4899', '🎉'],
    ['Farmacia', '#14B8A6', '💊'],
    ['Otros', '#6B7280', '📦']
  ];

  categorias.forEach(([nombre, color, icono]) => {
    db.run(`INSERT OR IGNORE INTO categorias (nombre, color, icono) VALUES (?, ?, ?)`, 
      [nombre, color, icono]);
  });

  // Crear vistas útiles
  
  // Vista de resumen de gastos con información completa
  db.run(`
    CREATE VIEW IF NOT EXISTS vista_gastos_completos AS
    SELECT
      g.id,
      g.fecha,
      g.concepto,
      g.lugar,
      g.total,
      g.categoria_id,
      g.metodo_pago,
      g.notas,
      g.ticket_foto,
      g.liquidado,
      g.moneda,
      c.nombre as categoria,
      c.color as categoria_color,
      c.icono as categoria_icono,
      u.nombre as pagador,
      u.color as pagador_color
    FROM gastos g
    LEFT JOIN categorias c ON g.categoria_id = c.id
    LEFT JOIN usuarios u ON g.pagador_id = u.id
    ORDER BY g.fecha DESC, g.id DESC
  `);

  // Vista de items con participantes
  db.run(`
    CREATE VIEW IF NOT EXISTS vista_items_participantes AS
    SELECT 
      i.id as item_id,
      i.gasto_id,
      i.concepto as item_concepto,
      i.importe as item_importe,
      u.id as usuario_id,
      u.nombre as usuario_nombre,
      p.porcentaje,
      p.importe_calculado
    FROM items_gasto i
    LEFT JOIN participantes_item p ON i.id = p.item_id
    LEFT JOIN usuarios u ON p.usuario_id = u.id
  `);

  console.log('✅ Base de datos inicializada correctamente');
  console.log('📁 Ubicación: ' + dbPath);
});

db.close();
