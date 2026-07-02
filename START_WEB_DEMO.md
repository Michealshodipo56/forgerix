# Quick Start - Web Demo Mode

Since we have some dependency issues with the full backend setup, here's how to view the frontend web application:

## Option 1: Frontend-Only Demo (Recommended)

```bash
cd apps/web
npm run dev
```

This will start the web application at `http://localhost:3000` in demo mode. The frontend is fully functional but will use mock data for demonstrations.

## Option 2: Full Setup (Requires Services)

If you want the full experience with backend API and database:

### 1. Install and Start Redis
```bash
# On Ubuntu/Debian:
sudo apt update
sudo apt install redis-server
sudo systemctl start redis-server

# On macOS with Homebrew:
brew install redis
brew services start redis

# On Windows:
# Download and install Redis from https://redis.io/docs/getting-started/installation/install-redis-on-windows/
```

### 2. Setup PostgreSQL
```bash
# On Ubuntu/Debian:
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# On macOS with Homebrew:
brew install postgresql
brew services start postgresql

# On Windows:
# Download and install PostgreSQL from https://www.postgresql.org/download/windows/
```

### 3. Create Database
```bash
sudo -u postgres createdb promptforge
```

### 4. Setup Environment Variables
Create `.env` file in `apps/api/`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/promptforge"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key"
OPENAI_API_KEY="your-openai-key" 
ANTHROPIC_API_KEY="your-anthropic-key"
```

### 5. Start Backend API
```bash
cd apps/api
npm run dev
```

### 6. Start Frontend
```bash
cd apps/web  
npm run dev
```

## What You'll See

### Homepage Features
- Landing page with feature overview
- Authentication system (login/register)
- Project creation and management
- Real-time generation dashboard

### Key Pages to Explore
- `/` - Landing page
- `/login` - Authentication
- `/dashboard` - Project management  
- `/projects/new` - Create new project
- `/templates` - Template library
- `/analytics` - Usage analytics
- `/settings` - User preferences
- `/ai-config` - AI provider configuration
- `/integrations` - External integrations

### Demo Features
- Global search (Cmd+K / Ctrl+K)
- Project generation simulation
- Document viewer and editor
- Export functionality
- Team collaboration interface
- Analytics dashboard
- Template browsing

## Troubleshooting

### If npm install fails:
```bash
rm -rf node_modules package-lock.json
npm install
```

### If ports are in use:
- Web app uses port 3000
- API uses port 3001
- Change ports in package.json if needed

### If build fails:
```bash
npm run build
```
Should complete without errors.

## Next Steps

1. **Start with Frontend Demo**: Use Option 1 for immediate web viewing
2. **Add Backend Later**: Set up services when you want full functionality
3. **Configure AI**: Add your API keys for actual AI generation
4. **Deploy**: Use Docker or cloud platforms for production deployment

The web application is production-ready and showcases all the implemented features!