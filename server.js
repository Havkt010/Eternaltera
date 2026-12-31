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
  await pool.query(`
    CREATE TABLE IF NOT EXISTS player_state (
      user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      treasury BIGINT NOT NULL DEFAULT 18000,
      influence INTEGER NOT NULL DEFAULT 42,
      stability INTEGER NOT NULL DEFAULT 72,
      population BIGINT NOT NULL DEFAULT 1240000,
      income_per_hour BIGINT NOT NULL DEFAULT 1100,
      industry_level INTEGER NOT NULL DEFAULT 1,
      research_level INTEGER NOT NULL DEFAULT 1,
      research_points INTEGER NOT NULL DEFAULT 0,
      defense_level INTEGER NOT NULL DEFAULT 1,
      economy_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS game_events (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
      pact_id VARCHAR(40),
      event_type VARCHAR(40) NOT NULL,
      title VARCHAR(140) NOT NULL,
      detail TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS diplomatic_relations (
      from_pact VARCHAR(40) NOT NULL,
      to_pact VARCHAR(40) NOT NULL,
      status VARCHAR(40) NOT NULL DEFAULT 'channel_open',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (from_pact,to_pact),
      CHECK (from_pact <> to_pact)
    )
  `);
  await pool.query('CREATE INDEX IF NOT EXISTS game_events_created_at_idx ON game_events(created_at DESC)');
}
const cleanUser = (u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.created_at, pactId: u.pact_id || null });
const requireAuth = (req, res, next) => req.session.userId ? next() : res.status(401).json({ error: 'Please sign in to continue.' });

async function readGameState(userId,pactId){
  await pool.query('INSERT INTO player_state (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',[userId]);
  const profileResult=await pool.query(`
    UPDATE player_state
    SET treasury=LEAST(treasury + GREATEST(0,ROUND(EXTRACT(EPOCH FROM (NOW()-economy_updated_at))*income_per_hour/3600)::BIGINT),999999999),
        economy_updated_at=NOW(),updated_at=NOW()
    WHERE user_id=$1
    RETURNING treasury,influence,stability,population,income_per_hour AS "incomePerHour",
      industry_level AS "industryLevel",research_level AS "researchLevel",
      research_points AS "researchPoints",defense_level AS "defenseLevel"
  `,[userId]);
  const [eventsResult,membersResult,countResult,relationsResult]=await Promise.all([
    pool.query(`
      SELECT e.id,e.event_type AS "eventType",e.title,e.detail,e.pact_id AS "pactId",
        u.name AS "playerName",e.created_at AS "createdAt"
      FROM game_events e LEFT JOIN users u ON u.id=e.user_id
      ORDER BY e.created_at DESC LIMIT 24
    `),
    pool.query('SELECT pact_id AS "pactId",COUNT(*)::INTEGER AS members FROM users WHERE pact_id IS NOT NULL GROUP BY pact_id'),
    pool.query('SELECT COUNT(*)::INTEGER AS total FROM users'),
    pool.query(`
      SELECT CASE WHEN from_pact=$1 THEN to_pact ELSE from_pact END AS "toPactId",
        status,updated_at AS "updatedAt"
      FROM diplomatic_relations WHERE from_pact=$1 OR to_pact=$1
    `,[pactId])
  ]);
  const p=profileResult.rows[0]||{};
  return {
    treasury:Number(p.treasury||0),influence:Number(p.influence||0),stability:Number(p.stability||0),
    population:Number(p.population||0),incomePerHour:Number(p.incomePerHour||0),
    industryLevel:Number(p.industryLevel||1),researchLevel:Number(p.researchLevel||1),
    researchPoints:Number(p.researchPoints||0),defenseLevel:Number(p.defenseLevel||1),
    events:eventsResult.rows,pactMembers:membersResult.rows,
    registeredPlayers:Number(countResult.rows[0]?.total||0),relations:relationsResult.rows
  };
}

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
    await pool.query('INSERT INTO player_state (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',[req.session.userId]);
    await pool.query(
      'INSERT INTO game_events(user_id,pact_id,event_type,title,detail) VALUES($1,$2,$3,$4,$5)',
      [req.session.userId,pactId,'founding','Founding declaration signed','A new commander joined the '+PACT_NAMES[pactId]+'.']
    );
    res.json({ user: cleanUser(result.rows[0]) });
  } catch (err) {
    console.error('Pact selection failed:', err.message);
    res.status(500).json({ error: 'Unable to save your pact selection.' });
  }
});

app.get('/api/game/state', requireAuth, async (req,res)=>{
  try{
    const userResult=await pool.query('SELECT pact_id FROM users WHERE id=$1',[req.session.userId]);
    const pactId=userResult.rows[0]?.pact_id;
    if(!pactId)return res.status(409).json({error:'Choose a founding pact before entering the world.'});
    res.json(await readGameState(req.session.userId,pactId));
  }catch(err){
    console.error('World state read failed:',err.message);
    res.status(500).json({error:'Unable to synchronize the world state.'});
  }
});

