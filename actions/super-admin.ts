'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase'
import { exigerSuperAdmin } from '@/lib/superadmin'
import { journaliser } from '@/lib/journal'
import { createRedisClient } from '@/lib/redis'
import { emailConfigure, envoyerEmail } from '@/lib/email'
import { modeleTest } from '@/lib/email-modeles'
import { executerRappels } from '@/lib/rappels'
import { ajouterJours, getParametres } from '@/lib/abonnement'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function retour(page: string, cle: 'error' | 'message', texte: string): never {
  redirect(`${page}?${cle}=${encodeURIComponent(texte)}`)
}

/** Suspend ou réactive un compte utilisateur. */
export async function basculerSuspensionUtilisateur(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/comptes'
  const id = String(formData.get('id') ?? '')
  const suspendre = formData.get('suspendre') === '1'

  if (!UUID.test(id)) retour(page, 'error', 'Compte invalide.')
  if (id === admin.id) retour(page, 'error', 'Vous ne pouvez pas suspendre votre propre compte.')

  const supabase = createSupabaseServerClient()
  const { data: cible } = await supabase
    .from('utilisateurs')
    .select('id, email, est_super_admin, entreprise_id')
    .eq('id', id)
    .single()

  if (!cible) retour(page, 'error', 'Compte introuvable.')
  if (cible.est_super_admin) retour(page, 'error', 'Un super admin ne peut pas être suspendu.')

  const { error } = await supabase.from('utilisateurs').update({ suspendu: suspendre }).eq('id', id)
  if (error) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: suspendre ? 'admin_utilisateur_suspendu' : 'admin_utilisateur_reactive',
    cibleType: 'utilisateur',
    cibleId: id,
    entrepriseId: cible.entreprise_id,
    details: { email: cible.email },
  })

  revalidatePath('/super-admin', 'layout')
  retour(page, 'message', suspendre ? 'Compte suspendu.' : 'Compte réactivé.')
}

/** Suspend ou réactive une entreprise (ses recruteurs perdent l'accès, ses offres sont masquées). */
export async function definirStatutEntreprise(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/entreprises'
  const id = String(formData.get('id') ?? '')
  const statut = String(formData.get('statut') ?? '')

  if (!UUID.test(id)) retour(page, 'error', 'Entreprise invalide.')
  if (statut !== 'actif' && statut !== 'suspendu') retour(page, 'error', 'Statut invalide.')

  const supabase = createSupabaseServerClient()
  const { data: entreprise, error } = await supabase
    .from('entreprises')
    .update({ statut_compte: statut })
    .eq('id', id)
    .select('id, nom')
    .single()

  if (error || !entreprise) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: statut === 'suspendu' ? 'admin_entreprise_suspendue' : 'admin_entreprise_reactivee',
    cibleType: 'entreprise',
    cibleId: id,
    entrepriseId: id,
    details: { nom: entreprise.nom },
  })

  revalidatePath('/', 'layout')
  retour(page, 'message', statut === 'suspendu' ? 'Entreprise suspendue.' : 'Entreprise réactivée.')
}

/** Marque une entreprise comme vérifiée (ou retire la vérification). */
export async function basculerVerificationEntreprise(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/entreprises'
  const id = String(formData.get('id') ?? '')
  const verifiee = formData.get('verifiee') === '1'

  if (!UUID.test(id)) retour(page, 'error', 'Entreprise invalide.')

  const supabase = createSupabaseServerClient()
  const { data: entreprise, error } = await supabase
    .from('entreprises')
    .update({ verifiee, verifiee_le: verifiee ? new Date().toISOString() : null })
    .eq('id', id)
    .select('id, nom')
    .single()

  if (error || !entreprise) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: verifiee ? 'admin_entreprise_verifiee' : 'admin_entreprise_verification_retiree',
    cibleType: 'entreprise',
    cibleId: id,
    entrepriseId: id,
    details: { nom: entreprise.nom },
  })

  revalidatePath('/super-admin', 'layout')
  retour(page, 'message', verifiee ? 'Entreprise marquée comme vérifiée.' : 'Vérification retirée.')
}

