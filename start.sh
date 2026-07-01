#!/bin/bash

# PromptForge - Easy Start Script
# This script helps you get up and running quickly

set -e

echo "🚀 PromptForge - Quick Start"
echo "================================"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  No .env file found. Creating from .env.example...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✅ Created .env file${NC}"
    echo -e "${YELLOW}⚠️  Please edit .env and add your OPENAI_API_KEY${NC}"
    echo -e "${BLUE}   Run: nano .env${NC}"
    echo ""
    read -p "Press Enter after you've added your API key..."
fi

# Check if OPENAI_API_KEY is set
if grep -q "OPENAI_API_KEY=sk-placeholder" .env || grep -q "OPENAI_API_KEY=$" .env; then
    echo -e "${RED}❌ OPENAI_API_KEY not set in .env file${NC}"
    echo -e "${YELLOW}   Please edit .env and add your real OpenAI API key${NC}"
    echo -e "${BLUE}   Run: nano .env${NC}"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${BLUE}📦 Installing dependencies...${NC}"
    npm install
    echo -e "${GREEN}✅ Dependencies installed${NC}"
    echo ""
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running${NC}"
    echo -e "${YELLOW}   Please start Docker Desktop and try again${NC}"
    exit 1
fi

echo -e "${BLUE}🐳 Starting PostgreSQL and Redis with Docker...${NC}"
docker compose -f docker-compose.dev.yml up -d

# Wait for databases to be ready
echo -e "${BLUE}⏳ Waiting for databases to be ready...${NC}"
sleep 5

# Check if databases are healthy
if docker compose -f docker-compose.dev.yml ps | grep -q "healthy"; then
    echo -e "${GREEN}✅ Databases are ready${NC}"
else
    echo -e "${YELLOW}⏳ Databases still starting up... (this is normal)${NC}"
fi

echo ""
echo -e "${BLUE}🔧 Running database migrations...${NC}"
cd apps/api
npm run db:push || echo -e "${YELLOW}⚠️  Migrations may have already run${NC}"
cd ../..

echo ""
echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
echo -e "${BLUE}Now starting the development servers...${NC}"
echo ""
echo -e "${YELLOW}📝 Services:${NC}"
echo -e "   • PostgreSQL: ${GREEN}localhost:5432${NC}"
echo -e "   • Redis:      ${GREEN}localhost:6379${NC}"
echo -e "   • API:        ${GREEN}http://localhost:3001${NC}"
echo -e "   • Web:        ${GREEN}http://localhost:3000${NC}"
echo ""
echo -e "${YELLOW}📖 Quick Commands:${NC}"
echo -e "   • View logs:      ${BLUE}docker compose -f docker-compose.dev.yml logs -f${NC}"
echo -e "   • Stop databases: ${BLUE}docker compose -f docker-compose.dev.yml down${NC}"
echo -e "   • Restart:        ${BLUE}./start.sh${NC}"
echo ""

# Start development servers
echo -e "${BLUE}Starting development servers...${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}"
echo ""

# Run both dev servers
npm run dev
