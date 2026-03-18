const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database/gastos.db');
const db = new sqlite3.Database(dbPath);

console.log('🔄 Iniciando migración de categorías...\n');

db.serialize(() => {
  // 1. Agregar columna padre_id a la tabla categorías si no existe
  db.run(`
    ALTER TABLE categorias ADD COLUMN padre_id INTEGER REFERENCES categorias(id)
  `, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('❌ Error agregando columna padre_id:', err);
    } else {
      console.log('✅ Columna padre_id agregada/verificada');
    }
  });

  // 2. Esperar un momento para que se aplique el cambio
  setTimeout(() => {
    // 3. Limpiar categorías antiguas (excepto las que ya tienen gastos asociados)
    db.run(`DELETE FROM categorias WHERE nombre IN ('Limpieza')`, (err) => {
      if (err) {
        console.error('❌ Error eliminando categorías antiguas:', err);
      } else {
        console.log('✅ Categorías antiguas eliminadas');
      }
    });

    // 4. Definir nueva estructura de categorías
    const nuevasCategorias = [
      // Categoría principal: Supermercado
      { nombre: 'Supermercado', color: '#10B981', icono: '🛒', padre_id: null },
      { nombre: 'Carnes', color: '#10B981', icono: '🥩', padre: 'Supermercado' },
      { nombre: 'Limpieza', color: '#10B981', icono: '🧹', padre: 'Supermercado' },
      { nombre: 'Frutas', color: '#10B981', icono: '🍎', padre: 'Supermercado' },
      { nombre: 'Verduras', color: '#10B981', icono: '🥬', padre: 'Supermercado' },
      { nombre: 'Lácteos', color: '#10B981', icono: '🥛', padre: 'Supermercado' },
      { nombre: 'Panadería', color: '#10B981', icono: '🥖', padre: 'Supermercado' },
      { nombre: 'Bebidas', color: '#10B981', icono: '🥤', padre: 'Supermercado' },
      { nombre: 'Snacks', color: '#10B981', icono: '🍿', padre: 'Supermercado' },

      // Categoría principal: Ocio
      { nombre: 'Ocio', color: '#EC4899', icono: '🎉', padre_id: null },
      { nombre: 'Salidas/Fiesta', color: '#EC4899', icono: '🍻', padre: 'Ocio' },
      { nombre: 'Entradas', color: '#EC4899', icono: '🎫', padre: 'Ocio' },
      { nombre: 'Museo', color: '#EC4899', icono: '🏛️', padre: 'Ocio' },
      { nombre: 'Paseos', color: '#EC4899', icono: '🚶', padre: 'Ocio' },

      // Categoría principal: Transporte
      { nombre: 'Transporte', color: '#6B7280', icono: '🚇', padre_id: null },
      { nombre: 'Bus', color: '#6B7280', icono: '🚌', padre: 'Transporte' },
      { nombre: 'Taxi/Uber/Cabify', color: '#6B7280', icono: '🚕', padre: 'Transporte' },
      { nombre: 'Gasolina', color: '#6B7280', icono: '⛽', padre: 'Transporte' },

      // Categoría principal: Comida (salidas a comer y delivery)
      { nombre: 'Comida', color: '#F59E0B', icono: '🍽️', padre_id: null },
      { nombre: 'Salidas a comer', color: '#F59E0B', icono: '🍽️', padre: 'Comida' },
      { nombre: 'Comida a domicilio', color: '#F59E0B', icono: '🍕', padre: 'Comida' },

      // Categoría principal: Servicios
      { nombre: 'Servicios', color: '#3B82F6', icono: '💡', padre_id: null },
      { nombre: 'Luz', color: '#3B82F6', icono: '💡', padre: 'Servicios' },
      { nombre: 'Agua', color: '#3B82F6', icono: '💧', padre: 'Servicios' },
      { nombre: 'Gas', color: '#3B82F6', icono: '🔥', padre: 'Servicios' },
      { nombre: 'Internet', color: '#3B82F6', icono: '📡', padre: 'Servicios' },

      // Categoría principal: Compras personales
      { nombre: 'Compras personales', color: '#8B5CF6', icono: '🛍️', padre_id: null },
      { nombre: 'Ropa', color: '#8B5CF6', icono: '👕', padre: 'Compras personales' },
      { nombre: 'Perfumes', color: '#8B5CF6', icono: '🧴', padre: 'Compras personales' },
      { nombre: 'Calzado', color: '#8B5CF6', icono: '👟', padre: 'Compras personales' },

      // Categorías independientes (sin subcategorías)
      { nombre: 'Alquiler', color: '#EF4444', icono: '🏠', padre_id: null },
      { nombre: 'Farmacia', color: '#14B8A6', icono: '💊', padre_id: null },
      { nombre: 'Gimnasio', color: '#F97316', icono: '💪🏻', padre_id: null },
      { nombre: 'Otros', color: '#6B7280', icono: '📦', padre_id: null }
    ];

    // 5. Insertar/actualizar categorías
    let insertadas = 0;
    let errores = 0;

    const insertarCategoria = (cat, callback) => {
      if (cat.padre) {
        // Es una subcategoría, necesitamos obtener el ID del padre
        db.get(`SELECT id FROM categorias WHERE nombre = ? AND padre_id IS NULL`, [cat.padre], (err, row) => {
          if (err) {
            console.error(`❌ Error buscando padre ${cat.padre}:`, err);
            errores++;
            callback();
            return;
          }

          if (!row) {
            console.error(`❌ Categoría padre ${cat.padre} no encontrada para ${cat.nombre}`);
            errores++;
            callback();
            return;
          }

          db.run(`
            INSERT OR IGNORE INTO categorias (nombre, color, icono, padre_id)
            VALUES (?, ?, ?, ?)
          `, [cat.nombre, cat.color, cat.icono, row.id], (err) => {
            if (err) {
              console.error(`❌ Error insertando ${cat.nombre}:`, err);
              errores++;
            } else {
              insertadas++;
            }
            callback();
          });
        });
      } else {
        // Es una categoría principal
        db.run(`
          INSERT OR REPLACE INTO categorias (nombre, color, icono, padre_id)
          VALUES (?, ?, ?, ?)
        `, [cat.nombre, cat.color, cat.icono, cat.padre_id], (err) => {
          if (err) {
            console.error(`❌ Error insertando ${cat.nombre}:`, err);
            errores++;
          } else {
            insertadas++;
          }
          callback();
        });
      }
    };

    // Procesar categorías principales primero
    const principales = nuevasCategorias.filter(c => !c.padre);
    const subcategorias = nuevasCategorias.filter(c => c.padre);

    let index = 0;
    const procesarSiguiente = () => {
      if (index < principales.length) {
        insertarCategoria(principales[index], () => {
          index++;
          procesarSiguiente();
        });
      } else if (index - principales.length < subcategorias.length) {
        const subIndex = index - principales.length;
        insertarCategoria(subcategorias[subIndex], () => {
          index++;
          procesarSiguiente();
        });
      } else {
        // Finalizar
        console.log(`\n✅ Migración completada:`);
        console.log(`   - ${insertadas} categorías insertadas/actualizadas`);
        if (errores > 0) {
          console.log(`   - ${errores} errores encontrados`);
        }

        // Mostrar estructura final
        db.all(`
          SELECT c.id, c.nombre, c.icono, c.padre_id, p.nombre as padre_nombre
          FROM categorias c
          LEFT JOIN categorias p ON c.padre_id = p.id
          ORDER BY COALESCE(c.padre_id, c.id), c.padre_id IS NULL DESC, c.nombre
        `, (err, rows) => {
          if (!err) {
            console.log('\n📋 Estructura de categorías:');
            let currentPadre = null;
            rows.forEach(row => {
              if (!row.padre_id) {
                console.log(`\n${row.icono} ${row.nombre} (ID: ${row.id})`);
                currentPadre = row.id;
              } else {
                console.log(`  └─ ${row.icono} ${row.nombre} (ID: ${row.id})`);
              }
            });
          }
          db.close();
        });
      }
    };

    procesarSiguiente();
  }, 100);
});
