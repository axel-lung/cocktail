import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { pool, q, tx } from './db.js';
import {
  ING, COCKTAILS, GROUPS, G, SW, TIMES, LEVELS, UNITS, NIC, ACCENTS, LIMITS,
} from '../shared/catalog.js';

const PORT = Number(process.env.PORT) || 3000;
const COOKIE = 'shaker_sid';
const SESSION_DAYS = 365;
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
// Compte administrateur : pseudo fixe, mot de passe lu dans le .env (ADMIN_PASSWORD).
const ADMIN_NAME = 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_MIN = 12;
// Rôles que l'admin peut attribuer.
const ROLES = ['manager', 'user'];

const app = express();
app.disable('x-powered-by');
// Derrière Traefik : 1 proxy de confiance (pour l'IP réelle et le HTTPS).
const tp = process.env.TRUST_PROXY ?? '1';
app.set('trust proxy', /^\d+$/.test(tp) ? Number(tp) : tp === 'true' ? true : tp === 'false' ? false : tp);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "manifest-src 'self'",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join('; '));
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});

// ---------- utilitaires ----------
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const isId = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(s);
const clean = (s, max) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '');
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function setCookie(req, res, value, maxAge) {
  res.append('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${req.secure ? '; Secure' : ''}`);
}

// ---------- mots de passe (scrypt, sans dépendance native) ----------
const scrypt = promisify(crypto.scrypt);
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw.normalize('NFKC'), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
}
async function verifyPassword(pw, stored) {
  const [algo, N, r, p, salt, hash] = String(stored || '').split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await scrypt(pw.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p });
  return crypto.timingSafeEqual(key, expected);
}
const DUMMY_HASH = await hashPassword(crypto.randomBytes(12).toString('hex'));

// ---------- limitation des tentatives de connexion ----------
const attempts = new Map();
function tooMany(key, max = 10, windowMs = 15 * 60_000) {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.reset < now) { attempts.set(key, { n: 1, reset: now + windowMs }); return false; }
  a.n++;
  return a.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, a] of attempts) if (a.reset < now) attempts.delete(k); }, 60_000).unref();

