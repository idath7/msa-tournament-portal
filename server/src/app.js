'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const { config, ensureStorageDirs } = require('./config');
const { errorHandler } = require('./middleware/errorHandler');

const metaRoutes = require('./routes/meta.routes');
const authRoutes = require('./routes/auth.routes');
const publicRoutes = require('./routes/public.routes');
const adminTournamentsRoutes = require('./routes/admin.tournaments.routes');
const adminTeamsRoutes = require('./routes/admin.teams.routes');
const adminBracketsRoutes = require('./routes/admin.brackets.routes');
const adminMatchesRoutes = require('./routes/admin.matches.routes');
const adminBackupsRoutes = require('./routes/admin.backups.routes');
const adminUsersRoutes = require('./routes/admin.users.routes');
const adminSystemRoutes = require('./routes/admin.system.routes');
const obsRoutes = require('./routes/obs.routes');

function createApp() {
  ensureStorageDirs();
  const app = express();

  app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' } // Allows OBS LAN overlays to load team logos & player photos
    })
  );
  app.use(cors({ origin: true, credentials: true }));
  app.use(
    compression({
      filter: (req, res) => {
        if (req.path.endsWith('/stream') || req.headers.accept === 'text/event-stream') {
          return false;
        }
        return compression.filter(req, res);
      }
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Serve uploaded media (team logos, tournament banners, player photos)
  app.use(
    '/uploads',
    express.static(config.uploadsDir, {
      maxAge: '7d',
      etag: true
    })
  );

  // API routes
  app.use('/api', metaRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminTournamentsRoutes);
  app.use('/api/admin', adminTeamsRoutes);
  app.use('/api/admin', adminBracketsRoutes);
  app.use('/api/admin', adminMatchesRoutes);
  app.use('/api/admin', adminBackupsRoutes);
  app.use('/api/admin', adminUsersRoutes);
  app.use('/api/admin', adminSystemRoutes);
  app.use('/api/obs', obsRoutes);

  // Serve built React/Vite SPA in single-port production mode
  if (fs.existsSync(config.clientDistDir)) {
    app.use(express.static(config.clientDistDir, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
      }
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.sendFile(path.join(config.clientDistDir, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      res.json({
        name: 'MSA Tournament Portal API',
        status: 'running',
        hint: 'Jalankan npm run build untuk membangun antarmuka React/Vite atau gunakan Vite dev server di port 5173.'
      });
    });
  }

  app.use((req, res) => {
    res.status(404).json({ error: `Route tidak ditemukan: ${req.method} ${req.path}` });
  });

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
