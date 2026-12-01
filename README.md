# ATS Select RH — ATS de recrutement (MVP)

Application de suivi des candidatures (ATS) pour petites et moyennes entreprises.
Construite avec Next.js (App Router, TypeScript, Tailwind CSS), Supabase et Upstash Redis.
Interface entièrement en français.

## Lancer le projet en local

### Prérequis
- Node.js 20 ou plus récent
- Un projet Supabase (base PostgreSQL + Auth + Storage)
- Une instance Upstash Redis (optionnel mais recommandé)

### Installation

```powershell
cd "C:\Users\ADM COMPUTER INFOS\MesProjets\ats-select-rh-app\nextjs"
npm install
```

### Configuration

1. Copier le fichier d'exemple :
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. Ouvrir `.env.local` et remplir les valeurs (voir docs/actions-utilisateur.md).
3. Exécuter les migrations SQL dans l'éditeur SQL de Supabase :
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_criteres_selection_type_valeur.sql`
4. Créer les buckets Supabase Storage : `cvs` (privé), `lettres-motivation` (privé), `images-offres` (public en lecture).

### Lancer en développement

```powershell
npm run dev
```

Ouvrir http://localhost:3000 dans le navigateur.

### Build de production

```powershell
npm run build
npm run start
```

## Structure du projet

Voir docs/02-architecture.md section 15.

## Déploiement

Voir docs/05-deploiement.md et docs/actions-utilisateur.md.
