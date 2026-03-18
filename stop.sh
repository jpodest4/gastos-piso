#!/bin/bash

echo "🛑 Deteniendo servicios de Gastos Piso..."
echo ""

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

# Función para detener procesos en un puerto
stop_port() {
    local port=$1
    local name=$2
    
    if lsof -i :$port > /dev/null 2>&1; then
        echo "Deteniendo $name en puerto $port..."
        lsof -ti:$port | xargs kill -9 2>/dev/null
        echo -e "${GREEN}✓ $name detenido${NC}"
    else
        echo "$name no está ejecutándose en puerto $port"
    fi
}

# Detener backend
stop_port 5000 "Backend"

# Detener frontend
stop_port 3000 "Frontend"

# También intentar matar procesos de node que puedan estar relacionados
pkill -f "gastos-piso" 2>/dev/null

echo ""
echo -e "${GREEN}✅ Todos los servicios han sido detenidos${NC}"
echo ""
echo "Ahora puedes ejecutar ./start.sh para iniciar la aplicación"