// ---------- sessions ----------
async function createSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await q(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`,
    [sha(token), userId, SESSION_DAYS]);
  setCookie(req, res, token, SESSION_DAYS * 86400);
}

app.use(wrap(async (req, res, next) => {
  req.user = null;
  if (!req.path.startsWith('/api/')) return next();
  const token = readCookie(req, COOKIE);
  if (token && /^[A-Za-z0-9_-]{20,100}$/.test(token)) {
    const h = sha(token);
    const { rows } = await q(
      `SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`, [h]);
    if (rows[0]) {
      req.user = rows[0];
      req.sessionHash = h;
      // Session glissante : prolongée au plus une fois par semaine.
      if (new Date(rows[0].expires_at) < new Date(Date.now() + (SESSION_DAYS - 7) * 86400_000)) {
        await q(`UPDATE sessions SET expires_at = now() + make_interval(days => $2) WHERE token_hash = $1`, [h, SESSION_DAYS]);
        setCookie(req, res, token, SESSION_DAYS * 86400);
      }
    }
  }
  next();
}));

// ---------- rôles ----------
// Site privé : tout exige un compte connecté. Les anciens profils invités (sans
// pseudo) ne donnent accès à rien ; leur bar et leurs favoris sont fusionnés dans
// le compte auquel on se connecte depuis le même navigateur.
//   admin   : gère les comptes, rien d'autre ;
//   manager : gestionnaire, modifie les recettes et ingrédients maison (communs) ;
//   user    : utilisateur, les consulte.
// Gestionnaires et utilisateurs gardent chacun leur bar, leurs favoris et leurs réglages.
const hasAccount = (user) => Boolean(user?.username);
const allow = (roles, message) => (req, res, next) => {
  if (!hasAccount(req.user)) return next(new HttpError(401, 'Connecte-toi pour continuer.'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, message));
  next();
};
const appUser = allow(ROLES, 'Le compte administrateur sert uniquement à gérer les comptes.');
const manager = allow(['manager'], 'Seuls les gestionnaires peuvent modifier les recettes et les ingrédients maison.');
const admin = allow(['admin'], 'Réservé à l’administrateur.');

const USERNAME_RE = /^[\p{L}\p{N}_.-]{3,24}$/u;
const checkUsername = (u) => { if (!USERNAME_RE.test(u)) fail(400, 'Le pseudo doit faire 3 à 24 caractères (lettres, chiffres, . _ -).'); };
const checkPassword = (pw) => { if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) fail(400, 'Le mot de passe doit faire au moins 8 caractères.'); };

app.use('/api', express.json({ limit: '64kb' }));

// ---------- état ----------
async function loadState(user, db = pool) {
  if (!hasAccount(user)) return { user: null };
  const me = { username: user.username, role: user.role };
  if (user.role === 'admin') return { user: me };
  const [ings, recs] = await Promise.all([
    db.query('SELECT id, name, grp, color FROM ingredients ORDER BY created_at'),
    db.query('SELECT id, data FROM recipes ORDER BY created_at'),
  ]);
  return {
    user: me,
    stock: user.stock, favs: user.favs, prefs: user.prefs || {},
    ingredients: ings.rows,
    recipes: recs.rows.map((r) => ({ ...r.data, id: r.id })),
  };
}
const customIngIds = async () => new Set((await q('SELECT id FROM ingredients')).rows.map((r) => r.id));
const recipeIds = async () => new Set((await q('SELECT id FROM recipes')).rows.map((r) => r.id));

const uniqueIds = (list, valid) => {
  if (!Array.isArray(list)) fail(400, 'Liste invalide.');
  const out = [];
  for (const id of list) if (isId(id) && valid(id) && !out.includes(id)) out.push(id);
  return out.slice(0, LIMITS.list);
};

app.get('/api/health', wrap(async (req, res) => {
  await q('SELECT 1');
  res.set('Cache-Control', 'no-store').json({ ok: true });
}));

app.get('/api/me', wrap(async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await loadState(req.user));
}));

app.put('/api/state', appUser, wrap(async (req, res) => {
  const { stock, favs, prefs } = req.body || {};
  const sets = [];
  const vals = [req.user.id];
  if (stock !== undefined) {
    const mine = await customIngIds();
    vals.push(uniqueIds(stock, (id) => ING[id] || mine.has(id)));
    sets.push(`stock = $${vals.length}`);
  }
  if (favs !== undefined) {
    const mine = await recipeIds();
    vals.push(uniqueIds(favs, (id) => COCKTAILS.some((c) => c.id === id) || mine.has(id)));
    sets.push(`favs = $${vals.length}`);
  }
  if (prefs !== undefined) {
    if (!prefs || typeof prefs !== 'object') fail(400, 'Préférences invalides.');
    const p = {
      noAlc: prefs.noAlc === true,
      barOnly: prefs.barOnly === true,
      accent: ACCENTS.some((a) => a[0] === prefs.accent) ? prefs.accent : ACCENTS[0][0],
    };
    vals.push(JSON.stringify(p));
    sets.push(`prefs = $${vals.length}::jsonb`);
  }
  if (sets.length) await q(`UPDATE users SET ${sets.join(', ')}, updated_at = now() WHERE id = $1`, vals);
  res.json({ ok: true });
}));

// ---------- ingrédients maison ----------
app.post('/api/ingredients', manager, wrap(async (req, res) => {
  const { id, name: rawName, grp, color } = req.body || {};
  const name = clean(rawName, LIMITS.name);
  if (!isId(id) || ING[id]) fail(400, 'Identifiant invalide.');
  if (!name) fail(400, 'Donne un nom à ton ingrédient.');
  if (!GROUPS.includes(grp)) fail(400, 'Catégorie inconnue.');
  if (!NIC.includes(color)) fail(400, 'Couleur inconnue.');
  const { rows } = await q('SELECT id, name FROM ingredients');
  if (rows.some((r) => r.id === id)) return res.json({ ok: true }); // déjà créé (nouvel essai)
  if (rows.length >= LIMITS.customIng) fail(400, 'Le nombre maximum d’ingrédients maison est atteint.');
  const n = norm(name);
  if (Object.values(ING).some((x) => norm(x[0]) === n) || rows.some((r) => norm(r.name) === n)) fail(409, 'Cet ingrédient existe déjà.');
  await q('INSERT INTO ingredients (id, name, grp, color) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
    [id, name, grp, color]);
  res.status(201).json({ ok: true });
}));

app.delete('/api/ingredients/:id', manager, wrap(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) fail(400, 'Identifiant invalide.');
  const used = await q(
    `SELECT data->>'name' AS name FROM recipes
     WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(data->'ing') e WHERE e->>0 = $1)`, [id]);
  if (used.rows.length) {
    return res.status(409).json({ error: `Utilisé dans : ${used.rows.map((r) => r.name).join(', ')}.` });
  }
  await tx(async (db) => {
    await db.query('DELETE FROM ingredients WHERE id = $1', [id]);
    // Retiré du bar de tout le monde
    await db.query('UPDATE users SET stock = array_remove(stock, $1) WHERE $1 = ANY(stock)', [id]);
  });
  res.json({ ok: true });
}));

// ---------- recettes maison ----------
app.put('/api/recipes/:id', manager, wrap(async (req, res) => {
  const { id } = req.params;
  if (!isId(id) || COCKTAILS.some((c) => c.id === id)) fail(400, 'Identifiant invalide.');
  const b = req.body || {};
  const name = clean(b.name, LIMITS.recipeName);
  if (!name) fail(400, 'Donne un nom à ton cocktail.');
  if (!G[b.glass]) fail(400, 'Verre inconnu.');
  if (!Number.isInteger(b.color) || b.color < 0 || b.color >= SW.length) fail(400, 'Couleur inconnue.');
  if (!TIMES.includes(b.time) || !LEVELS.includes(b.level)) fail(400, 'Temps ou difficulté invalide.');
  if (!Array.isArray(b.ing) || !b.ing.length || b.ing.length > LIMITS.ing) fail(400, 'Ajoute entre 1 et 30 ingrédients.');
  const mine = await customIngIds();
  const ing = [];
  for (const row of b.ing) {
    if (!Array.isArray(row)) fail(400, 'Ingrédient invalide.');
    const [iid, qty, unit] = row;
    if (!isId(iid) || !(ING[iid] || mine.has(iid))) fail(400, 'Ingrédient inconnu.');
    if (ing.some((x) => x[0] === iid)) continue;
    const okQty = typeof qty === 'number' && Number.isFinite(qty) && qty > 0 && qty <= 1000;
    if (qty !== null && !okQty) fail(400, 'Quantité invalide.');
    if (!(unit === '' || UNITS.includes(unit))) fail(400, 'Unité inconnue.');
    ing.push(qty === null || unit === 'à ton goût' ? [iid, null, ''] : [iid, Math.round(qty * 100) / 100, unit]);
  }
  if (!Array.isArray(b.steps)) fail(400, 'Étapes invalides.');
  const steps = b.steps.map((s) => clean(s, LIMITS.step)).filter(Boolean).slice(0, LIMITS.steps);
  const data = {
    name, desc: clean(b.desc, LIMITS.desc), glass: b.glass, color: b.color,
    time: b.time, level: b.level, ing, steps,
  };
  const exists = await q('SELECT 1 FROM recipes WHERE id = $1', [id]);
  if (!exists.rows.length) {
    const { rows } = await q('SELECT count(*)::int AS n FROM recipes');
    if (rows[0].n >= LIMITS.recipes) fail(400, 'Le nombre maximum de recettes maison est atteint.');
  }
  await q(`INSERT INTO recipes (id, data) VALUES ($1, $2)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
  [id, JSON.stringify(data)]);
  res.json({ ok: true, recipe: { ...data, id } });
}));

