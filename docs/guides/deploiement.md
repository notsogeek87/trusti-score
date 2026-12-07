# Déploiement sur Hyperfluid

> **Pour qui / Pourquoi** : pour comprendre comment une modification arrive en
> production sur https://trusti-score.eu, et quoi vérifier quand un déploiement échoue.

## Chaîne de déploiement

1. Push (ou merge) sur `main`.
2. Le workflow `.github/workflows/hyperfluid-image.yml` construit l'image Docker
   (`Dockerfile`), vérifie qu'elle charge ses dépendances, la publie sur
   `ghcr.io/notsogeek87/trusti-score`, puis crée le tag `hyperfluid-v1.0.N`.
3. Hyperfluid suit ces tags (`hyperfluid.toml`) et redéploie le site.

Les fichiers `.md` et les workflows ponctuels (`seed-config.yml`, `qr-liens.yml`)
ne déclenchent pas de construction.

```toml
# hyperfluid.toml
[containers.trusti-score.image]
repository = "ghcr.io/notsogeek87/trusti-score"
tag        = "{git_version}"
```

## Contenu de l'image

- `backend/server.js` (API Express, port 3000) et ses dépendances ;
- les pages `*.html`, `robots.txt` et `assets/`, servies depuis `/app/public` ;
- `deploy/hyperfluid/hosting.js` : mention « Hébergé en France par Hyperfluid »,
  présente uniquement dans cette image.

## Variables d'environnement (côté Hyperfluid)

```env
DATABASE_URL=...   # adresse PostgreSQL ou bloc JSON fourni par Hyperfluid
PORT=3000
NODE_ENV=production
```

## Base de données

Les tables sont créées au démarrage. Sur une base vide, la configuration de
`backend/seed-config.json` est insérée (générée une fois par le workflow
`seed-config.yml`). Voir [la référence API](../api/README.md).

## Tester en local

```bash
cd backend
cp .env.example .env   # renseigner DATABASE_URL
npm install
npm start              # http://localhost:3001
```

## Filtrage géographique sur Hyperfluid

L’image active le filtrage des pages web pour les adresses IP de Chine (CN), de Hong Kong (HK) et de Singapour (SG). Pour le désactiver, définissez `GEO_BLOCK_COUNTRIES=off` dans les variables du conteneur Hyperfluid et appliquez la configuration. Pour le réactiver, définissez `GEO_BLOCK_COUNTRIES=CN,HK,SG`. Les routes API et les sondes de santé restent accessibles.

Le filtrage local utilise les données GeoLite2 de MaxMind, disponibles sur <https://www.maxmind.com/>.
