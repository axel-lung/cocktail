# Shaker — cocktail.alng.fr

Application web de cocktails (mobile d'abord) : recettes, « Mon bar » (ce que je peux préparer avec ce que j'ai), shaker surprise, favoris, recettes et ingrédients maison. Site privé : il faut un compte pour l'utiliser, et les données sont enregistrées en base pour être retrouvées sur tous les appareils.

- **Front** : React 18 + Vite (dossier `src/`), polices auto-hébergées (`public/fonts/`).
- **API** : Node 22 + Express (dossier `server/`), base **PostgreSQL 16**.
- **Catalogue** : `shared/catalog.js` (ingrédients, cocktails, kits), utilisé à la fois par le site et par l'API.

## Mise en ligne sur le serveur

Prérequis (les mêmes que pour mounty) : Docker Engine 25+ avec Compose v2, et le Traefik déjà en place sur le réseau externe `traefik` (entrypoint `websecure`, résolveur ACME `myresolver`).

1. **DNS** : fais pointer `cocktail.alng.fr` (enregistrement A/AAAA) vers le serveur.
2. **Copie le dossier** sur le serveur (sans `node_modules` ni `dist`), par exemple :
   ```sh
   rsync -av --exclude node_modules --exclude dist ./ serveur:/srv/cocktail/
   ```
3. **Crée le `.env`** à partir de l'exemple, avec un mot de passe de base et un code d'invitation aléatoires :
   ```sh
   cd /srv/cocktail
   cp .env.example .env
   sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
   sed -i "s/^INVITE_CODE=.*/INVITE_CODE=$(openssl rand -hex 8)/" .env
   grep INVITE_CODE .env    # le code à saisir pour créer ton compte
   ```
4. **Lance** :
   ```sh
   docker compose up -d --build
   ```
5. **Vérifie** :
   ```sh
   docker compose ps                     # cocktail-migrate « exited (0) », cocktail-web « healthy »
   curl -s https://cocktail.alng.fr/api/health
   docker compose logs -f cocktail-web
   ```

Trois services seulement : `cocktail-db` (Postgres), `cocktail-migrate` (crée/met à jour les tables puis s'arrête) et `cocktail-web` (site + API sur le port 3000, exposé uniquement via Traefik). Pas de worker ni de service de sauvegarde.

### Mettre à jour

Recopie les fichiers puis :

```sh
docker compose up -d --build
```

Les migrations sont rejouées à chaque démarrage : elles n'appliquent que ce qui manque.

### Sauvegarder / restaurer à la main

```sh
# sauvegarde
docker exec cocktail-db pg_dump -U cocktail -Fc cocktail > cocktail-$(date +%F).dump
# restauration
docker exec -i cocktail-db pg_restore -U cocktail -d cocktail --clean --if-exists < cocktail-AAAA-MM-JJ.dump
```

## Comptes et données

- **Site privé** : sans être connecté, on ne voit que l'écran de connexion, et l'API refuse toute lecture ou écriture de données (`401`).
- **Créer un compte** (pseudo + mot de passe) demande le code d'invitation `INVITE_CODE` du `.env`. Sans code dans le `.env`, l'onglet « Créer un compte » disparaît et les inscriptions sont fermées. Après avoir changé le code, relance avec `docker compose up -d`.
- **Sur chaque téléphone**, connecte-toi une fois avec ton pseudo et ton mot de passe : la session dure un an (prolongée à chaque visite) dans un cookie `HttpOnly`. Bar, favoris, préférences, recettes et ingrédients maison sont en base et identiques sur tous les appareils.
- **Anciens profils invités** (créés avant que le site devienne privé) : ils ne donnent plus accès à rien, mais leurs données restent rattachées au navigateur. Créer un compte depuis ce navigateur les conserve ; s'y connecter à un compte existant les fusionne dans le compte.
- Mots de passe hachés avec scrypt ; sessions stockées en base (jeton haché) ; tentatives de connexion et d'inscription limitées.
- Ménage automatique quotidien : sessions expirées, et profils invités sans session.
- Depuis la feuille « Mon compte » : couleur de l'app, déconnexion, suppression du compte.

## Développement local

Il faut un Postgres accessible (variables standard `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGPORT`, ou `DATABASE_URL`).

```sh
npm install
export DATABASE_URL=postgres://cocktail:motdepasse@localhost:5432/cocktail
npm run migrate
npm run dev:api   # API sur http://localhost:3000
npm run dev       # site sur http://localhost:5173 (les appels /api sont relayés vers :3000)
```

Ou bien `npm run build && npm start` pour servir le site compilé et l'API ensemble sur le port 3000.

## Ajouter un cocktail ou un ingrédient au catalogue

Tout est dans `shared/catalog.js` :

- un ingrédient : une ligne dans `ING` (`id: [nom, groupe, couleur]`) ;
- un cocktail : une ligne `K(...)` dans `COCKTAILS` (identifiant, nom, alcool, catégorie, verre, couleurs, temps, niveau, description, ingrédients `[id, quantité, unité]`, étapes).

Les identifiants servent de clés en base (bar, favoris) : ne renomme pas un identifiant existant. Reconstruis ensuite l'image (`docker compose up -d --build`).

## Polices

Bricolage Grotesque et DM Sans, sous licence SIL Open Font License 1.1 (voir `public/fonts/OFL.txt`).
