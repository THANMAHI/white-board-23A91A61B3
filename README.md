# Real-Time Collaborative Whiteboard

A production-ready, real-time collaborative whiteboard application built with React, Node.js, Socket.io, and PostgreSQL. This platform allows multiple users to draw shapes, track each other's cursors, and persist board states in real-time.

## Features
- **Real-Time Collaboration**: Full-duplex communication using Socket.io for instantaneous drawing and object synchronization.

- **Multi-User Management**: Dynamic user lists that update as collaborators join or leave specific rooms.

- **Live Cursor Tracking**: Visible remote cursors for all active users within a board.

- **Advanced Drawing Tools**: Support for free-hand pen drawing and geometric shapes like rectangles using the Canvas API (Konva.js).

- **State Management**: Robust Undo/Redo functionality allowing users to revert or restore their local actions.

- **Persistence:** Ability to create, save, and load whiteboard states from a PostgreSQL database.

- **Secure Authentication**: GitHub OAuth integration to ensure only authorized users can access and modify boards.

## Architecture
The project follows a monorepo structure containerized with Docker:

- **Frontend**: A React application using Konva.js for high-performance canvas manipulation and Socket.io-client for networking.

- **Backend**: An Express.js server acting as both a REST API provider and a WebSocket coordinator.

- **Database**: PostgreSQL used for persisting user session data and canvas object JSON states.


## Tech Stack

- **Frontend**: React, Konva.js, Socket.io-client.

- **Backend**: Node.js, Express, Passport.js (GitHub OAuth), Socket.io.

- **DevOps**: Docker, Docker Compose.

- **Database**: PostgreSQL.

### Getting Started

## Prerequisites
- Docker and Docker Compose installed.
- GitHub OAuth Application credentials (Client ID and Secret).

## Setup
### 1. Clone the repository:
```
git clone <your-repo-url>
cd whiteboard-app
```

### 2. Configure Environment Variables:
Create a .env file in the root directory based on .env.example:

Code snippet
```GITHUB_CLIENT_ID=your_id
GITHUB_CLIENT_SECRET=your_secret
DATABASE_URL=postgresql://user:password@db:5432/whiteboard
JWT_SECRET=your_secret_string
```

### Run the Application:

```Bash
docker-compose up --build
```

### 4. Access the App:

- **Frontend**: http://localhost:3000
- **Backend Health Check**: http://localhost:3001/health

## Video

[Here is the project documentation](https://drive.google.com/file/d/1OxqYb8xgNgRYlsbJGQJU7UaSmH5P6-j8/view?usp=sharing)
