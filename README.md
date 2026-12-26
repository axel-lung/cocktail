# Shaker — cocktail.alng.fr

Application web de cocktails (mobile d'abord) : recettes, « Mon bar » (ce que je peux préparer avec ce que j'ai), « Avec quoi ce soir ? » (des idées à partir des seuls ingrédients cochés, sans tenir compte du bar), shaker surprise, favoris, recettes et ingrédients maison. Tout se consulte sans compte, en lecture seule ; les comptes, créés par l'administrateur, sont ceux des gestionnaires qui tiennent le carnet de recettes.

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
3. **Crée le `.env`** à partir de l'exemple, avec un mot de passe de base et un mot de passe admin aléatoires :
   ```sh
   cd /srv/cocktail
   cp .env.example .env
   sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
   sed -i "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$(openssl rand -hex 16)/" .env
   grep ADMIN_PASSWORD .env    # le mot de passe du compte « admin »
   ```
   Tu peux aussi mettre ton propre mot de passe admin (12 caractères minimum, sans `$`).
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

## Comptes, rôles et données

- **Site public en lecture seule** : sans être connecté, on voit tout, recettes et ingrédients maison compris, mais l'API refuse toute écriture (`401`). Pas d'inscription libre.

  | Qui | Peut faire |
  | --- | --- |
  | **Visiteur** (sans compte) | Tout consulter. Son bar, ses favoris et ses réglages restent dans son navigateur. |
  | **Gestionnaire** (tous les comptes) | En plus : modifier n'importe quelle recette, sa photo et sa vidéo, y compris celles du catalogue, et ajouter ou supprimer des recettes et ingrédients maison. Son bar, ses favoris et ses réglages sont enregistrés en base et le suivent sur tous ses appareils. |
  | **Administrateur** (`admin`) | Créer les comptes, redéfinir leur mot de passe, les supprimer. Ne voit que la page d'administration. |

  Les **recettes et ingrédients maison sont communs** à tout le site, tout comme les modifications des recettes du catalogue.
- **Recettes du catalogue modifiées** : la nouvelle version est enregistrée en base (table `recipes`, sous l'identifiant du catalogue) et remplace celle de `shared/catalog.js` pour tout le monde. « Rétablir l'original », sur la page de la recette, l'efface. Elles ne peuvent pas être supprimées depuis le site.
- **Se connecter** : page `/connexion`, accessible depuis le bouton rond en haut de l'accueil. Le bar et les favoris du visiteur ne sont pas mélangés à ceux du compte : on les retrouve en se déconnectant.
- **Compte admin** : pseudo `admin`, mot de passe `ADMIN_PASSWORD` du `.env`, appliqué à chaque démarrage. Pour le changer : modifie le `.env` puis `docker compose up -d` ; l'admin est alors déconnecté de tous ses appareils. Le site refuse de démarrer sans `ADMIN_PASSWORD` (12 caractères minimum).
- **Sur chaque téléphone**, un gestionnaire se connecte une fois avec son pseudo et son mot de passe : la session dure un an (prolongée à chaque visite) dans un cookie `HttpOnly`.
- **Mot de passe** : chaque gestionnaire peut changer le sien depuis « Mon compte » (ses autres appareils sont déconnectés). Si l'admin le redéfinit, la personne est déconnectée partout.
- **Photos** : un gestionnaire importe une photo depuis « Modifier » (ou en créant une recette). Le navigateur la recadre au carré, la réduit à 900 px et la compresse ; elle est enregistrée en base (table `photos`, 1 Mo maximum), donc comprise dans les sauvegardes. Ajouter une photo à une recette du catalogue ne la fait pas passer en « modifiée », et « Rétablir l'original » la garde. Supprimer une recette maison supprime sa photo.
- **Vidéos** : au même endroit, un gestionnaire peut importer une vidéo MP4 (60 Mo maximum, H.264 conseillé pour être lue partout). Sur la page de la recette, elle remplace la photo après 3 secondes, en 16:9 et sans le son ; à la fin la photo revient 3 secondes, puis la vidéo repart. Elle ne démarre pas toute seule si l'appareil demande moins d'animations ou économise les données. Elle est enregistrée telle quelle en base (table `videos`), donc comprise dans les sauvegardes, qui grossissent d'autant, et suit les mêmes règles que la photo. Si un envoi est coupé au bout d'une minute, c'est la limite par défaut de Traefik v3 : augmente `entryPoints.websecure.transport.respondingTimeouts.readTimeout`.
- Supprimer un compte efface son bar, ses favoris et ses réglages ; les recettes maison restent. Supprimer une recette ou un ingrédient maison le retire des favoris et des bars de tous les comptes.
- **Passage aux rôles** (migration 2) : les comptes existants deviennent gestionnaires, et les recettes et ingrédients maison de tous les profils (comptes et anciens invités) sont regroupés dans le carnet commun. Les anciens profils invités n'ont aucun droit de plus qu'un visiteur ; leur bar et leurs favoris rejoignent le compte auquel on se connecte depuis le même navigateur.
- **Fin du rôle « utilisateur »** (migration 3) : les comptes qui l'avaient **deviennent gestionnaires**. Pour lister ceux qui vont gagner ce droit, avant la mise à jour :
  ```sh
  docker exec cocktail-db psql -U cocktail -d cocktail -c "SELECT username FROM users WHERE role = 'user' AND username IS NOT NULL"
  ```
  Supprime depuis la page d'administration ceux qui n'ont pas à modifier les recettes : ils pourront toujours consulter le site sans compte.
- Mots de passe hachés avec scrypt ; sessions stockées en base (jeton haché) ; tentatives de connexion limitées.
- Ménage automatique quotidien : sessions expirées, et profils invités sans session.

## Développement local

Il faut un Postgres accessible (variables standard `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGPORT`, ou `DATABASE_URL`).

```sh
npm install
export DATABASE_URL=postgres://cocktail:motdepasse@localhost:5432/cocktail
export ADMIN_PASSWORD=un-mot-de-passe-admin
npm run migrate
npm run dev:api   # API sur http://localhost:3000
npm run dev       # site sur http://localhost:5173 (les appels /api sont relayés vers :3000)
```

Ou bien `npm run build && npm start` pour servir le site compilé et l'API ensemble sur le port 3000.

## Ajouter un cocktail ou un ingrédient au catalogue

Tout est dans `shared/catalog.js` :

- un ingrédient : une ligne dans `ING` (`id: [nom, groupe, couleur]`) ;
- un cocktail : une ligne `K(...)` dans `COCKTAILS` (identifiant, nom, alcool, catégorie, verre, couleurs, temps, niveau, description, ingrédients `[id, quantité, unité]`, étapes).

Photo du cocktail (facultative) : le plus simple est de l'importer depuis le site. Pour la livrer avec le code, dépose `src/assets/cocktails/<identifiant>.webp` (`.png` et `.jpg` acceptés), par exemple `mojito.webp` ; une photo importée depuis le site passe devant. Rendu idéal : image carrée, verre centré sur environ 75 % de la hauteur, fond transparent ou uni, de la couleur `bg` du cocktail. Sans photo, le verre dessiné s'affiche.

Les identifiants servent de clés en base (bar, favoris, recettes modifiées) : ne renomme pas un identifiant existant. Une recette modifiée depuis le site garde sa version en base : la changer dans `shared/catalog.js` n'a d'effet visible qu'après « Rétablir l'original ». Reconstruis ensuite l'image (`docker compose up -d --build`).

## Polices

Bricolage Grotesque et DM Sans, sous licence SIL Open Font License 1.1 (voir `public/fonts/OFL.txt`).
