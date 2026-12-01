'use server'

import { createServerClient } from '@supabase/ssr'
import { createSupabaseServerClient } from '@/lib/supabase'
import { createRedisClient } from '@/lib/redis'
import { cookies } from 'next/headers'

/**
 * Récupère l'utilisateur connecté à partir de la session Supabase (cookies).
 * Retourne le profil depuis la table `utilisateurs`, ou null si non connecté.
 */
async function getUtilisateurConnecte() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {
          // Les Server Actions ne définissent pas de cookies ici.
        },
      },
    }
  )

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  const { data: profil } = await supabase
    .from('utilisateurs')
    .select('id, email, nom_complet, role, entreprise_id')
    .eq('id', user.id)
    .single()

  return profil ?? null
}

/**
 * Récupère l'entreprise_id du recruteur connecté.
 * Met en cache l'information dans Redis (TTL 5 minutes).
 */
async function getEntrepriseId() {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) throw new Error('Non authentifié')
  if (!utilisateur.entreprise_id) throw new Error('Entreprise non trouvée')

  const redis = createRedisClient()
  const cacheKey = `user_entreprise:${utilisateur.id}`

  try {
    const cached = await redis.get(cacheKey)
    if (cached) {
      return cached as string
    }
  } catch {
    // Si Redis est indisponible, on continue sans cache
  }

  // Mise en cache pour 5 minutes (TTL court)
  try {
    await redis.set(cacheKey, utilisateur.entreprise_id, { ex: 300 })
  } catch {
    // Ignore si Redis indisponible
  }

  return utilisateur.entreprise_id
}

/**
 * Vérifie que l'utilisateur connecté est un recruteur ou un administrateur.
 * Lance une erreur sinon.
 */
async function verifierDroitsRecruteur(utilisateur: { role: string | null }) {
  if (utilisateur.role !== 'recruteur' && utilisateur.role !== 'administrateur') {
    throw new Error("Seul un recruteur ou un administrateur peut accéder à cette page.")
  }
}

/**
 * Liste les candidatures de l'entreprise du recruteur connecté.
 * Filtres optionnels : offre_id, statut.
 * Protégé par RLS : seuls les candidatures de l'entreprise du recruteur sont renvoyées.
 * Tri par date de création (plus récentes en premier).
 *
 * Retourne un tableau de candidatures formatées.
 */
export async function listerCandidaturesEntreprise(
  offre_id?: string,
  statut?: string
) {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour consulter les candidatures.' }
  }

  await verifierDroitsRecruteur(utilisateur)

  const entrepriseId = await getEntrepriseId()
  const supabase = createSupabaseServerClient()

  let query = supabase
    .from('candidatures')
    .select('*, offres(titre)')
    .eq('entreprise_id', entrepriseId)
    .order('created_at', { ascending: false })

  if (offre_id) {
    query = query.eq('offre_id', offre_id)
  }
  if (statut) {
    query = query.eq('statut', statut)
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
      statut: c.statut || 'À traiter',
      preselection: c.preselection || false,
      date_candidature: c.created_at,
    })),
  }
}

/**
 * Liste les offres de l'entreprise du recruteur connecté,
 * avec le nombre de candidatures par offre.
 *
 * Retourne : { offres: [{ id, titre, statut, nbCandidatures, createdAt }] }
 */
export async function listerMesOffresAvecCompteur() {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour consulter vos offres.' }
  }

  await verifierDroitsRecruteur(utilisateur)

  const entrepriseId = await getEntrepriseId()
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
    .eq('entreprise_id', entrepriseId)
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
