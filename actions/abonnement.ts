'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'
import { getParametres } from '@/lib/abonnement'
import { creerCheckout, lireVente } from '@/lib/chariow'
import { appliquerPaiementReussi } from '@/lib/paiement'
import { MESSAGE_TELEPHONE_INVALIDE, normaliserTelephone } from '@/lib/telephone'
import { formaterJour } from '@/lib/journal-libelles'

function retour(cle: 'error' | 'message', texte: string): never {
  redirect(`/abonnement?${cle}=${encodeURIComponent(texte)}`)
}

async function urlDuSite() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  return `${proto}://${host}`
}

/** Seul l'administrateur de l'entreprise peut payer l'abonnement. */
async function exigerAdministrateur() {
  const u = await getUtilisateurConnecte()
  if (!u) redirect('/connexion')
  if (u.role !== 'administrateur' || !u.entreprise_id) {
    retour('error', "Seul l'administrateur de l'entreprise peut gérer l'abonnement.")
  }
  return { ...u, entreprise_id: u.entreprise_id }
}

/** Démarre un paiement chez Chariow puis redirige vers la page de paiement sécurisée. */
export async function demarrerPaiement(formData: FormData) {
  const u = await exigerAdministrateur()
  const parametres = await getParametres()

  if (!parametres.chariow_product_id) {
    retour('error', "Le paiement en ligne n'est pas encore disponible. Contactez le support.")
  }

  const saisie = String(formData.get('telephone') ?? '').trim() || u.telephone || ''
  const tel = normaliserTelephone(saisie)
  if (!tel) retour('error', MESSAGE_TELEPHONE_INVALIDE)

  const supabase = createSupabaseServerClient()

  // Mémoriser le numéro s'il vient d'être saisi
  if (tel.e164 !== u.telephone) {
    await supabase.from('utilisateurs').update({ telephone: tel.e164 }).eq('id', u.id)
  }

  const [prenom, ...reste] = (u.nom_complet ?? '').trim().split(/\s+/).filter(Boolean)
  const site = await urlDuSite()

  const res = await creerCheckout({
    produitId: parametres.chariow_product_id,
    email: u.email,
    prenom: prenom || 'Client',
    nom: reste.join(' ') || prenom || 'Client',
    telephone: { numero: tel.national, pays: tel.pays },
    redirectUrl: `${site}/abonnement?paiement=retour`,
    metadata: { entreprise_id: u.entreprise_id, utilisateur_id: u.id },
  })

  if (!res.ok) retour('error', res.erreur)

  await supabase.from('paiements').insert([
    {
      entreprise_id: u.entreprise_id,
      vente_id: res.data.venteId,
      statut: 'initie',
      montant: res.data.montant,
      devise: res.data.devise,
      email_payeur: u.email,
      details: { origine: 'application' },
    },
  ])

  redirect(res.data.url)
}

/**
 * Vérifie auprès de Chariow si un paiement récent a abouti, sans attendre la
 * notification automatique (utile si elle est en retard).
 */
export async function verifierMonPaiement() {
  const u = await exigerAdministrateur()
  const supabase = createSupabaseServerClient()

  const { data: enAttente } = await supabase
    .from('paiements')
    .select('vente_id')
    .eq('entreprise_id', u.entreprise_id)
    .eq('statut', 'initie')
    .order('created_at', { ascending: false })
    .limit(3)

  if (!enAttente || enAttente.length === 0) {
    retour('message', 'Aucun paiement en attente de confirmation.')
  }

  for (const ligne of enAttente) {
    if (!ligne.vente_id) continue
    const vente = await lireVente(ligne.vente_id)
    if (!vente.ok) retour('error', vente.erreur)

    if (vente.data.statut === 'completed' || vente.data.statut === 'settled') {
      const issue = await appliquerPaiementReussi({
        venteId: ligne.vente_id,
        entrepriseId: u.entreprise_id,
        montant: vente.data.montant,
        devise: vente.data.devise,
        email: u.email,
        origine: 'verification',
      })
      revalidatePath('/', 'layout')
      if (issue.statut === 'credite') {
        retour('message', `Paiement confirmé. Votre abonnement est actif jusqu'au ${formaterJour(issue.fin)}.`)
      }
      retour('message', 'Ce paiement a déjà été pris en compte.')
    }
  }

  retour('message', "Le paiement n'est pas encore confirmé par Chariow. Réessayez dans quelques instants.")
}
