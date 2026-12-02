'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase'
import { exigerSuperAdmin } from '@/lib/superadmin'
import { journaliser } from '@/lib/journal'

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
