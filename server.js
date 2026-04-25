require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.set('io', io);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/coaches', require('./routes/coaches'));
app.use('/api/recoveries', require('./routes/recoveries'));
app.use('/api/affiliates', require('./routes/affiliates'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/sync', require('./routes/sync'));

// Socket.io
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Serve frontend for unhandled routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  let isConnected = false;
  
  try {
    // Try connecting to the provided database URI with a fast timeout
    console.log(`Attempting to connect to ${process.env.MONGO_URI}...`);
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 3000
    });
    console.log('MongoDB Connected to provided URI');
    isConnected = true;
  } catch (err) {
    console.log('Could not connect to provided MongoDB URI. Starting in-memory fallback...');
  }

  // Fallback to In-Memory DB if connection failed
  if (!isConnected) {
    try {
      const mongoServer = await MongoMemoryServer.create();
      const inMemoryUri = mongoServer.getUri();
      await mongoose.connect(inMemoryUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
      console.log('In-Memory Database started and connected.');
      
      // Auto-seed the in-memory database with test data
      const seedData = require('./seedInMemory');
      await seedData();
    } catch(err) {
      console.error('Failed to start in-memory database:', err);
    }
  }

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