app.delete('/api/recipes/:id', manager, wrap(async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) fail(400, 'Identifiant invalide.');
  await tx(async (db) => {
    await db.query('DELETE FROM recipes WHERE id = $1', [id]);
    // Retirée des favoris de tout le monde
    await db.query('UPDATE users SET favs = array_remove(favs, $1) WHERE $1 = ANY(favs)', [id]);
  });
  res.json({ ok: true });
}));

// ---------- comptes ----------
function readCredentials(body) {
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  return { username, password };
}

app.post('/api/auth/login', wrap(async (req, res) => {
  const { username, password } = readCredentials(req.body);
  if (!username || !password) fail(400, 'Indique ton pseudo et ton mot de passe.');
  if (tooMany('ip:' + req.ip, 20) || tooMany('user:' + norm(username), 10)) fail(429, 'Trop de tentatives, réessaie dans quelques minutes.');
  const { rows } = await q('SELECT * FROM users WHERE lower(username) = lower($1)', [username]);
  const account = rows[0];
  const ok = await verifyPassword(password, account ? account.password_hash : DUMMY_HASH);
  if (!account || !ok) fail(401, 'Pseudo ou mot de passe incorrect.');

  const current = req.user;
  if (current && current.id === account.id) return res.json(await loadState(account));
  if (current && !current.username && account.role !== 'admin') {
    // Ancien profil invité sur ce navigateur : son bar et ses favoris rejoignent
    // le compte (ses recettes sont déjà communes), puis on le supprime.
    await tx(async (db) => {
      await db.query(
        `UPDATE users SET
           stock = stock || ARRAY(SELECT x FROM unnest($2::text[]) x WHERE NOT x = ANY(stock)),
           favs  = favs  || ARRAY(SELECT x FROM unnest($3::text[]) x WHERE NOT x = ANY(favs)),
           updated_at = now()
         WHERE id = $1`, [account.id, current.stock, current.favs]);
      await db.query('DELETE FROM users WHERE id = $1', [current.id]);
    });
  } else if (current) {
    await q('DELETE FROM sessions WHERE token_hash = $1', [req.sessionHash]);
  }
  await createSession(req, res, account.id);
  attempts.delete('user:' + norm(username));
  const fresh = (await q('SELECT * FROM users WHERE id = $1', [account.id])).rows[0];
  res.json(await loadState(fresh));
}));

