import { calculerAbonnement, type EntrepriseAbonnement, type ParametresPlateforme } from '@/lib/abonnement-calcul'

const JOUR_MS = 24 * 60 * 60 * 1000

export interface RappelADeclencher {
  /** essai_j7 | essai_j3 | essai_j1 | abonnement_j7 | abonnement_j3 | abonnement_j1 | expire */
  type: string
  /** Fin de la période concernée : sert de clé d'unicité (un rappel par période). */
  fin: string
  jours: number
}

/**
 * Détermine le rappel à envoyer aujourd'hui à une entreprise (ou null).
 * Si une exécution a été manquée, on envoie le rappel le plus urgent applicable,
 * jamais un rappel périmé (ex. « 7 jours » alors qu'il n'en reste que 2).
 */
export function determinerRappel(
  e: EntrepriseAbonnement,
  parametres: ParametresPlateforme,
  maintenant: Date = new Date()
): RappelADeclencher | null {
  if (!parametres.abonnement_obligatoire) return null
  const etat = calculerAbonnement(e, parametres, maintenant)

  if (etat.etat === 'essai' || etat.etat === 'abonne') {
    const jours = etat.jours_restants ?? 0
    const seuil = jours <= 1 ? 1 : jours <= 3 ? 3 : jours <= 7 ? 7 : null
    if (!seuil || !etat.fin) return null
    return { type: `${etat.etat === 'essai' ? 'essai' : 'abonnement'}_j${seuil}`, fin: etat.fin, jours }
  }

  if (etat.etat === 'expire') {
    const dates = [e.abonnement_expire_le, e.essai_fin_le].filter(Boolean).map((d) => new Date(d as string))
    if (dates.length === 0) return null
    const derniere = new Date(Math.max(...dates.map((d) => d.getTime())))
    // Un seul message « accès terminé », et seulement s'il vient de se terminer
    if (maintenant.getTime() - derniere.getTime() <= 3 * JOUR_MS) {
      return { type: 'expire', fin: derniere.toISOString(), jours: 0 }
    }
  }

  return null
}
