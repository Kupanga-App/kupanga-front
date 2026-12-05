# Kupanga Front

Front de **Kupanga**, plateforme de gestion locative propriétaire / locataire (France et République démocratique du
Congo) : annonces et carte, baux et états des lieux signés en ligne, quittances, messagerie temps réel,
notifications. Application **Angular 20** installable (PWA), en ligne sur **https://kupanga-immo.com**.

L'API (Spring Boot) est dans le dépôt [`kupanga-Api`](https://github.com/Kupanga-App/kupanga-Api) ; son README
décrit l'ensemble du serveur.

## Sommaire

1. [Démarrage](#démarrage)
2. [Organisation du code](#organisation-du-code)
3. [Mise en production](#mise-en-production)
4. [Livraison continue (CD)](#livraison-continue-cd)

---

## Démarrage

Prérequis : Node.js 22, npm, et l'API lancée en local (`http://localhost:8089`, voir `GUIDE-DEMARRAGE.md` de l'API).

```bash
npm ci
npm start                                   # http://localhost:4200
npx ng test --watch=false                   # tests unitaires (Karma, Chrome)
npx ng build --configuration production     # construction dans dist/
```

| Environnement | Fichier | API |
|---|---|---|
| Développement | `src/environments/environment.ts` | `http://localhost:8089` |
| Production | `src/environments/environment.prod.ts` | `https://api.kupanga-immo.com` |
| Démo (vidéo) | `src/environments/environment.demo.ts` | environnement de démo isolé |

L'adresse de l'API de production figure aussi dans `ngsw-config.json` (cache hors ligne) : un test vérifie que les
deux restent identiques.

## Organisation du code

- **Angular 20**, composants autonomes, **Signals + services** (sans NgRx), SCSS et jetons CSS
  (`src/styles/_theme.scss`, clair et sombre), icônes Lucide, carte Leaflet + OpenStreetMap.
- `src/app/core/` : authentification et intercepteurs HTTP, navigation, PWA (service worker, cache hors ligne par
  compte), montants et devises, photos (réduction et conversion HEIC avant l'envoi), pages légales, version.
- `src/app/features/` : un dossier par écran (`explorer`, `biens`, `proprietaire`, `locataire`, `documents`,
  `messagerie`, `notifications`, `signature`, `compte`, `landing`, `legal`…).
- `src/app/shared/ui/` : composants maison (en-têtes, feuilles, assistants, signature, galerie, cartes).
- **PWA** : `@angular/service-worker` (build de production seulement), application et polices disponibles hors
  ligne, lectures de l'API gardées 2 jours avec une clé propre au compte et vidées à la déconnexion.

---

## Mise en production

Le front est servi depuis le même serveur que l'API : un **VPS OVHcloud** (Francfort), derrière **Cloudflare**, avec
**Caddy** en entrée. Il tourne dans le conteneur `kupanga-front` (image `ghcr.io/kupanga-app/kupanga-front`).

### Architecture de déploiement

```mermaid
flowchart LR
    U[Navigateur ou PWA installée] -->|"HTTPS kupanga-immo.com"| CF[Cloudflare<br/>DNS, proxy, TLS, HSTS]
    CF -->|"HTTPS 443<br/>+ Authenticated Origin Pulls"| FW
    subgraph VPS["VPS-1 OVHcloud, Francfort"]
        FW[Pare-feu DOCKER-USER<br/>443 : IP Cloudflare seulement] --> CADDY[Caddy]
        CADDY -->|"kupanga-immo.com<br/>(www redirigé)"| FRONT["kupanga-front<br/>nginx non root, port 8080<br/>fichiers Angular en lecture seule"]
        CADDY -->|api.| API[kupanga-api<br/>Spring Boot]
        CADDY -->|fichiers.| S3[(kupanga-stockage<br/>photos, PDF)]
    end
    U -. "appels REST et WebSocket /ws" .-> API
    U -. "photos et liens signés" .-> S3
    U -. tuiles de carte .-> OSM[OpenStreetMap]
    U -. connexion Google .-> GOOGLE[Google Identity]

    classDef client fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    classDef reseau fill:#ffedd5,stroke:#c2410c,color:#7c2d12
    classDef securite fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef front fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef autre fill:#f1f5f9,stroke:#64748b,color:#1e293b
    classDef externe fill:#f3e8ff,stroke:#7e22ce,color:#581c87
    class U client
    class CF reseau
    class FW,CADDY securite
    class FRONT front
    class API,S3 autre
    class OSM,GOOGLE externe
    style VPS fill:#f8fafc,stroke:#475569,stroke-width:2px,color:#0f172a
```

Couleurs : bleu clair = utilisateur, orange = Cloudflare, rouge = protection du serveur, bleu = le front, gris =
reste de la pile (API, stockage), violet = services tiers appelés par le navigateur. Les flèches en pointillé
partent du navigateur : le front n'appelle l'API qu'à travers lui.

**Image** (`Dockerfile`) : construction par Node 22 (`ng build --configuration production`, version injectée par
`APP_VERSION`), puis service par **nginx sans root** (`nginx-unprivileged`, port 8080, système de fichiers en lecture
seule, 64 Mo de mémoire au plus) avec sonde de santé.

**nginx** (`nginx.conf`, `securite.conf`) :

| Fichiers | Cache |
|---|---|
| `index.html`, `ngsw-worker.js`, `ngsw.json`, `safety-worker.js`, `demarrage.js`, `manifest.webmanifest` | `no-cache` : une nouvelle version est vue tout de suite |
| `*.js` et `*.css` à empreinte (`main-ABCD1234.js`), `/media/` | 1 an, `immutable` |
| le reste (images, icônes) | 1 heure |

nginx ajoute à chaque réponse `Content-Security-Policy` (scripts limités à nos fichiers et au bouton Google) et
`Permissions-Policy` (géolocalisation autorisée pour le repère sur la carte, caméra, micro et paiement coupés) ;
Caddy ajoute `X-Frame-Options`, `X-Content-Type-Options` et `Referrer-Policy`, et Cloudflare le HSTS. Les routes Angular
renvoient `index.html`. Le service worker ne prend pas en charge `/cdn-cgi/**` (pages techniques de Cloudflare).

**Version en ligne** : affichée dans Compte (« Informations légales ») et en bas des pages légales.

---

## Livraison continue (CD)

Le front se livre comme l'API, mais **séparément** : sa propre étiquette, sa propre image, sa propre validation.
Rien ne part en production sur un simple push : il faut une **étiquette de version** et une **validation manuelle**.

```mermaid
flowchart TD
    DEV([Commit fusionné sur main]) --> TAG["git tag vX.Y.Z<br/>git push origin vX.Y.Z"]
    TAG --> CI["1. Tests et construction<br/>npm ci, ng test (Chrome headless)<br/>ng build --configuration production"]
    CI -->|échec| STOP1([Arrêt : rien n'est publié])
    CI -->|vert| CTRL{"2. Contrôles<br/>format vX.Y.Z<br/>commit présent sur main<br/>version jamais publiée"}
    CTRL -->|non| STOP2([Arrêt])
    CTRL -->|oui| IMG["Image Docker (Node puis nginx)<br/>ghcr.io/kupanga-app/kupanga-front:vX.Y.Z<br/>+ empreinte sha256 affichée"]
    IMG --> GATE{{"3. Validation manuelle<br/>environnement GitHub « production »<br/>relecteur obligatoire"}}
    GATE -->|refusée| STOP3([Arrêt : image publiée, serveur inchangé])
    GATE -->|approuvée| SSH["4. SSH vers l'utilisateur deploiement<br/>clé limitée à kupanga-deployer<br/>commande « front vX.Y.Z »"]
    SSH --> DEPLOY["kupanga-deployer sur le serveur<br/>une mise en service à la fois<br/>docker pull puis docker compose up front"]
    DEPLOY --> HEALTH{"État « healthy »<br/>en moins de 5 min ?"}
    HEALTH -->|oui| OK["Nouvelle version en ligne<br/>les PWA installées la proposent<br/>(bandeau « nouvelle version »)"]
    HEALTH -->|non| ROLLBACK["Retour automatique<br/>à la version précédente"]
    ROLLBACK --> FAIL([Workflow en échec : alerte GitHub])

    MANUEL(["Workflow « Revenir à une version du front »<br/>lancé à la main"]) --> GATE2{{"Validation manuelle<br/>« production »"}}
    GATE2 --> SSH2["Image existante, sans reconstruction<br/>SSH : « front vA.B.C »"]
    SSH2 --> DEPLOY

    classDef humain fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    classDef github fill:#e5e7eb,stroke:#374151,color:#111827
    classDef controle fill:#fef9c3,stroke:#a16207,color:#713f12
    classDef serveur fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef succes fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef echec fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class DEV,TAG,MANUEL humain
    class CI,IMG github
    class CTRL,GATE,GATE2,HEALTH controle
    class SSH,SSH2,DEPLOY serveur
    class OK succes
    class STOP1,STOP2,STOP3,ROLLBACK,FAIL echec
```

Couleurs : bleu clair = action humaine, gris = GitHub Actions, jaune = contrôle ou validation, bleu = serveur,
vert = succès, rouge = arrêt ou retour arrière.

| Workflow | Déclencheur | Rôle |
|---|---|---|
| `livraison.yml` (« Livraison front ») | étiquette `vX.Y.Z` | Tests et construction → image `ghcr.io` → validation manuelle → mise en service |
| `revenir-version.yml` (« Revenir à une version du front ») | à la main (« Run workflow », version à saisir) | Remet en service une image déjà publiée, sans reconstruction |

Le dépôt du front n'a pas d'intégration continue sur chaque push : les tests tournent à chaque livraison. Lancez
`npx ng test --watch=false` avant de pousser.

**Règles de la livraison**

- **Une version publiée ne se reconstruit jamais** : une correction donne une nouvelle version (`v0.1.3`).
- **L'étiquette doit désigner un commit de `main`.**
- **Personne ne se connecte au serveur pour livrer** : GitHub Actions utilise une clé SSH dédiée (secret de
  l'environnement `production`), forcée sur la commande `kupanga-deployer`, qui n'accepte que `front vX.Y.Z`.
- **Retour arrière sans risque pour les données** : le front n'a pas de base ; revenir à une version précédente
  est toujours possible par « Revenir à une version du front ».
- **PWA** : après une livraison, les applications installées téléchargent la nouvelle version en arrière-plan et
  proposent de recharger (`index.html` et `ngsw.json` ne sont jamais mis en cache par nginx ni Cloudflare).
- **Front et API** : quand une fonctionnalité change le contrat de l'API, livrer **l'API d'abord**, puis le front.

Livrer une nouvelle version du front :

```bash
git switch main && git pull
npx ng test --watch=false
git tag v0.1.3
git push origin v0.1.3
# GitHub → Actions → « Livraison front » → Review deployments → production → Approve and deploy
```

Retour arrière : GitHub → Actions → « Revenir à une version du front » → **Run workflow** → version (par exemple
`v0.1.1`) → valider l'environnement `production`.
