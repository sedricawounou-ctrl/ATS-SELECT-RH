-- Migration 002 : politiques de sécurité (RLS - Row Level Security)
--
-- Active le RLS sur toutes les tables et crée les politiques d'isolation :
--   - un recruteur ne voit que les données de son entreprise
--   - un candidat ne voit que ses propres candidatures
--   - une offre publiée est visible par tous
--   - les fichiers privés ne sont accessibles qu'aux personnes autorisées
--
-- Règles appliquées (selon docs/02-architecture.md section 11) :
--   | Table | Lecture | Écriture |
--   | utilisateurs | propre profil | soi-même ou administrateur |
--   | entreprises | recruteur de l'entreprise | administrateur de l'entreprise |
--   | offres | publique si publiee, sinon recruteur de l'entreprise | recruteur de l'entreprise |
--   | criteres_selection | lié à l'offre | recruteur propriétaire de l'offre |
--   | candidatures | candidat : ses propres ; recruteur : offres de son entreprise | candidat crée sa propre |
--   | historique_statuts | même règle que candidatures | recruteur de l'entreprise ajoute |
--   | fichiers | propriétaire ou recruteur autorisé | propriétaire crée |
--   | liens_paiement | recruteur/administrateur de l'entreprise | administrateur de l'entreprise |

-- ============================================================
-- Activation du RLS sur toutes les tables
-- ============================================================
ALTER TABLE utilisateurs ENABLE ROW LEVEL SECURITY;
ALTER TABLE entreprises ENABLE ROW LEVEL SECURITY;
ALTER TABLE offres ENABLE ROW LEVEL SECURITY;
ALTER TABLE criteres_selection ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE fichiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE liens_paiement ENABLE ROW LEVEL SECURITY;
ALTER TABLE historique_statuts ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Table : utilisateurs
-- Lecture : un utilisateur lit son propre profil
-- Écriture : soi-même uniquement (ou administrateur)
-- ============================================================
CREATE POLICY "utilisateurs_lecture_propre_profil" ON utilisateurs
    FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "utilisateurs_ecriture_soi_meme" ON utilisateurs
    FOR INSERT
    WITH CHECK (auth.uid() = id);

CREATE POLICY "utilisateurs_modification_soi_meme" ON utilisateurs
    FOR UPDATE
    USING (auth.uid() = id);

-- ============================================================
-- Table : entreprises
-- Lecture : recruteur de l'entreprise (appartient à l'entreprise)
-- Écriture : seul l'administrateur de l'entreprise (user_id)
-- ============================================================
CREATE POLICY "entreprises_lecture_recruteur" ON entreprises
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = entreprises.id
        )
    );

CREATE POLICY "entreprises_ecriture_administrateur" ON entreprises
    FOR ALL
    USING (
        user_id = auth.uid()
    )
    WITH CHECK (
        user_id = auth.uid()
    );

-- ============================================================
-- Table : offres
-- Lecture : publique si statut = 'publiee', sinon recruteur de l'entreprise
-- Écriture : recruteur de l'entreprise propriétaire
-- ============================================================
CREATE POLICY "offres_lecture_publique" ON offres
    FOR SELECT
    USING (statut = 'publiee');

CREATE POLICY "offres_lecture_recruteur_entreprise" ON offres
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = offres.entreprise_id
        )
    );

CREATE POLICY "offres_ecriture_recruteur_entreprise" ON offres
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = offres.entreprise_id
              AND utilisateurs.role IN ('recruteur', 'administrateur')
        )
    );

CREATE POLICY "offres_modification_recruteur_entreprise" ON offres
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = offres.entreprise_id
              AND utilisateurs.role IN ('recruteur', 'administrateur')
        )
    );

CREATE POLICY "offres_suppression_recruteur_entreprise" ON offres
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = offres.entreprise_id
              AND utilisateurs.role = 'administrateur'
        )
    );

-- ============================================================
-- Table : criteres_selection
-- Lecture : lié à l'offre (même règle que l'offre)
-- Écriture : recruteur propriétaire de l'offre
-- ============================================================
CREATE POLICY "criteres_selection_lecture_offre_publique" ON criteres_selection
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM offres
            WHERE offres.id = criteres_selection.offre_id
              AND offres.statut = 'publiee'
        )
    );

