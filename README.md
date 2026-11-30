# 📝 Todo CI/CD : projet d'apprentissage

Une petite appli Todo complète (API Node.js/Express + page web) pour apprendre **Docker** et le **CI/CD avec GitHub Actions**, de bout en bout.

```
 git push ──► CI : lint + tests (Node 20 & 22) ──► build Docker + smoke test
                                                        │
                                       (si main et tout est vert)
                                                        ▼
               CD : build & push image ──► ghcr.io ──► déploiement SSH ──► vérif /health
```

---

## 🗂️ Structure du projet

```
todo-cicd/
├── src/
│   ├── app.js            # routes de l'API (séparées du serveur pour les tests)
│   ├── server.js         # démarrage + arrêt propre (SIGTERM)
│   └── store.js          # stockage en mémoire
├── public/index.html     # interface web
├── tests/app.test.js     # tests Jest + Supertest
├── Dockerfile            # image multi-stage, non-root, healthcheck
├── docker-compose.yml        # lancement local
├── docker-compose.prod.yml   # lancement sur le serveur de prod
└── .github/workflows/
    ├── ci.yml            # intégration continue
    └── cd.yml            # livraison + déploiement continu
```

### L'API

| Méthode | Route             | Rôle                          |
|---------|-------------------|-------------------------------|
| GET     | `/health`         | état de l'appli + version     |
| GET     | `/api/todos`      | liste des todos               |
| POST    | `/api/todos`      | créer `{ "title": "..." }`    |
| PATCH   | `/api/todos/:id`  | modifier `{ "done": true }`   |
| DELETE  | `/api/todos/:id`  | supprimer                     |

---

## Étape 1 : faire tourner l'appli en local (sans Docker)

Prérequis : Node.js 20 ou plus.

```bash
npm install
npm test          # lance les 8 tests + rapport de couverture
npm run lint      # vérifie la qualité du code
npm run dev       # http://localhost:3000 (redémarre à chaque modif)
```

👉 **À retenir :** tout ce que la CI fera, tu peux le faire à la main. La CI ne fait que **lancer automatiquement les mêmes commandes** sur une machine neuve.

---

## Étape 2 : Docker

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build        # construit l'image et lance le conteneur
# → http://localhost:3000  (en bas de page : "Version : local")

