-- Migration 001 : schéma initial de l'application ATS Select RH (ATS de recrutement - MVP)
--
-- Tables créées :
--   utilisateurs, entreprises, offres, criteres_selection, candidatures,
--   fichiers, liens_paiement, historique_statuts
--
-- Conventions :
--   - noms de tables et colonnes en snake_case (minuscules, underscores)
--   - id en uuid (clé primaire) sur toutes les tables
--   - created_at en timestamptz sur toutes les tables
--   - clés étrangères référençant les tables appropriées
--
-- Note : les tables utilisateurs et entreprises ont une dépendance circulaire
-- (utilisateurs.entreprise_id -> entreprises, entreprises.user_id -> utilisateurs).
-- Les clés étrangères sont donc ajoutées après la création des tables.

-- ============================================================
-- 1. utilisateurs — profils liés aux comptes Supabase Auth
-- ============================================================
CREATE TABLE utilisateurs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    nom_complet text,
    telephone text,
    role text NOT NULL CHECK (role IN ('candidat', 'recruteur', 'administrateur')),
    entreprise_id uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. entreprises — une entreprise par recruteur/administrateur
-- ============================================================
CREATE TABLE entreprises (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nom text NOT NULL,
    email text,
    adresse text,
    site_web text,
    logo_url text,
    user_id uuid,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. offres — offres d'emploi publiées ou en brouillon
-- ============================================================
CREATE TABLE offres (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entreprise_id uuid NOT NULL REFERENCES entreprises(id),
    titre text NOT NULL,
    description text NOT NULL,
    localisation text NOT NULL,
    statut text NOT NULL CHECK (statut IN ('brouillon', 'publiee', 'archivee')) DEFAULT 'brouillon',
    image_url text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 4. criteres_selection — critères obligatoires d'une offre
-- ============================================================
CREATE TABLE criteres_selection (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    offre_id uuid NOT NULL REFERENCES offres(id) ON DELETE CASCADE,
    critere text NOT NULL,
    est_obligatoire boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 5. candidatures — une candidature par candidat et par offre
-- ============================================================
CREATE TABLE candidatures (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    offre_id uuid NOT NULL REFERENCES offres(id),
    nom text NOT NULL,
    email text NOT NULL,
    telephone text,
    cv_url text,
    lettre_url text,
    preselection boolean NOT NULL DEFAULT false,
    statut text NOT NULL CHECK (statut IN ('a_traiter', 'entretien', 'accepte', 'refuse')) DEFAULT 'a_traiter',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 6. fichiers — catalogue des fichiers uploadés (audit et RGPD)
-- ============================================================
CREATE TABLE fichiers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    candidature_id uuid REFERENCES candidatures(id) ON DELETE CASCADE,
    utilisateur_id uuid REFERENCES utilisateurs(id),
    type_fichier text NOT NULL CHECK (type_fichier IN ('cv', 'lettre_motivation', 'image_offre')),
    url text NOT NULL,
    taille integer,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 7. liens_paiement — liens de paiement de l'agrégateur du client
-- ============================================================
CREATE TABLE liens_paiement (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entreprise_id uuid NOT NULL REFERENCES entreprises(id),
    titre text NOT NULL,
    url_lien text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 8. historique_statuts — trace de chaque changement de statut
-- ============================================================
CREATE TABLE historique_statuts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    candidature_id uuid NOT NULL REFERENCES candidatures(id) ON DELETE CASCADE,
    ancien_statut text,
    nouveau_statut text NOT NULL,
    commentaire text,
    recruteur_id uuid REFERENCES utilisateurs(id),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- Clés étrangères circulaires (utilisateurs <-> entreprises)
-- ============================================================
ALTER TABLE utilisateurs
    ADD CONSTRAINT fk_utilisateurs_entreprise_id
    FOREIGN KEY (entreprise_id) REFERENCES entreprises(id);

ALTER TABLE entreprises
    ADD CONSTRAINT fk_entreprises_user_id
    FOREIGN KEY (user_id) REFERENCES utilisateurs(id);

-- ============================================================
-- Index pour optimiser les requêtes courantes
-- ============================================================
CREATE INDEX idx_utilisateurs_entreprise_id ON utilisateurs(entreprise_id);
CREATE INDEX idx_offres_entreprise_id ON offres(entreprise_id);
CREATE INDEX idx_offres_statut ON offres(statut);
CREATE INDEX idx_criteres_selection_offre_id ON criteres_selection(offre_id);
CREATE INDEX idx_candidatures_offre_id ON candidatures(offre_id);
CREATE INDEX idx_candidatures_statut ON candidatures(statut);
CREATE INDEX idx_candidatures_preselection ON candidatures(preselection);
CREATE INDEX idx_fichiers_candidature_id ON fichiers(candidature_id);
CREATE INDEX idx_fichiers_utilisateur_id ON fichiers(utilisateur_id);
CREATE INDEX idx_liens_paiement_entreprise_id ON liens_paiement(entreprise_id);
CREATE INDEX idx_historique_statuts_candidature_id ON historique_statuts(candidature_id);

-- ============================================================
-- Fin de la migration 001
-- ============================================================
