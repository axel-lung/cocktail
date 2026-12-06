# Shaker — cocktail.alng.fr

Application web de cocktails (mobile d'abord) : recettes, « Mon bar » (ce que je peux préparer avec ce que j'ai), shaker surprise, favoris, recettes et ingrédients maison, comptes optionnels.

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
3. **Crée le `.env`** à partir de l'exemple, avec un mot de passe de base aléatoire :
   ```sh
   cd /srv/cocktail
   cp .env.example .env
   sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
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

- **Sans compte** : rien n'est créé tant que la personne ne fait que regarder. À la première modification (bar, favori, recette…), un profil invité est créé et lié au navigateur par un cookie `HttpOnly` valable un an (prolongé à chaque visite).
- **Créer un compte** (pseudo + mot de passe) transforme le profil invité en compte : rien n'est perdu.
- **Se connecter** sur un autre appareil fusionne ce qui a été fait en invité dans le compte.
- Mots de passe hachés avec scrypt ; sessions stockées en base (jeton haché) ; tentatives de connexion limitées.
- Ménage automatique quotidien : sessions expirées, et profils invités sans session (un an sans visite).
- Depuis la feuille « Mon compte » : déconnexion, suppression du compte, ou effacement des données d'un invité.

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