/** Définit l'offre (plan), la date d'expiration et les notes internes d'une entreprise. */
export async function definirAbonnementEntreprise(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/entreprises'
  const id = String(formData.get('id') ?? '')
  const plan =
    String(formData.get('plan') ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9_ -]/g, '')
      .trim()
      .slice(0, 40) || 'gratuit'
  const expire = String(formData.get('expire_le') ?? '').trim()
  const notes = String(formData.get('notes') ?? '').trim().slice(0, 500)

  if (!UUID.test(id)) retour(page, 'error', 'Entreprise invalide.')
  if (expire && !/^\d{4}-\d{2}-\d{2}$/.test(expire)) retour(page, 'error', 'Date d’expiration invalide.')

  const supabase = createSupabaseServerClient()
  const { data: entreprise, error } = await supabase
    .from('entreprises')
    .update({
      plan,
      abonnement_expire_le: expire ? `${expire}T23:59:59Z` : null,
      notes_admin: notes || null,
    })
    .eq('id', id)
    .select('id, nom')
    .single()

  if (error || !entreprise) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: 'admin_abonnement_modifie',
    cibleType: 'entreprise',
    cibleId: id,
    entrepriseId: id,
    details: { nom: entreprise.nom, plan, expire_le: expire || null },
  })

  revalidatePath('/super-admin', 'layout')
  retour(page, 'message', 'Abonnement enregistré.')
}

/** Vide le cache de la liste publique des offres (si Upstash est configuré). */
async function viderCacheOffres() {
  try {
    await createRedisClient().del('offres:publiques')
  } catch {
    // Pas de cache ou cache indisponible : rien à faire.
  }
}

/** Active ou désactive l'exigence d'abonnement pour toute la plateforme. */
export async function basculerAbonnementObligatoire(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/abonnements'
  const activer = formData.get('activer') === '1'

  if (activer && formData.get('confirmer') !== 'oui') {
    retour(page, 'error', "Cochez la case de confirmation pour activer l'exigence d'abonnement.")
  }

  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('parametres_plateforme')
    .update({ abonnement_obligatoire: activer, updated_at: new Date().toISOString() })
    .eq('id', true)

  if (error) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: activer ? 'admin_abonnement_obligatoire_active' : 'admin_abonnement_obligatoire_desactive',
  })

  await viderCacheOffres()
  revalidatePath('/', 'layout')
  retour(
    page,
    'message',
    activer
      ? "L'abonnement est maintenant exigé : les entreprises dont l'essai est terminé sont bloquées."
      : "L'abonnement n'est plus exigé : toutes les entreprises retrouvent l'accès."
  )
}

/** Enregistre les durées (essai, abonnement) et le produit Chariow. */
export async function enregistrerParametresAbonnement(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/abonnements'

  const essai = Number(formData.get('duree_essai_jours'))
  const duree = Number(formData.get('duree_abonnement_jours'))
  const produit = String(formData.get('chariow_product_id') ?? '').trim()

  if (!Number.isInteger(essai) || essai < 0 || essai > 365) {
    retour(page, 'error', "La durée de l'essai doit être un nombre de jours entre 0 et 365.")
  }
  if (!Number.isInteger(duree) || duree < 1 || duree > 3650) {
    retour(page, 'error', "La durée de l'abonnement doit être un nombre de jours entre 1 et 3650.")
  }
  if (produit && !/^[A-Za-z0-9_-]{3,100}$/.test(produit)) {
    retour(page, 'error', 'Identifiant de produit Chariow invalide (exemple : prd_abc123).')
  }

  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('parametres_plateforme')
    .update({
      duree_essai_jours: essai,
      duree_abonnement_jours: duree,
      chariow_product_id: produit || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', true)

  if (error) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: 'admin_parametres_abonnement_modifies',
    details: { essai_jours: essai, abonnement_jours: duree, produit_chariow: produit || null },
  })

  revalidatePath('/', 'layout')
  retour(page, 'message', 'Paramètres enregistrés.')
}

