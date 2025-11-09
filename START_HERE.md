#  Real-Time Collaboration Platform - Quick Start Guide

## Welcome!

You now have a fully functional **Google Docs-like collaborative document editor** with:
- ✅ Real-time multi-user editing with WebSockets
- ✅ User authentication (JWT-based)
-  Document management (CRUD operations)
-  Live cursor tracking and presence indicators
-  Auto-save functionality
-  PostgreSQL database with Alembic migrations
-  Redis for caching and session management
-  Docker containerization for easy deployment
-  Modern React + TypeScript frontend with TailwindCSS

---

##  How to Run (Super Easy!)

### Prerequisites
- Docker Desktop installed and running
- That's it! Docker handles everything else.

### Step 1: Start the Application

```powershell
# Navigate to your project directory (you're already here!)
cd D:\pro1`

# Start all services with Docker Compose
docker-compose up --build
```

**What happens:**
- PostgreSQL database starts on port 5432
- Redis starts on port 6379
- Backend FastAPI server starts on port 8000
- Frontend React app starts on port 3000

### Step 2: Access the Application

Open your browser and go to:
```
http://localhost:3000
```

### Step 3: Create an Account & Start Collaborating!

1. Click **"Create a new account"**
2. Sign up with email, username, and password
3. You'll be redirected to the Dashboard
4. Click **"New Document"** to create your first document
5. Start typing!

---

##  Testing Real-Time Collaboration

To see the real-time collaboration in action:

1. Open the app in **two different browsers** (e.g., Chrome and Firefox)
2. Sign up with different accounts in each browser
3. Create a document in one browser
4. Share the document or make it public
5. Open the same document in both browsers
6. **Start typing in one browser**  **See changes appear instantly in the other!**

---

##  Project Structure

```
D:\pro1`/
 backend/                 # Python FastAPI backend
    app/
       auth/           # Authentication (JWT, signup, login)
       documents/      # Document CRUD operations
       websocket/      # Real-time WebSocket handlers
       main.py         # FastAPI app entry point
       models.py       # SQLAlchemy database models
       schemas.py      # Pydantic validation schemas
    alembic/            # Database migrations
    requirements.txt    # Python dependencies
    Dockerfile

 frontend/                # React + TypeScript frontend
    src/
       pages/          # Login, Signup, Dashboard, Editor
       services/       # API, Auth, Document, WebSocket services
       contexts/       # React Context (Auth)
       components/     # Reusable components
    package.json
    Dockerfile

 docker-compose.yml      # Orchestrates all services
 README.md
```

---

##  Useful Docker Commands

```powershell
# Start services (detached mode)
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Restart a specific service
docker-compose restart backend
docker-compose restart frontend

# Rebuild after code changes
docker-compose up --build

# Clean everything and start fresh
docker-compose down -v
docker-compose up --build
```

---

##  Troubleshooting

### Problem: "Port already in use"
**Solution:** Stop other services using ports 3000, 5432, 6379, or 8000.

```powershell
# Find what's using a port (e.g., 8000)
netstat -ano | findstr :8000

# Kill the process (replace <PID> with actual process ID)
taskkill /PID <PID> /F
```

### Problem: "Database connection error"
**Solution:** Wait 10-15 seconds after starting docker-compose. The backend waits for PostgreSQL to be ready.

### Problem: "Cannot connect to WebSocket"
**Solution:** Make sure the backend is fully started. Check logs:
```powershell
docker-compose logs backend
```

---

##  Key Features Explained

### 1. **Real-Time Collaboration**
- Multiple users can edit the same document simultaneously
- Changes appear instantly for all connected users
- Uses Socket.IO for WebSocket communication

### 2. **User Authentication**
- Secure JWT token-based authentication
- Password hashing with bcrypt
- Protected routes on both frontend and backend

### 3. **Document Management**
- Create, read, update, delete documents
- Auto-save after 1 second of inactivity
- Share documents with other users

### 4. **Live Presence**
- See how many users are actively editing
- Real-time cursor position tracking (foundation in place)
- User join/leave notifications

---

##  Technology Stack

**Backend:**
- Python 3.11+ with FastAPI
- SQLAlchemy ORM + Alembic migrations
- PostgreSQL database
- Redis for caching and sessions
- Socket.IO for WebSockets
- JWT authentication

**Frontend:**
- React 18 with TypeScript
- TailwindCSS for styling
- Socket.IO client for real-time updates
- Axios for HTTP requests
- React Router for navigation

**DevOps:**
- Docker & Docker Compose
- Multi-stage builds for optimization
- Environment-based configuration

---

##  Environment Variables

The backend uses these environment variables (see `backend/.env.example`):

```env
DATABASE_URL=postgresql://collab:collab123@postgres:5432/collab_db
REDIS_URL=redis://redis:6379/0
SECRET_KEY=your-secret-key-change-this-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
CORS_ORIGINS=http://localhost:3000,http://frontend:3000
```

**For production:** Change `SECRET_KEY` to a strong random value!

---

##  API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user
- `POST /api/auth/login` - Login (returns JWT token)
- `GET /api/auth/me` - Get current user info

### Documents
- `GET /api/documents/` - List all user's documents
- `GET /api/documents/{id}` - Get specific document
- `POST /api/documents/` - Create new document
- `PUT /api/documents/{id}` - Update document
- `DELETE /api/documents/{id}` - Delete document
- `POST /api/documents/{id}/share` - Share with another user

### WebSocket Events
- `join_document` - Join a document room
- `text_change` - Broadcast text changes
- `cursor_move` - Send cursor position
- `user_joined` - Notification when user joins
- `user_left` - Notification when user leaves

---

##  Next Steps

1. **Try it out!** Run `docker-compose up --build` and explore the app
2. **Customize the UI** - Edit files in `frontend/src/`
3. **Add features:**
   - Document versioning
   - Rich text formatting (integrate a library like Quill or Draft.js)
   - Real-time cursor visualization
   - Comments and annotations
   - Export to PDF/Word
4. **Deploy to production:**
   - Use environment secrets
   - Set up HTTPS/SSL
   - Configure a reverse proxy (Nginx)
   - Use managed database services

---

##  Documentation Files

- `README.md` - Project overview
- `START_HERE.md` - This guide (quick start)
- Check the code - it's well-commented!

---

##  Need Help?

- Check Docker logs: `docker-compose logs -f`
- Ensure Docker Desktop is running
- Make sure ports 3000, 5432, 6379, 8000 are free
- Try rebuilding: `docker-compose down -v && docker-compose up --build`

---

##  You're All Set!

Your Real-Time Collaboration Platform is ready to use. Just run:

```powershell
docker-compose up --build
```

Then open **http://localhost:3000** and start collaborating!

---

**Happy Coding! **
