# Real-Time Collaboration Platform

A collaborative document editor where multiple users can edit the same document simultaneously in real-time.

## Tech Stack

- **Frontend**: React + TypeScript + TailwindCSS
- **Backend**: Python FastAPI + PostgreSQL + Redis
- **Real-time**: WebSockets (Socket.io)
- **DevOps**: Docker + Docker Compose

## Quick Start

1. Start all services:
```powershell
docker-compose up -d
```

2. Access:
- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Features

- User authentication (JWT)
- Document CRUD operations
- Real-time collaborative editing
- User presence tracking
- Cursor position tracking
- Auto-save functionality

See SETUP_INSTRUCTIONS.md for detailed setup guide.
