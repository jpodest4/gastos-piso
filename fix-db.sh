#!/bin/bash

echo "🔧 Solucionando problema de base de datos..."
echo ""

# Crear directorio de base de datos si no existe
if [ ! -d "database" ]; then
    mkdir -p database
    echo "✓ Directorio 'database' creado"
fi

# Asegurar permisos correctos
chmod 755 database
echo "✓ Permisos actualizados"

# Reinicializar la base de datos
cd backend
npm run init-db

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ ¡Problema solucionado!"
    echo ""
    echo "Ahora puedes ejecutar ./start.sh para iniciar la aplicación"
else
    echo ""
    echo "❌ Hubo un error. Por favor, intenta:"
    echo "  1. mkdir -p database"
    echo "  2. cd backend && npm run init-db"
fi
