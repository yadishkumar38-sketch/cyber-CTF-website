import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

import authRoutes from './routes/auth.routes';
import challengeRoutes from './routes/challenge.routes';
import competitionRoutes from './routes/competition.routes';
import leaderboardRoutes from './routes/leaderboard.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';
import statsRoutes from './routes/stats.routes';
import { syncCompetitionStatuses } from './services/competition.service';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Trust reverse proxy for rate limiter and client IP extraction
app.set('trust proxy', 1);

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, same-origin) or matching origin
    if (!origin || origin === CLIENT_URL || origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(cookieParser());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Static file serving for challenge attachments
const attachmentsPath = path.join(__dirname, '..', 'public', 'attachments');
if (!fs.existsSync(attachmentsPath)) {
  fs.mkdirSync(attachmentsPath, { recursive: true });
}
app.use('/api/attachments', express.static(attachmentsPath));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/competitions', competitionRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stats', statsRoutes);

// System Health Check Endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ONLINE',
    service: 'CyberNove CTF Platform Core API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Serve frontend static build in production (single unified web service for Render/Cloud)
const clientDistPath = path.resolve(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// 404 Handler for API routes
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ success: false, message: 'Requested cyber endpoint not found.' });
});

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('[Unhandled CyberNove Error]:', err);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal platform error.'
  });
});

app.listen(PORT, () => {
  console.log(`[CyberNove Core] CTF Backend running on http://localhost:${PORT}`);
  console.log(`[CyberNove Core] CORS configured for ${CLIENT_URL}`);
  console.log(`[CyberNove Core] Event lifecycle timezone: Asia/Kolkata (IST)`);
  if (fs.existsSync(clientDistPath)) {
    console.log(`[CyberNove Core] Serving client static build from ${clientDistPath}`);
  }
  // Sync competition statuses immediately on startup and periodically every 30s
  syncCompetitionStatuses();
  const statusTimer = setInterval(() => {
    syncCompetitionStatuses();
  }, 30000);
  if (typeof statusTimer.unref === 'function') {
    statusTimer.unref();
  }
});

export default app;
