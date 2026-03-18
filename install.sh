#!/bin/bash

echo "🚀 Iniciando Gastos Piso App..."
echo ""

# Colores para la salida
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para verificar si un comando existe
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Verificar Node.js
if ! command_exists node; then
    echo -e "${RED}❌ Node.js no está instalado${NC}"
    echo "Por favor, instala Node.js desde: https://nodejs.org/"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node --version)${NC}"

# Verificar npm
if ! command_exists npm; then
    echo -e "${RED}❌ npm no está instalado${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm $(npm --version)${NC}"

echo ""
echo "📦 Instalando dependencias..."
echo ""

# Instalar dependencias del backend
echo -e "${YELLOW}Backend:${NC}"
cd backend
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}Error instalando dependencias del backend${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Dependencias del backend instaladas${NC}"

# Inicializar base de datos
echo ""
echo "🗄️  Inicializando base de datos..."
npm run init-db
if [ $? -ne 0 ]; then
    echo -e "${RED}Error inicializando la base de datos${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Base de datos inicializada${NC}"

# Instalar dependencias del frontend
echo ""
echo -e "${YELLOW}Frontend:${NC}"
cd ../frontend
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}Error instalando dependencias del frontend${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Dependencias del frontend instaladas${NC}"

echo ""
echo -e "${GREEN}✅ ¡Instalación completada con éxito!${NC}"
echo ""
echo "Para iniciar la aplicación, usa uno de estos comandos:"
echo ""
echo "  Opción 1 (recomendada):"
echo "    ./start.sh"
echo ""
echo "  Opción 2 (manual):"
echo "    Terminal 1: cd backend && npm run dev"
echo "    Terminal 2: cd frontend && npm run dev"
echo ""
echo "La aplicación estará disponible en:"
echo "  📱 Frontend: http://localhost:3000"
echo "  🔧 Backend:  http://localhost:5000"
