import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const app = express();
const dir = path.dirname(fileURLToPath(import.meta.url));
const PgStore = connectPgSimple(session);
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
});
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.path.startsWith('/api/')) {
    const origin = req.get('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== req.get('host')) return res.status(403).json({ error: 'Request origin rejected.' });
      } catch { return res.status(403).json({ error: 'Request origin rejected.' }); }
    }
  }
  next();
});
app.use(session({
  store: new PgStore({ pool, tableName: 'user_sessions', createTableIfMissing: true }),
  name: 'eternaltera.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 14 },
}));
const attempts = new Map();
function rateLimit(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const entry = attempts.get(key) || { count: 0, start: now };
  if (now - entry.start > 15 * 60 * 1000) { entry.count = 0; entry.start = now; }
  entry.count += 1; attempts.set(key, entry);
  if (entry.count > 30) return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
  next();
}
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      email VARCHAR(254) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS pact_id VARCHAR(40)');
}
const cleanUser = (u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.created_at, pactId: u.pact_id || null });
const requireAuth = (req, res, next) => req.session.userId ? next() : res.status(401).json({ error: 'Please sign in to continue.' });

app.get('/healthz', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.status(200).send('ok'); }
  catch { res.status(503).send('database unavailable'); }
});
app.post('/api/auth/register', rateLimit, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 10 || password.length > 72) return res.status(400).json({ error: 'Password must be 10–72 characters.' });
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query('INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING id,name,email,created_at,pact_id', [name,email,hash]);
    await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
    req.session.userId = result.rows[0].id;
    res.status(201).json({ user: cleanUser(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
    console.error('Registration failed:', err.message);
    res.status(500).json({ error: 'Unable to create your account right now.' });
  }
});
app.post('/api/auth/login', rateLimit, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const result = await pool.query('SELECT id,name,email,password_hash,created_at,pact_id FROM users WHERE email=$1', [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Email or password is incorrect.' });
    await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
    req.session.userId = user.id;
    res.json({ user: cleanUser(user) });
  } catch (err) {
    console.error('Login failed:', err.message);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});
app.get('/api/auth/me', requireAuth, async (req, res) => {
  const result = await pool.query('SELECT id,name,email,created_at,pact_id FROM users WHERE id=$1', [req.session.userId]);
  if (!result.rows[0]) { req.session.destroy(() => {}); return res.status(401).json({ error: 'Session expired.' }); }
  res.json({ user: cleanUser(result.rows[0]) });
});

const VALID_PACTS = new Set(['pact-aurora','pact-verdant','pact-solstice','pact-tide','pact-ember']);
app.post('/api/world/choose-pact', requireAuth, async (req, res) => {
  const pactId = String(req.body.pactId || '');
  if (!VALID_PACTS.has(pactId)) return res.status(400).json({ error: 'Choose a valid pact.' });
  try {
    const result = await pool.query(
      'UPDATE users SET pact_id=$1 WHERE id=$2 AND pact_id IS NULL RETURNING id,name,email,created_at,pact_id',
      [pactId, req.session.userId]
    );
    if (!result.rows[0]) {
      const current = await pool.query('SELECT id,name,email,created_at,pact_id FROM users WHERE id=$1', [req.session.userId]);
      if (!current.rows[0]) return res.status(404).json({ error: 'Player account not found.' });
      return res.status(409).json({ error: 'Your pact has already been chosen.', user: cleanUser(current.rows[0]) });
    }
    res.json({ user: cleanUser(result.rows[0]) });
  } catch (err) {
    console.error('Pact selection failed:', err.message);
    res.status(500).json({ error: 'Unable to save your pact selection.' });
  }
});

app.post('/api/auth/logout', requireAuth, (req, res) => req.session.destroy(err => {
  if (err) return res.status(500).json({ error: 'Unable to sign out.' });
  res.clearCookie('eternaltera.sid', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' });
  res.json({ ok: true });
}));
app.use(express.static(path.join(dir, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(dir, 'dist', 'index.html')));
const port = process.env.PORT || 10000;
initDb().then(() => app.listen(port, '0.0.0.0', () => console.log('Eternaltera server ready')))
  .catch(err => { console.error('Database initialization failed:', err); process.exit(1); });
