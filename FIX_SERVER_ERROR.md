# Fixing Internal Server Error (500)

The Internal Server Error is happening because **PostgreSQL and Redis are not running** on your system.

## Quick Fix

### 1. Start PostgreSQL
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# If not running, start it
sudo systemctl start postgresql

# On macOS
brew services start postgresql@15
```

### 2. Start Redis
```bash
# Check if Redis is running
redis-cli ping

# If not running, start it
sudo systemctl start redis-server

# On macOS
brew services start redis
```

### 3. Create the Database (First Time Only)
```bash
# Create the promptforge database
sudo -u postgres createdb promptforge_dev

# Or with password authentication
createdb -h localhost -U promptforge -d promptforge_dev
```


### 4. Verify Connections
```bash
# Test PostgreSQL
psql -h localhost -U promptforge -d promptforge_dev -c "SELECT 1"

# Test Redis
redis-cli ping
# Should respond: PONG
```

### 5. Start the API Server
```bash
cd apps/api
npm run dev
```

You should see:
```
✓ Database connection OK
✓ Redis connection OK
Server listening on port 3001
```

### 6. In Another Terminal, Start the Web App
```bash
cd apps/web
npm run dev
```

Then visit: http://localhost:3000

## Troubleshooting

### PostgreSQL Not Found
```bash
# Install PostgreSQL on Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# Install on macOS
brew install postgresql@15
```

### Redis Not Found
```bash
# Install Redis on Ubuntu/Debian
sudo apt install redis-server

# Install on macOS
brew install redis
```

### "Database does not exist"
```bash
sudo -u postgres createdb promptforge_dev
```

### "Connection refused"
Make sure both services are running:
```bash
# Check PostgreSQL
sudo systemctl status postgresql

# Check Redis
sudo systemctl status redis-server

# Or check if ports are in use
lsof -i :5432  # PostgreSQL
lsof -i :6379  # Redis
```

### Port Already in Use
If PostgreSQL (5432) or Redis (6379) are already running on different ports, update `.env`:
```
DATABASE_URL=postgresql://promptforge:password@localhost:5433/promptforge_dev
REDIS_URL=redis://localhost:6380
```

## What We Fixed

Added proper startup validation to the API server (`apps/api/src/index.ts`):
- ✅ Tests database connection before starting
- ✅ Tests Redis connection before starting  
- ✅ Global error handler for uncaught exceptions
- ✅ Clear error messages if services are unavailable
- ✅ Fixed parameterized SQL queries in health checks

These changes ensure you get helpful error messages instead of generic 500 errors.