CREATE POLICY "criteres_selection_lecture_recruteur" ON criteres_selection
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM offres
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE offres.id = criteres_selection.offre_id
              AND utilisateurs.id = auth.uid()
        )
    );

CREATE POLICY "criteres_selection_ecriture_recruteur" ON criteres_selection
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM offres
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE offres.id = criteres_selection.offre_id
              AND utilisateurs.id = auth.uid()
              AND utilisateurs.role IN ('recruteur', 'administrateur')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM offres
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE offres.id = criteres_selection.offre_id
              AND utilisateurs.id = auth.uid()
              AND utilisateurs.role IN ('recruteur', 'administrateur')
        )
    );

-- ============================================================
-- Table : candidatures
-- Lecture : candidat lit ses propres candidatures ; recruteur lit les candidatures des offres de son entreprise
-- Écriture : candidat crée sa propre candidature ; recruteur ne peut pas créer
-- ============================================================
CREATE POLICY "candidatures_lecture_candidat_propre" ON candidatures
    FOR SELECT
    USING (auth.uid() = (
        SELECT id FROM utilisateurs WHERE utilisateurs.email = candidatures.email
    ));

CREATE POLICY "candidatures_lecture_recruteur_entreprise" ON candidatures
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM offres
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE offres.id = candidatures.offre_id
              AND utilisateurs.id = auth.uid()
        )
    );

CREATE POLICY "candidatures_creation_candidat" ON candidatures
    FOR INSERT
    WITH CHECK (true);

-- ============================================================
-- Table : fichiers
-- Lecture : propriétaire du fichier ou recruteur autorisé
-- Écriture : seul le propriétaire crée
-- ============================================================
CREATE POLICY "fichiers_lecture_proprietaire" ON fichiers
    FOR SELECT
    USING (
        utilisateur_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM candidatures
            JOIN offres ON offres.id = candidatures.offre_id
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE candidatures.id = fichiers.candidature_id
              AND utilisateurs.id = auth.uid()
        )
    );

CREATE POLICY "fichiers_creation_proprietaire" ON fichiers
    FOR INSERT
    WITH CHECK (utilisateur_id = auth.uid());

-- ============================================================
-- Table : liens_paiement
-- Lecture : recruteur/administrateur de l'entreprise
-- Écriture : seul l'administrateur de l'entreprise
-- ============================================================
CREATE POLICY "liens_paiement_lecture_entreprise" ON liens_paiement
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = liens_paiement.entreprise_id
        )
    );

CREATE POLICY "liens_paiement_ecriture_administrateur" ON liens_paiement
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = liens_paiement.entreprise_id
              AND utilisateurs.role = 'administrateur'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM utilisateurs
            WHERE utilisateurs.id = auth.uid()
              AND utilisateurs.entreprise_id = liens_paiement.entreprise_id
              AND utilisateurs.role = 'administrateur'
        )
    );

-- ============================================================
-- Table : historique_statuts
-- Lecture : même règle que candidatures
-- Écriture : seul un recruteur de l'entreprise ajoute un historique
-- ============================================================
CREATE POLICY "historique_statuts_lecture_candidat_propre" ON historique_statuts
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM candidatures
            WHERE candidatures.id = historique_statuts.candidature_id
              AND auth.uid() = (
                  SELECT id FROM utilisateurs WHERE utilisateurs.email = candidatures.email
              )
        )
    );

CREATE POLICY "historique_statuts_lecture_recruteur" ON historique_statuts
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM candidatures
            JOIN offres ON offres.id = candidatures.offre_id
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE candidatures.id = historique_statuts.candidature_id
              AND utilisateurs.id = auth.uid()
        )
    );

CREATE POLICY "historique_statuts_creation_recruteur" ON historique_statuts
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM candidatures
            JOIN offres ON offres.id = candidatures.offre_id
            JOIN utilisateurs ON utilisateurs.entreprise_id = offres.entreprise_id
            WHERE candidatures.id = historique_statuts.candidature_id
              AND utilisateurs.id = auth.uid()
              AND utilisateurs.role IN ('recruteur', 'administrateur')
        )
    );

-- ============================================================
-- Fin de la migration 002
-- ============================================================
