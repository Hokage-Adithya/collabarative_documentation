#  QUICKSTART - Get Running in 2 Minutes!

## Prerequisites
- ✅ Docker Desktop installed and running

## Run the App

```powershell
# 1. Make sure you're in the project directory
cd D:\pro1`

# 2. Start everything with Docker
docker-compose up --build
```

**Wait 30-60 seconds for all services to start...**

## Open the App

 **http://localhost:3000**

## What to Do

1. **Sign up** - Create a new account
2. **Create a document** - Click "New Document"
3. **Start typing!** - Auto-saves every second

## Test Real-Time Collaboration

1. Open app in **2 different browsers** (Chrome + Firefox)
2. Sign up with **different accounts** in each
3. Open the **same document** in both browsers
4. **Type in one  See changes in the other instantly!** 

## Stop the App

```powershell
# Press Ctrl+C in the terminal
# Or run:
docker-compose down
```

---

## Ports Used
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **PostgreSQL:** localhost:5432
- **Redis:** localhost:6379

---

## Troubleshooting

**Problem:** Port already in use  
**Fix:** Stop services using ports 3000, 5432, 6379, or 8000

**Problem:** Can't connect  
**Fix:** Wait 15 more seconds - database is initializing

**Problem:** Need to reset everything  
**Fix:** 
```powershell
docker-compose down -v
docker-compose up --build
```

---

## File Overview

- `START_HERE.md` - Detailed guide with all features
- `README.md` - Project overview
- `backend/` - Python FastAPI server + WebSocket
- `frontend/` - React TypeScript app
- `docker-compose.yml` - Runs everything

---

 **That's it! You're ready to collaborate in real-time!**

For more details, see **START_HERE.md**
