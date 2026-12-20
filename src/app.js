require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const compression = require('compression');
const { initDb, pool } = require('./config/database');
const seedAdmin = require('./scripts/seed_admin');

const authRoutes       = require('./routes/authRoutes');
const invitationRoutes = require('./routes/invitationRoutes');
const galleryRoutes    = require('./routes/galleryRoutes');
const rsvpRoutes       = require('./routes/rsvpRoutes');
const guestRoutes      = require('./routes/guestRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(compression()); // Gzip semua response
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public'), {
  maxAge: '7d', // Cache aset statis 7 hari di browser
  etag: true,
}));

// Inisialisasi DB — pastikan tabel ada sebelum request pertama
let dbReady = false;
const ensureDb = async () => {
  if (dbReady) return;
  await initDb();
  await seedAdmin();
  dbReady = true;
};

// Middleware — jalankan initDb sebelum request pertama
app.use(async (req, res, next) => {
  try {
    await ensureDb();
    next();
  } catch (err) {
    console.error('DB init failed:', err);
    res.status(500).json({ message: 'Database initialization failed' });
  }
});

// Routes
app.use('/api/auth',        authRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/gallery',     galleryRoutes);
app.use('/api/rsvp',        rsvpRoutes);
app.use('/api/guests',      guestRoutes);

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Halaman utama → landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Demo pages
app.get('/demo-simple', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/simple-1.html'));
});

app.get('/demo-luxury', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/luxury-1.html'));
});

// Dynamic template serving berdasarkan slug undangan
app.get('/:slug', async (req, res) => {
  const { slug } = req.params;

  // Skip file requests
  if (slug.includes('.')) {
    return res.status(404).send('Not Found');
  }

  // Skip reserved routes
  if (['admin', 'demo-simple', 'demo-luxury'].includes(slug)) {
    return res.status(404).send('Not Found');
  }

  try {
    const { rows } = await pool.query(
      'SELECT template FROM invitations WHERE slug = $1',
      [slug]
    );

    if (rows.length === 0) {
      return res.status(404).sendFile(path.join(__dirname, '../public/index.html'));
    }

    const templateName = rows[0].template || 'simple-1';
    const templatePath = path.join(__dirname, `../public/${templateName}.html`);

    res.sendFile(templatePath, (err) => {
      if (err) {
        console.error(`Template ${templateName} not found, using fallback.`);
        res.sendFile(path.join(__dirname, '../public/simple-1.html'));
      }
    });
  } catch (e) {
    console.error(e);
    res.sendFile(path.join(__dirname, '../public/simple-1.html'));
  }
});

// Start server hanya saat local dev
if (!process.env.VERCEL) {
  ensureDb().then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  });
}

module.exports = app;
