#!/bin/bash

echo "🚀 Iniciando Gastos Piso App..."
echo ""

# Colores
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Función para matar procesos al salir
cleanup() {
    echo ""
    echo "👋 Deteniendo servicios..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit
}

# Función para verificar si un puerto está en uso
check_port() {
    lsof -i :$1 > /dev/null 2>&1
    return $?
}

# Verificar si el puerto 5000 está en uso
if check_port 5000; then
    echo -e "${YELLOW}⚠️  El puerto 5000 ya está en uso${NC}"
    echo "Intentando detener el proceso..."
    lsof -ti:5000 | xargs kill -9 2>/dev/null
    sleep 2
fi

# Verificar si el puerto 3000 está en uso
if check_port 3000; then
    echo -e "${YELLOW}⚠️  El puerto 3000 ya está en uso${NC}"
    echo "Intentando detener el proceso..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null
    sleep 2
fi

# Configurar el trap para limpiar al salir
trap cleanup EXIT INT TERM

# Obtener el directorio actual
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Iniciar backend
echo -e "${BLUE}Iniciando Backend en http://localhost:5000${NC}"
cd "$SCRIPT_DIR/backend" && npm run dev &
BACKEND_PID=$!

# Esperar un poco para que el backend inicie
sleep 3

# Iniciar frontend
echo -e "${BLUE}Iniciando Frontend en http://localhost:3000${NC}"
cd "$SCRIPT_DIR/frontend" && npm run dev &
FRONTEND_PID=$!

echo ""
echo -e "${GREEN}✅ Aplicación iniciada correctamente!${NC}"
echo ""
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend:  http://localhost:5000"
echo ""
echo "Presiona Ctrl+C para detener todos los servicios"
echo ""

# Mantener el script corriendo
wait