app.post('/api/auth/logout', wrap(async (req, res) => {
  if (req.sessionHash) await q('DELETE FROM sessions WHERE token_hash = $1', [req.sessionHash]);
  setCookie(req, res, '', 0);
  res.json(await loadState(null));
}));

// Changer son mot de passe (le mot de passe admin, lui, se change dans le .env).
app.post('/api/me/password', appUser, wrap(async (req, res) => {
  const { current, password } = req.body || {};
  if (typeof current !== 'string' || !current) fail(400, 'Indique ton mot de passe actuel.');
  checkPassword(password);
  if (tooMany('pw:' + req.user.id, 10)) fail(429, 'Trop de tentatives, réessaie dans quelques minutes.');
  if (!(await verifyPassword(current, req.user.password_hash))) fail(400, 'Mot de passe actuel incorrect.');
  await tx(async (db) => {
    await db.query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [req.user.id, await hashPassword(password)]);
    // On garde cet appareil connecté, on déconnecte les autres.
    await db.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [req.user.id, req.sessionHash]);
  });
  attempts.delete('pw:' + req.user.id);
  res.json({ ok: true });
}));

// ---------- administration des comptes ----------
const isUuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const checkRole = (r) => { if (!ROLES.includes(r)) fail(400, 'Rôle inconnu.'); };
const accountOut = (u) => ({ id: u.id, username: u.username, role: u.role, created_at: u.created_at });
async function findAccount(id) {
  if (!isUuid(id)) fail(404, 'Compte introuvable.');
  const { rows: [u] } = await q(`SELECT * FROM users WHERE id = $1 AND username IS NOT NULL`, [id]);
  if (!u) fail(404, 'Compte introuvable.');
  if (u.role === 'admin') fail(403, 'Le compte administrateur se règle dans le fichier .env du serveur.');
  return u;
}

app.get('/api/admin/users', admin, wrap(async (req, res) => {
  const { rows } = await q(`SELECT * FROM users WHERE username IS NOT NULL AND role <> 'admin' ORDER BY lower(username)`);
  res.set('Cache-Control', 'no-store').json({ users: rows.map(accountOut) });
}));

app.post('/api/admin/users', admin, wrap(async (req, res) => {
  const { username: raw, password, role } = req.body || {};
  const username = typeof raw === 'string' ? raw.trim() : '';
  checkUsername(username);
  checkPassword(password);
  checkRole(role);
  try {
    const { rows: [u] } = await q('INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING *',
      [username, await hashPassword(password), role]);
    res.status(201).json({ user: accountOut(u) });
  } catch (err) {
    if (err.code === '23505') fail(409, 'Ce pseudo est déjà pris.');
    throw err;
  }
}));

