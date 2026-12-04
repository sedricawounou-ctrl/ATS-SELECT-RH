'use server'

import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'

// Correspondance entre les libellés affichés et les valeurs stockées en base.
const STATUT_VERS_CODE: Record<string, string> = {
  'À traiter': 'a_traiter',
  Entretien: 'entretien',
  Accepté: 'accepte',
  Refusé: 'refuse',
}
type StatutLibelle = 'À traiter' | 'Entretien' | 'Accepté' | 'Refusé'
const CODE_VERS_STATUT: Record<string, StatutLibelle> = {
  a_traiter: 'À traiter',
  entretien: 'Entretien',
  accepte: 'Accepté',
  refuse: 'Refusé',
}

/**
 * Vérifie que l'utilisateur est un recruteur/administrateur rattaché à une
 * entreprise. Retourne soit { entrepriseId }, soit { error } (jamais d'exception,
 * pour que les pages affichent un message clair).
 */
async function verifierAccesRecruteur(): Promise<{ entrepriseId: string } | { error: string; code?: 'abonnement' }> {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour accéder à cette page.' }
  }
  if (utilisateur.compte_suspendu) {
    return { error: 'Votre compte ou celui de votre entreprise est suspendu. Contactez le support.' }
  }
  if (utilisateur.role !== 'recruteur' && utilisateur.role !== 'administrateur') {
    return { error: 'Seul un recruteur ou un administrateur peut accéder à cette page.' }
  }
  if (utilisateur.abonnement_bloque) {
    return {
      error: "Votre période d'essai ou votre abonnement est terminé. Abonnez-vous pour continuer à recruter.",
      code: 'abonnement',
    }
  }
  if (!utilisateur.entreprise_id) {
    return {
      error:
        "Votre compte n'est rattaché à aucune entreprise. Contactez l'administrateur de votre entreprise.",
    }
  }
  return { entrepriseId: utilisateur.entreprise_id }
}

/**
 * Liste les candidatures de l'entreprise du recruteur connecté.
 * Filtres optionnels : offre_id, statut (libellé : « À traiter », « Entretien »…).
 * Tri par date de création (plus récentes en premier).
 */
export async function listerCandidaturesEntreprise(offre_id?: string, statut?: string) {
  const acces = await verifierAccesRecruteur()
  if ('error' in acces) return { error: acces.error, code: acces.code }

  const supabase = createSupabaseServerClient()

  // La table candidatures n'a pas de colonne entreprise_id : on passe par l'offre.
  let query = supabase
    .from('candidatures')
    .select('*, offres!inner(titre, entreprise_id)')
    .eq('offres.entreprise_id', acces.entrepriseId)
    .order('created_at', { ascending: false })

  if (offre_id) {
    query = query.eq('offre_id', offre_id)
  }
  if (statut) {
    query = query.eq('statut', STATUT_VERS_CODE[statut] ?? statut)
  }

  const { data, error } = await query
  if (error) {
    return { error: error.message || 'Erreur lors de la récupération des candidatures.' }
  }

  return {
    candidatures: (data || []).map((c: any) => ({
      id: c.id,
      nom_candidat: c.nom || 'Candidat',
      offre_titre: c.offres?.titre || 'Offre',
      statut: CODE_VERS_STATUT[c.statut] ?? 'À traiter',
      preselection: c.preselection || false,
      date_candidature: c.created_at,
    })),
  }
}

/**
 * Liste les offres de l'entreprise du recruteur connecté,
 * avec le nombre de candidatures par offre.
 */
export async function listerMesOffresAvecCompteur() {
  const acces = await verifierAccesRecruteur()
  if ('error' in acces) return { error: acces.error, code: acces.code }

  const supabase = createSupabaseServerClient()

  const { data: offres, error } = await supabase
    .from('offres')
    .select(
      `
      id,
      titre,
      statut,
      created_at,
      candidatures ( id )
    `
    )
    .eq('entreprise_id', acces.entrepriseId)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message || 'Erreur lors de la récupération des offres.' }
  }

  return {
    offres: (offres || []).map((o: any) => ({
      id: o.id,
      titre: o.titre,
      statut: o.statut,
      nbCandidatures: (o.candidatures || []).length,
      createdAt: o.created_at,
    })),
  }
}
