const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database/gastos.db');
const db = new sqlite3.Database(dbPath);

console.log('🔄 Agregando categoría Viajes...\n');

db.serialize(() => {
  // Nueva categoría Viajes con sus subcategorías
  const categorias = [
    // Categoría principal: Viajes
    { nombre: 'Viajes', color: '#8B5CF6', icono: '✈️', padre_id: null },
    { nombre: 'Vuelos', color: '#8B5CF6', icono: '✈️', padre: 'Viajes' },
    { nombre: 'Tren', color: '#8B5CF6', icono: '🚆', padre: 'Viajes' },
    { nombre: 'Estadía', color: '#8B5CF6', icono: '🏨', padre: 'Viajes' }
  ];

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
            console.log(`✅ Subcategoría agregada: ${cat.icono} ${cat.nombre}`);
            insertadas++;
          }
          callback();
        });
      });
    } else {
      // Es una categoría principal
      db.run(`
        INSERT OR IGNORE INTO categorias (nombre, color, icono, padre_id)
        VALUES (?, ?, ?, ?)
      `, [cat.nombre, cat.color, cat.icono, cat.padre_id], (err) => {
        if (err) {
          console.error(`❌ Error insertando ${cat.nombre}:`, err);
          errores++;
        } else {
          console.log(`✅ Categoría principal agregada: ${cat.icono} ${cat.nombre}`);
          insertadas++;
        }
        callback();
      });
    }
  };

  // Procesar categorías principales primero
  const principales = categorias.filter(c => !c.padre);
  const subcategorias = categorias.filter(c => c.padre);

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
      console.log(`\n✅ Proceso completado:`);
      console.log(`   - ${insertadas} categorías agregadas`);
      if (errores > 0) {
        console.log(`   - ${errores} errores encontrados`);
      }

      // Mostrar categorías de Viajes
      db.all(`
        SELECT c.id, c.nombre, c.icono, c.padre_id, p.nombre as padre_nombre
        FROM categorias c
        LEFT JOIN categorias p ON c.padre_id = p.id
        WHERE c.nombre = 'Viajes' OR p.nombre = 'Viajes'
        ORDER BY c.padre_id IS NULL DESC, c.nombre
      `, (err, rows) => {
        if (!err && rows.length > 0) {
          console.log('\n📋 Categoría Viajes creada:');
          rows.forEach(row => {
            if (!row.padre_id) {
              console.log(`\n${row.icono} ${row.nombre} (ID: ${row.id})`);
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
});
