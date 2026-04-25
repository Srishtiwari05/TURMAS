# Train Units Recovery and Management Affiliate System (TURMAS)

## Overview
TURMAS is a full-stack web application designed for real-time tracking of train coaches, managing recovery requests during breakdowns, and providing an affiliate (tow trucks/repair shops) dashboard with offline functionality support.

## Tech Stack
- **Frontend**: HTML5, Vanilla JavaScript, CSS Flexbox/Grid, Leaflet.js
- **Backend**: Node.js, Express.js, Socket.io
- **Database**: MongoDB (Mongoose ODM)
- **Offline Support**: Service Workers, IndexedDB, localStorage

## Features
- Role-based authentication (Admin, Affiliate, Operator)
- Interactive Maps showing train/recovery locations
- Real-time updates with Socket.io
- Auto-sync for offline actions
- Analytics overview

## Local Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/en/) installed.
- [MongoDB](https://www.mongodb.com/) installed and running locally, or a remote MongoDB URI.

### 2. Environment Variables
In the project root, a `.env` file has been created. Ensure it looks like this:
```
MONGO_URI=mongodb://127.0.0.1:27017/turmas
JWT_SECRET=supersecretjwtkey_for_turmas_app
PORT=5000
```
Change `MONGO_URI` if your MongoDB instance runs elsewhere.

### 3. Install Dependencies
```bash
npm install
```

### 4. Seed the Database (Optional but recommended)
Run the seeder to populate sample users and train coaches:
```bash
npm run seed
```

### 5. Start the Server
```bash
npm start
```
By default, the server will be available at `http://localhost:5000`.

## Test Credentials
After running the seeder, use these to log in:
- **Admin**: admin@turmas.com / password123
- **Operator**: operator_bob@turmas.com / password123
- **Affiliate**: tow_a@turmas.com / password123

## Structure
- `/models`: Mongoose database schemas.
- `/routes`: Express backend API routes.
- `/middleware`: Authentication middleware.
- `/public`: Frontend static files (HTML, CSS, JS, Service Worker).
- `server.js`: Server entry file.
