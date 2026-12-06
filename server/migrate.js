// Applique les migrations dans l'ordre, une seule fois chacune.
// Lancé par le service cocktail-migrate avant le démarrage du site.
import { pool } from './db.js';

const MIGRATIONS = [
  {
    id: 1,
    name: 'schema initial',
    sql: `
      CREATE TABLE users (
        id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        username      text,
        password_hash text,
        stock         text[] NOT NULL DEFAULT '{}',
        favs          text[] NOT NULL DEFAULT '{}',
        prefs         jsonb  NOT NULL DEFAULT '{}'::jsonb,
        created_at    timestamptz NOT NULL DEFAULT now(),
        updated_at    timestamptz NOT NULL DEFAULT now()
      );
      CREATE UNIQUE INDEX users_username_lower ON users (lower(username));

      CREATE TABLE sessions (
        token_hash text PRIMARY KEY,
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX sessions_user ON sessions (user_id);
      CREATE INDEX sessions_expires ON sessions (expires_at);

      CREATE TABLE ingredients (
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        id         text NOT NULL,
        name       text NOT NULL,
        grp        text NOT NULL,
        color      text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, id)
      );

      CREATE TABLE recipes (
        user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        id         text NOT NULL,
        data       jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, id)
      );
    `,
  },
];

async function main() {
  const client = await pool.connect();
  try {
    // Un seul migrateur à la fois, même si plusieurs conteneurs démarrent.
    await client.query('SELECT pg_advisory_lock(727274)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      id integer PRIMARY KEY, name text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    const { rows } = await client.query('SELECT id FROM schema_migrations');
    const done = new Set(rows.map((r) => r.id));
    let applied = 0;
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      await client.query('BEGIN');
      try {
        await client.query(m.sql);
        await client.query('INSERT INTO schema_migrations (id, name) VALUES ($1, $2)', [m.id, m.name]);
        await client.query('COMMIT');
        applied++;
        console.log(`[migrate] ${m.id} — ${m.name} : appliquée`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }
    console.log(applied ? `[migrate] ${applied} migration(s) appliquée(s)` : '[migrate] base à jour');
  } finally {
    await client.query('SELECT pg_advisory_unlock(727274)').catch(() => {});
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('[migrate] échec :', err);
  process.exit(1);
});
