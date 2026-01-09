import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { getMongoConnection } from '../lib/mongo.js';
import processRoute from './routes/process.js';
import chatRoute from './routes/chat.js';
import filesRoute from './routes/files.js';
import filesIdRoute from './routes/filesId.js';

// Get directory of current file (for ES modules)
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file from project root (checks .env.local first, then .env)
dotenv.config({ path: resolve(__dirname, '../.env.local') });
dotenv.config({ path: resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Root route - API info
app.get('/', (req, res) => {
  res.json({
    message: 'V.O.R.N API Server',
    status: 'running',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      process: 'POST /api/process',
      files: 'GET /api/files',
      fileById: 'GET /api/files/:id',
      chat: 'POST /api/chat'
    },
    frontend: process.env.FRONTEND_URL || 'http://localhost:3000',
    timestamp: new Date().toISOString()
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/process', processRoute);
app.use('/api/chat', chatRoute);
app.use('/api/files', filesRoute);
app.use('/api/files', filesIdRoute);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    status: err.status || 500
  });
});

// Start server
async function start() {
  try {
    // Connect to MongoDB
    await getMongoConnection();
    console.log('✅ MongoDB connected');

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 API available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

start();