const ACTIONS={
  industry:{cost:2500,title:'Industrial expansion',detail:'Industrial capacity expanded. National hourly income increased by 650.',type:'economy'},
  research:{cost:2200,title:'Research programme funded',detail:'Research institutions received new funding and advanced one level.',type:'research'},
  stability:{cost:1200,title:'Public programme launched',detail:'A national public programme strengthened domestic stability.',type:'governance'},
  defense:{cost:2800,title:'Defence infrastructure upgraded',detail:'Defensive infrastructure improved and readiness increased.',type:'security'},
  diplomacy:{cost:1500,title:'Diplomatic envoy dispatched',detail:'A formal diplomatic channel was established with another pact.',type:'diplomacy'}
};
const PACT_NAMES={
 'pact-aurora':'Aurora Pact','pact-verdant':'Verdant Pact','pact-solstice':'Solstice Pact',
 'pact-tide':'Tide Pact','pact-ember':'Ember Pact'
};
app.post('/api/game/actions',requireAuth,async(req,res)=>{
  const action=String(req.body.action||'');
  const spec=ACTIONS[action];
  if(!spec)return res.status(400).json({error:'Unknown national action.'});
  const targetPactId=String(req.body.targetPactId||'');
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const userResult=await client.query('SELECT id,pact_id FROM users WHERE id=$1 FOR UPDATE',[req.session.userId]);
    const pactId=userResult.rows[0]?.pact_id;
    if(!pactId){await client.query('ROLLBACK');return res.status(409).json({error:'Choose a founding pact first.'});}
    if(action==='diplomacy'){
      if(!VALID_PACTS.has(targetPactId)||targetPactId===pactId){await client.query('ROLLBACK');return res.status(400).json({error:'Choose another valid pact.'});}
      const existing=await client.query('SELECT status FROM diplomatic_relations WHERE from_pact=$1 AND to_pact=$2',[pactId,targetPactId]);
      if(existing.rows[0]?.status==='channel_open'){await client.query('ROLLBACK');return res.status(409).json({error:'A diplomatic channel with this pact is already open.'});}
    }
    await client.query('INSERT INTO player_state (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',[req.session.userId]);
    const profileResult=await client.query(`
      UPDATE player_state
      SET treasury=LEAST(treasury + GREATEST(0,ROUND(EXTRACT(EPOCH FROM (NOW()-economy_updated_at))*income_per_hour/3600)::BIGINT),999999999),
          economy_updated_at=NOW(),updated_at=NOW()
      WHERE user_id=$1 RETURNING *
    `,[req.session.userId]);
    const profile=profileResult.rows[0];
    if(Number(profile.treasury)<spec.cost){await client.query('ROLLBACK');return res.status(400).json({error:'Insufficient treasury. Wait for income or choose a smaller investment.'});}
    let next={
      treasury:Number(profile.treasury)-spec.cost,
      influence:Number(profile.influence),
      stability:Number(profile.stability),
      industryLevel:Number(profile.industry_level),
      incomePerHour:Number(profile.income_per_hour),
      researchLevel:Number(profile.research_level),
      researchPoints:Number(profile.research_points),
      defenseLevel:Number(profile.defense_level)
    };
    let title=spec.title,detail=spec.detail;
    if(action==='industry'){next.industryLevel+=1;next.incomePerHour+=650;}
    if(action==='research'){next.researchLevel+=1;next.researchPoints+=100;}
    if(action==='stability'){next.stability=Math.min(100,next.stability+10);detail='A national public programme strengthened domestic stability by up to 10 points.';}
    if(action==='defense'){next.defenseLevel+=1;}
    if(action==='diplomacy'){
      next.influence+=8;
      const targetName=PACT_NAMES[targetPactId];
      title='Diplomatic channel opened';
      detail='A formal envoy established a channel with '+targetName+'.';
      await client.query(`
        INSERT INTO diplomatic_relations(from_pact,to_pact,status,updated_at)
        VALUES($1,$2,'channel_open',NOW())
        ON CONFLICT(from_pact,to_pact) DO UPDATE SET status='channel_open',updated_at=NOW()
      `,[pactId,targetPactId]);
    }
    await client.query(`
      UPDATE player_state SET treasury=$1,influence=$2,stability=$3,
        industry_level=$4,income_per_hour=$5,research_level=$6,research_points=$7,
        defense_level=$8,updated_at=NOW() WHERE user_id=$9
    `,[next.treasury,next.influence,next.stability,next.industryLevel,next.incomePerHour,next.researchLevel,next.researchPoints,next.defenseLevel,req.session.userId]);
    await client.query(`
      INSERT INTO game_events(user_id,pact_id,event_type,title,detail)
      VALUES($1,$2,$3,$4,$5)
    `,[req.session.userId,pactId,spec.type,title,detail]);
    await client.query('COMMIT');
    const state=await readGameState(req.session.userId,pactId);
    res.json({ok:true,message:title+' recorded.',state});
  }catch(err){
    await client.query('ROLLBACK').catch(()=>{});
    console.error('National action failed:',err.message);
    res.status(500).json({error:'Unable to execute this national order.'});
  }finally{client.release();}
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
