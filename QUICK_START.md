# PromptForge - Quick Start Guide

## Prerequisites

- Node.js >= 20.0.0
- npm >= 10.0.0
- PostgreSQL (for database)
- Redis (for caching/queues)
- OpenAI API Key (or Anthropic/OpenRouter)

---

## Option 1: Docker (Recommended - Easiest)

### Start Everything with Docker

```bash
# Start PostgreSQL + Redis + API + Web
npm run docker:dev
```

This will:
- Start PostgreSQL on port 5432
- Start Redis on port 6379
- Start API on port 3001
- Start Web on port 3000

**Access the app:** http://localhost:3000

### Stop Docker

```bash
npm run docker:down
```

---

## Option 2: Local Development (Manual)

### 1. Install Dependencies

```bash
# Install all workspace dependencies
npm install
```

### 2. Set Up Environment Variables

```bash
# Copy example env file
cp .env.example .env

# Edit .env and add your API key
nano .env  # or use your preferred editor
```

**Required variables:**
```env
# Add your real OpenAI API key
OPENAI_API_KEY=sk-your-actual-key-here

# Database (if running locally)
DATABASE_URL=postgresql://promptforge:password@localhost:5432/promptforge_dev

# Redis (if running locally)
REDIS_URL=redis://localhost:6379
```

### 3. Start PostgreSQL & Redis

**Option A: Using Docker Compose for just the databases**
```bash
docker compose -f docker-compose.dev.yml up postgres redis
```

**Option B: Using local installations**
```bash
# PostgreSQL
brew install postgresql  # macOS
# or
sudo apt-get install postgresql  # Linux

# Redis
brew install redis  # macOS
# or
sudo apt-get install redis  # Linux

# Start services
brew services start postgresql
brew services start redis
```

### 4. Create Database

```bash
# Connect to PostgreSQL
psql postgres

# Create database and user
CREATE DATABASE promptforge_dev;
CREATE USER promptforge WITH PASSWORD 'password';
GRANT ALL PRIVILEGES ON DATABASE promptforge_dev TO promptforge;
\q
```

### 5. Run Database Migrations

```bash
cd apps/api
npm run db:push  # or db:migrate if you have migrations set up
```

### 6. Start Development Servers

**In separate terminal windows:**

```bash
# Terminal 1: Start API (backend)
npm run dev:api
# API will run on http://localhost:3001

# Terminal 2: Start Web (frontend)
npm run dev:web
# Web will run on http://localhost:3000
```

---

## Testing the Generation Pipeline

### 1. Open the App

Navigate to: **http://localhost:3000**

### 2. Navigate to Projects

- Click "Projects" in the sidebar (or go to `/dashboard/projects`)
- Click on any existing project (or create a new one)

### 3. Start Generation

- Click the **"Generate Specification"** or **"Regenerate"** button
- You'll be redirected to `/dashboard/projects/[id]/generate`

### 4. Watch Live Progress

You should see:
- ✅ Real-time progress bar
- ✅ Agent status list with live updates
- ✅ Current agent being executed
- ✅ Token usage counter
- ✅ Completed agent checkmarks

### 5. View Execution Logs

- Click the **"Logs"** tab
- See detailed execution metrics:
  - Duration per agent
  - Token usage per agent
  - Retry counts
  - Error messages (if any)

### 6. View Generated Documents

Once generation completes:
```bash
# API endpoint to view documents
curl http://localhost:3001/api/v1/projects/[project-id]/documents

# View specific document
curl http://localhost:3001/api/v1/projects/[project-id]/documents/business_analysis/latest
```

---

## Troubleshooting

### Issue: "Database connection failed"

**Solution:**
```bash
# Check if PostgreSQL is running
pg_isready

# Check connection string in .env
DATABASE_URL=postgresql://promptforge:password@localhost:5432/promptforge_dev
```

### Issue: "Redis connection failed"

**Solution:**
```bash
# Check if Redis is running
redis-cli ping
# Should respond with "PONG"

# Check REDIS_URL in .env
REDIS_URL=redis://localhost:6379
```

### Issue: "OpenAI API error"

**Solution:**
```bash
# Verify your API key is set correctly
grep OPENAI_API_KEY .env

# Test your API key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### Issue: "Port already in use"

**Solution:**
```bash
# Kill process on port 3001 (API)
lsof -ti:3001 | xargs kill -9

