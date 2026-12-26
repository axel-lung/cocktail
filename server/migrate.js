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
  {
    id: 2,
    name: 'rôles, recettes et ingrédients maison communs',
    sql: `
      -- admin : gère les comptes (créé au démarrage depuis ADMIN_PASSWORD) ;
      -- manager (gestionnaire) : modifie recettes et ingrédients maison ;
      -- user (utilisateur) : les consulte. Chacun garde son bar, ses favoris, ses réglages.
      ALTER TABLE users ADD COLUMN role text NOT NULL DEFAULT 'user'
        CHECK (role IN ('admin', 'manager', 'user'));
      -- Les comptes existants pouvaient tout modifier : ils deviennent gestionnaires.
      UPDATE users SET role = 'manager' WHERE username IS NOT NULL;

      -- Recettes et ingrédients maison n'appartiennent plus à un compte : on
      -- regroupe ceux de tout le monde. Les identifiants sont aléatoires ; en
      -- cas de doublon, on garde le plus ancien.
      DELETE FROM recipes a USING recipes b
        WHERE a.id = b.id AND (a.created_at, a.user_id::text) > (b.created_at, b.user_id::text);
      ALTER TABLE recipes DROP CONSTRAINT recipes_pkey;
      ALTER TABLE recipes DROP COLUMN user_id;
      ALTER TABLE recipes ADD PRIMARY KEY (id);

      DELETE FROM ingredients a USING ingredients b
        WHERE a.id = b.id AND (a.created_at, a.user_id::text) > (b.created_at, b.user_id::text);
      ALTER TABLE ingredients DROP CONSTRAINT ingredients_pkey;
      ALTER TABLE ingredients DROP COLUMN user_id;
      ALTER TABLE ingredients ADD PRIMARY KEY (id);
    `,
  },
  {
    id: 3,
    name: 'lecture sans compte, tous les comptes gestionnaires',
    sql: `
      -- On consulte désormais le site sans se connecter : le rôle « user » disparaît
      -- et ses comptes deviennent gestionnaires. Les anciens profils invités (sans
      -- pseudo) changent aussi de valeur, mais l'API ne leur donne aucun droit.
      ALTER TABLE users DROP CONSTRAINT users_role_check;
      UPDATE users SET role = 'manager' WHERE role = 'user';
      ALTER TABLE users ALTER COLUMN role SET DEFAULT 'manager';
      ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'manager'));
    `,
  },
  {
    id: 4,
    name: 'photos des cocktails',
    sql: `
      -- À part des recettes : une recette de base peut avoir une photo sans être
      -- modifiée, d'où l'absence de clé étrangère. version : empreinte du fichier.
      CREATE TABLE photos (
        recipe_id  text PRIMARY KEY,
        type       text NOT NULL,
        data       bytea NOT NULL,
        version    text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `,
  },
  {
    id: 5,
    name: 'vidéos des cocktails',
    sql: `
      CREATE TABLE videos (
        recipe_id  text PRIMARY KEY,
        data       bytea NOT NULL,
        version    text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      -- Sans compression (un MP4 l'est déjà) : on lit un morceau sans charger le reste.
      ALTER TABLE videos ALTER COLUMN data SET STORAGE EXTERNAL;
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