/** Accorde ou retire à une entreprise l'accès gratuit (partenaire, démonstration…). */
export async function basculerExemptionEntreprise(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/entreprises'
  const id = String(formData.get('id') ?? '')
  const exemptee = formData.get('exemptee') === '1'

  if (!UUID.test(id)) retour(page, 'error', 'Entreprise invalide.')

  const supabase = createSupabaseServerClient()
  const { data: entreprise, error } = await supabase
    .from('entreprises')
    .update({ exemptee_abonnement: exemptee })
    .eq('id', id)
    .select('id, nom')
    .single()

  if (error || !entreprise) retour(page, 'error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: exemptee ? 'admin_entreprise_exemption_activee' : 'admin_entreprise_exemption_retiree',
    cibleType: 'entreprise',
    cibleId: id,
    entrepriseId: id,
    details: { nom: entreprise.nom },
  })

  await viderCacheOffres()
  revalidatePath('/', 'layout')
  retour(page, 'message', exemptee ? 'Accès offert à cette entreprise.' : "Accès offert retiré : l'abonnement s'applique de nouveau.")
}

/** Rattache un paiement reçu sans entreprise identifiée à une entreprise, et la crédite. */
export async function rattacherPaiement(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/paiements'
  const paiementId = String(formData.get('paiement_id') ?? '')
  const entrepriseId = String(formData.get('entreprise_id') ?? '')

  if (!UUID.test(paiementId) || !UUID.test(entrepriseId)) retour(page, 'error', 'Sélection invalide.')

  const supabase = createSupabaseServerClient()
  const parametres = await getParametres()

  const { data: entreprise } = await supabase
    .from('entreprises')
    .select('id, nom, abonnement_expire_le')
    .eq('id', entrepriseId)
    .single()
  if (!entreprise) retour(page, 'error', 'Entreprise introuvable.')

  const maintenant = new Date()
  const actuelle = entreprise.abonnement_expire_le ? new Date(entreprise.abonnement_expire_le) : null
  const debut = actuelle && actuelle > maintenant ? actuelle : maintenant
  const fin = ajouterJours(debut, parametres.duree_abonnement_jours)

  // Réclamation atomique : un paiement ne peut être rattaché qu'une fois
  const { data: reclame } = await supabase
    .from('paiements')
    .update({
      entreprise_id: entreprise.id,
      statut: 'reussi',
      periode_debut: debut.toISOString(),
      periode_fin: fin.toISOString(),
    })
    .eq('id', paiementId)
    .eq('statut', 'non_attribue')
    .select('id, vente_id')

  if (!reclame || reclame.length === 0) retour(page, 'error', 'Ce paiement a déjà été traité.')

  await supabase
    .from('entreprises')
    .update({ abonnement_expire_le: fin.toISOString(), plan: 'abonnement' })
    .eq('id', entreprise.id)

  await journaliser({
    acteur: admin,
    action: 'admin_paiement_rattache',
    cibleType: 'paiement',
    cibleId: reclame[0].vente_id ?? paiementId,
    entrepriseId: entreprise.id,
    details: { nom: entreprise.nom, jusqu_au: fin.toISOString().slice(0, 10) },
  })

  revalidatePath('/', 'layout')
  retour(page, 'message', `Paiement rattaché à ${entreprise.nom} : accès prolongé jusqu'au ${fin.toLocaleDateString('fr-FR')}.`)
}

/** Envoie un e-mail de test à l'adresse du super admin connecté. */
export async function envoyerEmailTest() {
  const admin = await exigerSuperAdmin()
  const page = '/super-admin/abonnements'
  if (!emailConfigure()) retour(page, 'error', "L'envoi d'e-mails n'est pas encore configuré (variables SMTP_* dans Vercel).")

  const modele = modeleTest()
  const res = await envoyerEmail({ a: admin.email, sujet: modele.sujet, texte: modele.texte, html: modele.html })
  if (!res.ok) retour(page, 'error', res.erreur)
  retour(page, 'message', `E-mail de test envoyé à ${admin.email}. Vérifiez votre boîte de réception (et les courriers indésirables).`)
}

/** Lance les rappels tout de suite (équivalent de l'exécution quotidienne automatique). */
export async function lancerRappelsMaintenant() {
  await exigerSuperAdmin()
  const page = '/super-admin/abonnements'
  const r = await executerRappels()
  if (!r.actif) retour(page, 'error', r.raison ?? 'Rappels non exécutés.')
  retour(
    page,
    'message',
    r.envoyes === 0
      ? 'Aucun rappel à envoyer aujourd\'hui.' + (r.echecs ? ` (${r.echecs} échec(s) d'envoi)` : '')
      : `${r.envoyes} e-mail(s) envoyé(s) à ${r.entreprises} entreprise(s).` + (r.echecs ? ` ${r.echecs} échec(s) d'envoi.` : '')
  )
}