docker ps                        # le statut doit passer à "healthy"
docker compose down              # tout arrêter
```

### Ce qu'il faut comprendre dans le `Dockerfile`

- **Multi-stage** : une première étape installe les dépendances, la seconde ne copie que le nécessaire. L'image est plus petite et plus sûre.
- **`npm ci --omit=dev`** : installation exacte (d'après `package-lock.json`), sans Jest ni ESLint en prod.
- **`USER node`** : le conteneur ne tourne pas en root.
- **`HEALTHCHECK`** : Docker interroge `/health` toutes les 30 s.
- **`ARG APP_VERSION`** : le pipeline injecte le hash du commit, ce qui te permet de voir quelle version est en prod.
- **`.dockerignore`** : évite d'envoyer `node_modules`, `.git`, etc. dans l'image.

---

## Étape 3 : la CI sur GitHub

1. Crée un dépôt **vide** sur GitHub (ex. `todo-cicd`).
2. Pousse le projet :
   ```bash
   git init
   git add .
   git commit -m "Premier commit"
   git branch -M main
   git remote add origin https://github.com/TON-PSEUDO/todo-cicd.git
   git push -u origin main
   ```
3. Ouvre l'onglet **Actions** de ton dépôt : le workflow **CI** tourne.

### Ce que fait `ci.yml`

| Job            | Rôle |
|----------------|------|
| `test`         | lint + tests, **en parallèle sur Node 20 et 22** (matrice). Cache npm. Rapport de couverture téléchargeable. |
| `docker-build` | lancé seulement si `test` réussit (`needs: test`). Construit l'image, la démarre et vérifie que `/health` répond (*smoke test*). |

### 🧪 Exercice : casser la CI exprès

C'est **le** moment où tu comprends l'intérêt de la CI.

```bash
git checkout -b casse-tout
```
Dans `src/app.js`, remplace `res.status(201)` par `res.status(200)`, puis :
```bash
git commit -am "Bug volontaire"
git push -u origin casse-tout
```
Ouvre une **Pull Request** sur GitHub : la CI devient rouge ❌ et indique quel test a échoué.

**Bonus pro :** *Settings → Branches → Add rule* sur `main` → coche *Require status checks to pass*. Plus personne ne peut fusionner du code qui casse les tests.

---

## Étape 4 : le CD, publier l'image Docker

Rien à configurer : quand la CI réussit sur `main`, le workflow **CD** :

1. construit l'image avec la version (hash du commit) ;
2. la publie sur **GitHub Container Registry** avec deux tags : `latest` et `abc1234`.

Tu la retrouves dans l'onglet **Packages** de ton profil GitHub. N'importe quelle machine peut alors la lancer :

```bash
docker run -p 3000:3000 ghcr.io/ton-pseudo/todo-cicd:latest
```

> Si le paquet est privé et que tu veux le récupérer sans t'authentifier : *Package settings → Change visibility → Public*.

👉 **À retenir :** on construit l'image **une seule fois**, dans le pipeline, puis on déploie **cette même image** partout. Le serveur de prod ne compile jamais rien.

---

## Étape 5 : déploiement automatique sur un serveur (optionnel)

Il te faut un petit serveur Linux (un VPS à quelques euros par mois chez Hetzner, OVH, Scaleway…) avec Docker installé.

**Sur le serveur :**
```bash
mkdir ~/todo-cicd
# copie docker-compose.prod.yml dans ce dossier (scp ou copier-coller)
# si ton image est privée :
echo TON_TOKEN_GITHUB | docker login ghcr.io -u TON-PSEUDO --password-stdin
```

**Sur ta machine**, crée une clé SSH dédiée au déploiement :
```bash
ssh-keygen -t ed25519 -f deploy_key -N ""
ssh-copy-id -i deploy_key.pub utilisateur@IP_DU_SERVEUR
```

**Sur GitHub**, dans *Settings → Secrets and variables → Actions*, ajoute :

| Secret            | Valeur                                   |
|-------------------|------------------------------------------|
| `DEPLOY_HOST`     | IP ou domaine du serveur                 |
| `DEPLOY_USER`     | utilisateur SSH                          |
| `DEPLOY_SSH_KEY`  | contenu du fichier `deploy_key` (privé)  |

Désormais, chaque push sur `main` (si les tests passent) :
`build → push → SSH → docker compose pull → up -d → vérification de /health` 🎉

Modifie le titre dans `public/index.html`, pousse, et regarde la prod se mettre à jour toute seule. Le numéro de version en bas de page change.

> Sans ces secrets, le job de déploiement est simplement ignoré : l'image est quand même publiée.

**Validation manuelle avant la prod :** *Settings → Environments → production → Required reviewers*. Le pipeline attend alors ton clic avant de déployer : c'est la différence entre *Continuous Delivery* et *Continuous Deployment*.

---

## 🚀 Pour aller plus loin (exercices)

1. **Base de données** : remplace `store.js` par PostgreSQL. Ajoute un service `db` dans `docker-compose.yml`, et un bloc `services: postgres` dans `ci.yml` pour que les tests tournent contre une vraie base.
2. **Environnement de staging** : déploie la branche `develop` sur un second serveur ou un autre port.
3. **Sécurité** : ajoute un job qui scanne l'image avec [Trivy](https://github.com/aquasecurity/trivy-action) et lance `npm audit`.
4. **Rollback** : redéploie un ancien tag (`IMAGE=ghcr.io/...:abc1234 docker compose -f docker-compose.prod.yml up -d`).
5. **Releases** : publie un tag `v1.2.0` quand tu crées un tag Git (`on: push: tags: ['v*']`).
6. **Notifications** : envoie un message Discord ou Slack quand un déploiement échoue.

## 📚 Glossaire express

- **Pipeline** : la suite d'étapes automatiques déclenchée par un événement (push, PR…).
- **Job / step** : un job tourne sur une machine (*runner*) ; il contient des steps (commandes).
- **Artefact** : un fichier produit par le pipeline (rapport, binaire…).
- **Registry** : l'entrepôt d'images Docker (Docker Hub, ghcr.io…).
- **Smoke test** : un test rapide qui vérifie juste que « ça démarre et ça répond ».
- **Secret** : une valeur sensible (clé, mot de passe) stockée chiffrée par GitHub, jamais dans le code.
