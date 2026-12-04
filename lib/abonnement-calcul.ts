export interface ParametresPlateforme {
  abonnement_obligatoire: boolean
  duree_essai_jours: number
  duree_abonnement_jours: number
  chariow_product_id: string | null
}


export type EtatAbonnement = 'suspendu' | 'exempte' | 'abonne' | 'essai' | 'expire'

export interface EntrepriseAbonnement {
  statut_compte: string | null
  exemptee_abonnement: boolean | null
  abonnement_expire_le: string | null
  essai_fin_le: string | null
}

export interface ResumeAbonnement {
  /** État réel de l'entreprise, que l'abonnement soit exigé ou non. */
  etat: EtatAbonnement
  /** L'exigence d'abonnement est-elle activée sur la plateforme ? */
  requis: boolean
  /** Date de fin de la période en cours (essai ou abonnement). */
  fin: string | null
  jours_restants: number | null
  /** L'entreprise a-t-elle le droit d'utiliser la plateforme en ce moment ? */
  acces: boolean
}

const JOUR_MS = 24 * 60 * 60 * 1000

/**
 * Calcule l'état d'abonnement d'une entreprise.
 * Priorité : suspendue > exemptée > abonnée > essai > expirée.
 * L'expiration est automatique : elle est calculée à chaque lecture, sans tâche planifiée.
 */
export function calculerAbonnement(
  entreprise: EntrepriseAbonnement | null | undefined,
  parametres: ParametresPlateforme,
  maintenant: Date = new Date()
): ResumeAbonnement {
  const requis = parametres.abonnement_obligatoire
  if (!entreprise) {
    return { etat: 'expire', requis, fin: null, jours_restants: null, acces: !requis }
  }

  const finAbo = entreprise.abonnement_expire_le ? new Date(entreprise.abonnement_expire_le) : null
  const finEssai = entreprise.essai_fin_le ? new Date(entreprise.essai_fin_le) : null

  let etat: EtatAbonnement
  let fin: Date | null = null

  if (entreprise.statut_compte && entreprise.statut_compte !== 'actif') {
    etat = 'suspendu'
  } else if (entreprise.exemptee_abonnement) {
    etat = 'exempte'
  } else if (finAbo && finAbo > maintenant) {
    etat = 'abonne'
    fin = finAbo
  } else if (finEssai && finEssai > maintenant) {
    etat = 'essai'
    fin = finEssai
  } else {
    etat = 'expire'
  }

  const jours = fin ? Math.max(0, Math.ceil((fin.getTime() - maintenant.getTime()) / JOUR_MS)) : null
  const acces = etat !== 'suspendu' && (!requis || etat !== 'expire')

  return { etat, requis, fin: fin ? fin.toISOString() : null, jours_restants: jours, acces }
}

export const LIBELLES_ETAT: Record<EtatAbonnement, string> = {
  suspendu: 'Suspendue',
  exempte: 'Exemptée',
  abonne: 'Abonnée',
  essai: 'Essai gratuit',
  expire: 'Expirée',
}

/**
 * Ajoute à une requête sur `offres` le filtre « l'entreprise a le droit d'être visible »
 * (uniquement si l'abonnement est exigé). À utiliser avec un embed `entreprises!inner(...)`.
 */
export function filtreAccesEntreprise<T>(requete: T, parametres: ParametresPlateforme, table = 'entreprises'): T {
  if (!parametres.abonnement_obligatoire) return requete
  const maintenant = new Date().toISOString()
  return (requete as any).or(
    `exemptee_abonnement.eq.true,abonnement_expire_le.gt.${maintenant},essai_fin_le.gt.${maintenant}`,
    { referencedTable: table }
  ) as T
}

export function ajouterJours(date: Date, jours: number) {
  return new Date(date.getTime() + jours * JOUR_MS)
}

/**
 * Condition PostgREST (à passer à `.or(..., { referencedTable: 'entreprises' })`) :
 * l'entreprise est visible si l'abonnement n'est pas exigé, ou si elle est exemptée,
 * abonnée ou en période d'essai. L'expiration est donc appliquée automatiquement.
 */
export function conditionAccesEntreprise(parametres: ParametresPlateforme): string {
  if (!parametres.abonnement_obligatoire) return 'statut_compte.eq.actif'
  const maintenant = new Date().toISOString()
  return `exemptee_abonnement.eq.true,abonnement_expire_le.gt.${maintenant},essai_fin_le.gt.${maintenant}`
}
