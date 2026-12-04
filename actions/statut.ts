'use server'

import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'
import { journaliser } from '@/lib/journal'

type NouveauStatut = 'a_traiter' | 'entretien' | 'accepte' | 'refuse'

interface StatutCandidature {
  id: string
  statut: NouveauStatut | string
  offre_id: string
  entreprise_id: string
}

/**
 * Vérifie que l'utilisateur connecté est un recruteur ou un administrateur.
 * Lance une erreur sinon.
 */
async function verifierDroitsRecruteur(utilisateur: { role: string | null; abonnement_bloque?: boolean }) {
  if (utilisateur.role !== 'recruteur' && utilisateur.role !== 'administrateur') {
    throw new Error("Seul un recruteur ou un administrateur peut modifier une candidature.")
  }
  if (utilisateur.abonnement_bloque) {
    throw new Error("Votre période d'essai ou votre abonnement est terminé. Abonnez-vous pour continuer.")
  }
}

/**
 * Mappe un libellé de statut affiché (français) vers la valeur stockée en base.
 */
function statutLibelleVersValeur(libelle: string): NouveauStatut | null {
  const mapping: Record<string, NouveauStatut> = {
    'À traiter': 'a_traiter',
    Entretien: 'entretien',
    Accepté: 'accepte',
    Refusé: 'refuse',
  }
  return mapping[libelle] ?? null
}

/**
 * Server Action : changerStatutCandidature
 *
 * Change le statut d'une candidature, vérifie que le recruteur appartient
 * à la même entreprise que la candidature, et ajoute une ligne dans
 * la table historique_statuts.
 *
 * Paramètres :
 *   candidatureId (string) : identifiant de la candidature
 *   nouveauStatut (string) : libellé du nouveau statut (À traiter, Entretien, Accepté, Refusé)
 *   commentaire (string, optionnel) : commentaire du recruteur
 *   recruteurId (string) : identifiant du recruteur connecté
 *
 * Retour : { success: boolean, erreur?: string }
 */
export async function changerStatutCandidature(
  candidatureId: string,
  nouveauStatutLibelle: string,
  commentaire: string,
  recruteurId: string
) {
  if (!candidatureId) {
    return { success: false, erreur: 'Identifiant de la candidature manquant.' }
  }

  const nouveauStatut = statutLibelleVersValeur(nouveauStatutLibelle)
  if (!nouveauStatut) {
    return {
      success: false,
      erreur: "Statut invalide. Valeurs attendues : À traiter, Entretien, Accepté, Refusé.",
    }
  }

  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) {
    return { success: false, erreur: 'Vous devez être connecté pour modifier une candidature.' }
  }

  await verifierDroitsRecruteur(utilisateur)

  const supabase = createSupabaseServerClient()

  // --------------------------------------------------------------------------
  // 1. Récupération de la candidature avec vérification de l'entreprise
  //    (RLS + vérification côté serveur : le recruteur doit appartenir
  //    à la même entreprise que la candidature)
  // --------------------------------------------------------------------------
  const { data: candidature, error: fetchError } = await supabase
    .from('candidatures')
    .select('id, statut, offre_id, offres(entreprise_id)')
    .eq('id', candidatureId)
    .single()

  if (fetchError || !candidature) {
    return { success: false, erreur: 'Candidature introuvable.' }
  }

  const entrepriseId = (candidature as any).offres?.entreprise_id

  if (!utilisateur.entreprise_id || utilisateur.entreprise_id !== entrepriseId) {
    return {
      success: false,
      erreur: "Vous ne pouvez modifier que les candidatures de votre propre entreprise.",
    }
  }

  // --------------------------------------------------------------------------
  // 2. Mise à jour du statut de la candidature
  // --------------------------------------------------------------------------
  const ancienStatut = candidature.statut as string

  if (ancienStatut === nouveauStatut) {
    // Aucun changement : on ne crée pas d'entrée dans l'historique
    return { success: true }
  }

  const { error: updateError } = await supabase
    .from('candidatures')
    .update({
      statut: nouveauStatut,
      updated_at: new Date().toISOString(),
    })
    .eq('id', candidatureId)

  if (updateError) {
    return {
      success: false,
      erreur: updateError.message || 'Erreur lors de la mise à jour du statut.',
    }
  }

  await journaliser({
    acteur: utilisateur,
    action: 'candidature_statut_modifie',
    cibleType: 'candidature',
    cibleId: candidatureId,
    entrepriseId: utilisateur.entreprise_id,
    details: { de: ancienStatut, vers: nouveauStatut },
  })

  // --------------------------------------------------------------------------
  // 3. Insertion d'une ligne dans l'historique des changements de statut
  // --------------------------------------------------------------------------
  const { error: historiqueError } = await supabase.from('historique_statuts').insert({
    candidature_id: candidatureId,
    ancien_statut: ancienStatut,
    nouveau_statut: nouveauStatut,
    commentaire: commentaire || null,
    recruteur_id: utilisateur.id, // l'auteur est toujours l'utilisateur connecté
    created_at: new Date().toISOString(),
  })

  if (historiqueError) {
    // Le statut a été mis à jour mais l'historique n'a pas pu être enregistré.
    // On signale l'erreur sans faire échec complet (statut déjà mis à jour).
    return {
      success: false,
      erreur:
        'Le statut a été mis à jour, mais l\'historique n\'a pas pu être enregistré.',
    }
  }

  return { success: true }
}
