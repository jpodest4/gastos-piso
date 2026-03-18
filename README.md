# 💰 Gastos Piso - Control de Gastos Compartidos

Sistema completo para gestionar gastos compartidos en un piso de estudiantes, con desglose detallado de items y división personalizada de gastos.

## 🌟 Características Principales

- **Desglose detallado de tickets**: Divide cada compra en items individuales con participantes específicos
- **División flexible**: Cada item puede tener diferentes participantes (ej: productos personales vs compartidos)
- **Balance automático**: Calcula quién debe a quién en tiempo real
- **Estadísticas visuales**: Gráficos y resúmenes de gastos por categoría y persona
- **Gestión de tickets**: Sube fotos de los tickets como comprobantes
- **Liquidación inteligente**: Sugiere los pagos mínimos para equilibrar las cuentas

## 🚀 Instalación Rápida

### Requisitos previos
- Node.js 18+ (verificar con `node --version`)
- npm 9+ (verificar con `npm --version`)

### Pasos de instalación

1. **Clonar o descargar el proyecto**
```bash
cd gastos-piso
```

2. **Ejecutar el instalador**
```bash
./install.sh
```

3. **Iniciar la aplicación**
```bash
./start.sh
```

La aplicación estará disponible en:
- 📱 **Frontend**: http://localhost:3000
- 🔧 **Backend API**: http://localhost:5001

## 💻 Instalación Manual (si prefieres)

### Backend
```bash
cd backend
npm install
npm run init-db   # Inicializa la base de datos
npm run dev       # Inicia el servidor
```

### Frontend
```bash
cd frontend
npm install
npm run dev       # Inicia la aplicación React
```

## 📱 Cómo Usar

### 1. Agregar un gasto con desglose

1. Ve a "Nuevo Gasto"
2. Completa la información general (fecha, lugar, quién pagó)
3. **Desglose de items** (lo más importante):
   - Agrega cada concepto por separado
   - Especifica el importe de cada item
   - Selecciona qué personas participan en cada item
   - Ejemplo: En una compra de €46.05:
     - Productos limpieza (€29.87) - Todos
     - Cereales Juan (€4.63) - Solo Juan
     - Yogures Mati (€8.07) - Solo Mati
     - Bebidas Joaco (€3.48) - Solo Joaco

### 2. Ver balances
- La sección "Balances" muestra quién ha pagado más y quién debe dinero
- Las "Liquidaciones Sugeridas" te dicen exactamente quién debe pagar a quién

### 3. Estadísticas
- Ve en qué se gasta más dinero
- Analiza gastos por categoría
- Revisa el historial de gastos

## 🗂️ Estructura del Proyecto

```
gastos-piso/
├── backend/
│   ├── server.js           # API REST con Express
│   ├── init-db.js          # Script de inicialización de BD
│   ├── uploads/            # Carpeta para tickets
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/          # Páginas de la aplicación
│   │   │   ├── Dashboard.jsx
│   │   │   ├── NuevoGasto.jsx   # ⭐ Desglose de items
│   │   │   ├── ListaGastos.jsx
│   │   │   ├── Balances.jsx
│   │   │   └── Estadisticas.jsx
│   │   ├── components/     # Componentes reutilizables
│   │   └── App.jsx         # Componente principal
│   └── package.json
├── database/
│   └── gastos.db          # Base de datos SQLite
├── install.sh             # Script de instalación
├── start.sh              # Script de inicio
└── README.md
```

## 🗄️ Esquema de Base de Datos

### Tablas principales:
- **usuarios**: Integrantes del piso
- **gastos**: Información general de cada gasto
- **items_gasto**: Desglose de cada gasto en items
- **participantes_item**: Quién participa en cada item
- **categorias**: Categorías de gastos
- **liquidaciones**: Registro de pagos entre usuarios
- **balances**: Balances calculados

## 🔧 Tecnologías Utilizadas

### Backend
- **Node.js** + **Express**: API REST
- **SQLite3**: Base de datos local
- **Multer**: Gestión de archivos (tickets)
- **CORS**: Comunicación con frontend

### Frontend
- **React 18**: Interfaz de usuario
- **Vite**: Build tool ultrarrápido
- **Tailwind CSS**: Estilos modernos
- **React Router**: Navegación SPA
- **Axios**: Peticiones HTTP
- **Recharts**: Gráficos (próximamente)
- **Lucide React**: Iconos

## 📊 Personalización

### Cambiar usuarios predeterminados
Edita `backend/init-db.js` y modifica:
```javascript
const usuarios = [
  ['Juan', 'juan@email.com', '#3B82F6'],
  ['Mati', 'mati@email.com', '#10B981'],
  ['Joaco', 'joaco@email.com', '#F59E0B']
];
```

### Agregar categorías
En el mismo archivo, modifica:
```javascript
const categorias = [
  ['Supermercado', '#10B981', '🛒'],
  ['Alquiler', '#EF4444', '🏠'],
  // Agrega más aquí
];
```

## 🚧 Próximas Mejoras (Roadmap)

### Fase 2
- [ ] Gráficos interactivos con Recharts
- [ ] Filtros avanzados en lista de gastos
- [ ] Edición de gastos existentes
- [ ] Exportar a Excel

### Fase 3
- [ ] OCR para escanear tickets automáticamente
- [ ] PWA para usar como app móvil
- [ ] Notificaciones de deudas pendientes
- [ ] Historial de liquidaciones

## 🐛 Solución de Problemas

### El backend no se conecta
- Verifica que el puerto 5001 esté libre
- Comprueba que la base de datos existe en `database/gastos.db`

### El frontend no carga
- Verifica que el puerto 3000 esté libre
- Asegúrate de que el backend esté corriendo

### Error al instalar dependencias
- Actualiza Node.js a la versión más reciente
- Limpia la caché de npm: `npm cache clean --force`

## 📝 Notas para el Desarrollo

- La base de datos es SQLite (archivo local), perfecta para uso personal
- Los tickets se guardan en `backend/uploads/`
- El frontend usa Vite para desarrollo rápido con HMR
- Tailwind CSS está configurado para estilos rápidos

## 🤝 Contribuir

Si quieres mejorar el proyecto:
1. Haz un fork
2. Crea una rama para tu feature
3. Haz commit de tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📄 Licencia

Proyecto personal para uso educativo y práctico.

---

**Desarrollado con ❤️ para simplificar la vida en pisos compartidos**

*Especialmente útil para ese ticket del Carrefour donde cada uno compró sus cosas pero alguien pagó todo* 😉