app.patch('/api/admin/users/:id', admin, wrap(async (req, res) => {
  const u = await findAccount(req.params.id);
  const { role, password } = req.body || {};
  if (role === undefined && password === undefined) fail(400, 'Rien à modifier.');
  if (role !== undefined) checkRole(role);
  if (password !== undefined) checkPassword(password);
  const updated = await tx(async (db) => {
    if (role !== undefined) await db.query('UPDATE users SET role = $2, updated_at = now() WHERE id = $1', [u.id, role]);
    if (password !== undefined) {
      await db.query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [u.id, await hashPassword(password)]);
      // Nouveau mot de passe : la personne est déconnectée de tous ses appareils.
      await db.query('DELETE FROM sessions WHERE user_id = $1', [u.id]);
    }
    return (await db.query('SELECT * FROM users WHERE id = $1', [u.id])).rows[0];
  });
  res.json({ user: accountOut(updated) });
}));

app.delete('/api/admin/users/:id', admin, wrap(async (req, res) => {
  const u = await findAccount(req.params.id);
  // Ses sessions, son bar et ses favoris partent avec lui ; les recettes communes restent.
  await q('DELETE FROM users WHERE id = $1', [u.id]);
  res.json({ ok: true });
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Introuvable.' }));

// ---------- site (build Vite) ----------
app.use('/assets', express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '1y', index: false }));
app.use(express.static(DIST, {
  index: false,
  setHeaders: (res, file) => {
    res.setHeader('Cache-Control', file.includes(`${path.sep}fonts${path.sep}`) ? 'public, max-age=2592000' : 'public, max-age=3600');
  },
}));
app.get('*', (req, res, next) => {
  if (!req.accepts('html')) return next();
  res.set('Cache-Control', 'no-cache').sendFile(path.join(DIST, 'index.html'), (err) => err && next(err));
});

// ---------- erreurs ----------
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') return res.status(400).json({ error: 'Requête invalide.' });
  console.error(`[web] ${req.method} ${req.path} :`, err);
  res.status(500).json({ error: 'Erreur du serveur, réessaie dans un instant.' });
});

// ---------- ménage quotidien : sessions expirées et invités abandonnés ----------
async function cleanup() {
  try {
    const s = await q('DELETE FROM sessions WHERE expires_at < now()');
    const u = await q(`DELETE FROM users u WHERE u.username IS NULL
      AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = u.id)`);
    if (s.rowCount || u.rowCount) console.log(`[cleanup] ${s.rowCount} session(s), ${u.rowCount} invité(s) supprimé(s)`);
  } catch (err) {
    console.error('[cleanup]', err.message);
  }
}
setTimeout(cleanup, 60_000).unref();
setInterval(cleanup, 24 * 3600_000).unref();

// ---------- compte administrateur (depuis le .env) ----------
// Créé au premier démarrage ; si ADMIN_PASSWORD a changé, le nouveau mot de
// passe remplace l'ancien et l'admin est déconnecté de tous ses appareils.
async function syncAdmin() {
  if (ADMIN_PASSWORD.length < ADMIN_MIN) {
    console.error(`[web] ADMIN_PASSWORD manquant ou trop court dans le .env (${ADMIN_MIN} caractères minimum).`);
    process.exit(1);
  }
  const { rows: [cur] } = await q('SELECT id, role, password_hash FROM users WHERE lower(username) = $1', [ADMIN_NAME]);
  if (cur && cur.role === 'admin' && await verifyPassword(ADMIN_PASSWORD, cur.password_hash)) return;
  const hash = await hashPassword(ADMIN_PASSWORD);
  if (!cur) {
    await q(`INSERT INTO users (username, password_hash, role) VALUES ($1, $2, 'admin')`, [ADMIN_NAME, hash]);
  } else {
    await tx(async (db) => {
      await db.query(`UPDATE users SET role = 'admin', password_hash = $2, updated_at = now() WHERE id = $1`, [cur.id, hash]);
      await db.query('DELETE FROM sessions WHERE user_id = $1', [cur.id]);
    });
  }
  console.log(`[web] compte administrateur « ${ADMIN_NAME} » mis à jour depuis le .env`);
}
await syncAdmin();

const server = app.listen(PORT, () => console.log(`[web] Shaker écoute sur le port ${PORT}`));
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 8000).unref();
  });
}
