import { createSupabaseServerClient } from '@/lib/supabase'
import { ajouterJours, getParametres } from '@/lib/abonnement'
import { journaliser } from '@/lib/journal'
import { envoyerConfirmationPaiement } from '@/lib/rappels'

export interface PaiementReussi {
  venteId: string
  entrepriseId: string | null
  montant: number | null
  devise: string | null
  email: string | null
  livraisonId?: string | null
  origine: 'webhook' | 'verification'
}

export type IssuePaiement =
  | { statut: 'credite'; fin: string }
  | { statut: 'deja_traite' }
  | { statut: 'non_attribue' }

/**
 * Crédite un paiement réussi à une entreprise : prolonge son abonnement d'une période.
 * Idempotent : une même vente ne peut jamais être créditée deux fois, même si la
 * notification Chariow et la vérification manuelle arrivent en même temps
 * (garanti par les index uniques de la table `paiements`).
 */
export async function appliquerPaiementReussi(p: PaiementReussi): Promise<IssuePaiement> {
  const supabase = createSupabaseServerClient()

  // Entreprise inconnue : on garde la trace, le super admin traitera à la main.
  let entreprise: { id: string; abonnement_expire_le: string | null } | null = null
  if (p.entrepriseId) {
    const { data } = await supabase
      .from('entreprises')
      .select('id, abonnement_expire_le')
      .eq('id', p.entrepriseId)
      .single()
    entreprise = data
  }

  if (!entreprise) {
    const { error } = await supabase.from('paiements').insert([
      {
        vente_id: p.venteId,
        livraison_id: p.livraisonId ?? null,
        statut: 'non_attribue',
        montant: p.montant,
        devise: p.devise,
        email_payeur: p.email,
        details: { origine: p.origine },
      },
    ])
    if (error) return { statut: 'deja_traite' }
    await journaliser({
      action: 'abonnement_paiement_non_attribue',
      cibleType: 'paiement',
      cibleId: p.venteId,
      details: { montant: p.montant, devise: p.devise, email: p.email },
    })
    return { statut: 'non_attribue' }
  }

  const parametres = await getParametres()
  const maintenant = new Date()
  const actuelle = entreprise.abonnement_expire_le ? new Date(entreprise.abonnement_expire_le) : null
  const debut = actuelle && actuelle > maintenant ? actuelle : maintenant
  const fin = ajouterJours(debut, parametres.duree_abonnement_jours)

  const champs = {
    entreprise_id: entreprise.id,
    statut: 'reussi',
    montant: p.montant,
    devise: p.devise,
    email_payeur: p.email,
    periode_debut: debut.toISOString(),
    periode_fin: fin.toISOString(),
    ...(p.livraisonId ? { livraison_id: p.livraisonId } : {}),
  }

  // 1) Réclamer la ligne « initiée » (paiement lancé depuis l'application)
  const { data: reclamee } = await supabase
    .from('paiements')
    .update(champs)
    .eq('vente_id', p.venteId)
    .eq('statut', 'initie')
    .select('id')

  let gagne = Boolean(reclamee && reclamee.length > 0)

  // 2) Sinon, insérer (vente lancée ailleurs, ex. directement sur la boutique Chariow)
  if (!gagne) {
    const { error } = await supabase
      .from('paiements')
      .insert([{ ...champs, vente_id: p.venteId, details: { origine: p.origine } }])
    gagne = !error
  }

  if (!gagne) return { statut: 'deja_traite' }

  await supabase
    .from('entreprises')
    .update({ abonnement_expire_le: fin.toISOString(), plan: 'abonnement' })
    .eq('id', entreprise.id)

  await journaliser({
    action: 'abonnement_paiement_recu',
    cibleType: 'paiement',
    cibleId: p.venteId,
    entrepriseId: entreprise.id,
    details: { montant: p.montant, devise: p.devise, jusqu_au: fin.toISOString().slice(0, 10), origine: p.origine },
  })

  const { data: nom } = await supabase.from('entreprises').select('nom').eq('id', entreprise.id).single()
  await envoyerConfirmationPaiement(entreprise.id, nom?.nom ?? 'votre entreprise', fin.toISOString())

  return { statut: 'credite', fin: fin.toISOString() }
}
