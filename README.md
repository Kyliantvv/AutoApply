# AutoApply — Générateur de lettres de motivation IA

Application full-stack pour gérer vos candidatures et générer des lettres de motivation personnalisées grâce à Claude (Anthropic).

## Stack

- **Backend** : Node.js + Express + TypeScript + Prisma + PostgreSQL
- **Frontend** : React + Vite + TypeScript + Tailwind CSS
- **IA** : Claude (Anthropic) via `@anthropic-ai/sdk`
- **Infrastructure** : Docker + Docker Compose

## Lancement rapide

### 1. Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installé et lancé
- Une clé API Anthropic ([console.anthropic.com](https://console.anthropic.com))

### 2. Configuration

```bash
cp .env.example .env
```

Ouvrez `.env` et remplacez `sk-ant-your_key_here` par votre vraie clé API Anthropic.

### 3. Lancement

```bash
docker-compose up --build
```

L'application est accessible sur **http://localhost:5173**

Le premier démarrage prend ~2-3 minutes (installation des dépendances + initialisation de la base de données).

## Structure du projet

```
autoapply/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── index.ts
│       ├── prisma.ts
│       ├── services/
│       │   └── claude.ts
│       ├── middleware/
│       │   └── errorHandler.ts
│       └── routes/
│           ├── profile.ts
│           ├── offers.ts
│           ├── coverLetters.ts
│           └── dashboard.ts
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css
        ├── types/
        ├── api/
        ├── components/
        └── pages/
```

## API

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/profile` | Récupérer le profil |
| PUT | `/api/profile` | Créer/mettre à jour le profil |
| GET | `/api/offers` | Lister les offres (filtre: `?status=NEW`) |
| POST | `/api/offers` | Ajouter une offre |
| GET | `/api/offers/:id` | Détail d'une offre |
| PATCH | `/api/offers/:id` | Modifier le statut |
| DELETE | `/api/offers/:id` | Supprimer une offre |
| POST | `/api/offers/:id/generate` | Générer une lettre (appel Claude) |
| GET | `/api/offers/:id/cover-letters` | Lettres d'une offre |
| PUT | `/api/cover-letters/:id` | Modifier une lettre |
| DELETE | `/api/cover-letters/:id` | Supprimer une lettre |
| GET | `/api/dashboard/stats` | Statistiques globales |

## Arrêt

```bash
docker-compose down        # Arrêter les conteneurs
docker-compose down -v     # Arrêter + supprimer les volumes (reset BDD)
```