# Kill process on port 3000 (Web)
lsof -ti:3000 | xargs kill -9
```

### Issue: "Module not found"

**Solution:**
```bash
# Clean install
npm run clean
npm install
```

---

## Testing Individual Agents

### Test Analyzer Agent

```bash
cd apps/api
npm test -- analyzer-agent.test.ts
```

### Test Business Analysis Agent

```bash
cd apps/api
npm test -- business-analysis-agent.test.ts
```

### Run All Tests

```bash
npm test
```

---

## API Endpoints

### Generation

```bash
# Start generation
POST http://localhost:3001/api/v1/generation/start
Content-Type: application/json

{
  "projectId": "uuid",
  "projectName": "My Project",
  "projectDescription": "A cool project idea",
  "aiProvider": "openai",
  "aiModel": "gpt-4",
  "scaleTarget": "medium"
}

# Get status
GET http://localhost:3001/api/v1/generation/:jobId/status

# Stream progress (SSE)
GET http://localhost:3001/api/v1/generation/:jobId/progress

# Cancel job
POST http://localhost:3001/api/v1/generation/:jobId/cancel

# Get logs
GET http://localhost:3001/api/v1/generation/:jobId/logs
```

### Documents

```bash
# Get all documents for project
GET http://localhost:3001/api/v1/projects/:projectId/documents

# Get specific document
GET http://localhost:3001/api/v1/documents/:documentId

# Get latest document by type
GET http://localhost:3001/api/v1/projects/:projectId/documents/business_analysis/latest
```

### Health Check

```bash
curl http://localhost:3001/health
```

---

## Development Commands

```bash
# Install dependencies
npm install

# Start both API and Web
npm run dev

# Start only API
npm run dev:api

# Start only Web
npm run dev:web

# Build for production
npm run build

# Run linter
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Type check
npm run typecheck

# Run tests
npm test

# Clean everything
npm run clean
```

---

## Environment Variables

### Required for API

```env
DATABASE_URL=postgresql://user:pass@host:port/db
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret
COOKIE_SECRET=your-secret
OPENAI_API_KEY=sk-your-key  # or ANTHROPIC_API_KEY
```

### Required for Web

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXTAUTH_SECRET=your-secret
NEXTAUTH_URL=http://localhost:3000
```

---

## Current Agent Status

✅ **Implemented:**
- Analyzer Agent (Milestone 15)
- Business Analysis Agent (Milestone 16)

⏳ **Coming Soon:**
- PRD Agent (Milestone 17)
- User Stories Agent (Milestone 18)
- Architecture Agent (Milestone 19)
- Database Agent (Milestone 20)
- Backend Agent (Milestone 21)
- Frontend Agent (Milestone 22)
- API Agent (Milestone 23)
- Security Agent (Milestone 24)
- Roadmap Agent (Milestone 25)
- Prompt Generator Agent (Milestone 26)
- Validation Agent (Milestone 27)

---

## What to Expect

When you run a generation:

1. **Analyzer Agent** (~5 seconds)
   - Analyzes project idea
   - Identifies complexity, users, features
   - Suggests technologies

2. **Business Analysis Agent** (~8 seconds)
   - Creates vision & mission
   - Defines business goals
   - Analyzes market & competition
   - Assesses risks

3. **Other Agents** (placeholders)
   - Currently use generic prompts
   - Will be implemented in upcoming milestones

**Total Time:** ~15-20 seconds for 2 agents  
**Cost:** ~$0.06 per generation (GPT-4)

---

## Need Help?

- Check logs: `tail -f apps/api/logs/app.log`
- Check browser console: F12 > Console
- Check network tab: F12 > Network
- Review error messages in UI

---

## Pro Tips

1. **Use Docker** - It's the easiest way to get started
2. **Watch the Logs Tab** - Real-time execution details
3. **Test with Simple Projects First** - Shorter descriptions = faster/cheaper
4. **Monitor Token Usage** - Displayed in the progress UI
5. **Use GPT-3.5 for Testing** - Faster and cheaper than GPT-4

---

Happy testing! 🚀

./start.sh

cd /home/dell/personal\ projects/prompt-forge/apps/web
npm run dev
