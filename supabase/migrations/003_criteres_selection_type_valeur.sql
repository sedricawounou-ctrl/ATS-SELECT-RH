-- Migration 003 : Lot 3 — colonnes supplémentaires sur criteres_selection
--
-- La migration 001 a cree la table criteres_selection avec :
--   id, offre_id, critere (text), est_obligatoire (boolean), created_at
--
-- Le design (docs/03-design.md) prevoit pour chaque critere :
--   un libelle, une valeur attendue et un type (diplome / experience / competence).
--
-- Cette migration ajoute les colonnes manquantes sans renommer les existantes
-- pour eviter toute casse ascendante.

ALTER TABLE criteres_selection
    ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'competence';

ALTER TABLE criteres_selection
    ADD COLUMN IF NOT EXISTS valeur_attendue text;

-- Index pour faciliter la recherche par type de critere
CREATE INDEX IF NOT EXISTS idx_criteres_selection_type ON criteres_selection(type);

-- Fin de la migration 003
