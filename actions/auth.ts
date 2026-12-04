'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase'
import { journaliser } from '@/lib/journal'
import { ajouterJours, getParametres } from '@/lib/abonnement'
import { MESSAGE_TELEPHONE_INVALIDE, normaliserTelephone } from '@/lib/telephone'

/**
 * Client d'authentification (clé publique « anon » + cookies de session).
 * La clé privilégiée n'est jamais utilisée ici : elle sert uniquement au
 * client serveur de lib/supabase.ts (profil, entreprise, suppression de compte).
 */
async function createAuthClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    }
  )
}

async function urlDuSite() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  }
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  return `${proto}://${host}`
}

function messageErreurAuth(message: string | undefined) {
  if (!message) return 'Une erreur est survenue. Veuillez réessayer.'
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou mot de passe incorrect.'
  if (m.includes('email not confirmed'))
    return 'Veuillez confirmer votre adresse e-mail avant de vous connecter.'
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Cette adresse e-mail est déjà utilisée.'
  if (m.includes('password should be at least'))
    return 'Le mot de passe doit contenir au moins 8 caractères.'
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Trop de tentatives. Veuillez patienter quelques minutes.'
  return 'Une erreur est survenue. Veuillez réessayer.'
}

function versPage(page: string, cle: 'error' | 'message', texte: string): never {
  redirect(`${page}?${cle}=${encodeURIComponent(texte)}`)
}

/** Annule une inscription partiellement créée (profil, entreprise, compte). */
async function annulerInscription(userId: string) {
  const admin = createSupabaseServerClient()
  await admin.from('utilisateurs').update({ entreprise_id: null }).eq('id', userId)
  await admin.from('entreprises').delete().eq('user_id', userId)
  await admin.from('utilisateurs').delete().eq('id', userId)
  await admin.auth.admin.deleteUser(userId)
}

export async function signUp(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const nom = String(formData.get('nom') ?? '').trim()
  const roleDemande = String(formData.get('role') ?? '')
  const entrepriseNom = String(formData.get('entreprise') ?? '').trim()
  const telephoneSaisi = String(formData.get('telephone') ?? '').trim()

  // Le rôle « administrateur » ne peut jamais être demandé depuis le formulaire.
  if (roleDemande !== 'candidat' && roleDemande !== 'recruteur') {
    versPage('/inscription', 'error', 'Veuillez choisir un rôle valide.')
  }
  if (!nom || !email) {
    versPage('/inscription', 'error', 'Le nom et l’adresse e-mail sont obligatoires.')
  }
  if (password.length < 8) {
    versPage('/inscription', 'error', 'Le mot de passe doit contenir au moins 8 caractères.')
  }
  if (roleDemande === 'recruteur' && !entrepriseNom) {
    versPage('/inscription', 'error', 'Indiquez le nom de votre entreprise.')
  }

  // Téléphone : obligatoire pour un recruteur (paiement, contact), facultatif pour un candidat
  const telephone = telephoneSaisi ? normaliserTelephone(telephoneSaisi) : null
  if (roleDemande === 'recruteur' && !telephone) {
    versPage('/inscription', 'error', telephoneSaisi ? MESSAGE_TELEPHONE_INVALIDE : 'Indiquez votre numéro de téléphone.')
  }
  if (telephoneSaisi && !telephone) {
    versPage('/inscription', 'error', MESSAGE_TELEPHONE_INVALIDE)
  }

  const supabase = await createAuthClient()
  const admin = createSupabaseServerClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({ email, password })

  if (authError || !authData.user) {
    versPage('/inscription', 'error', messageErreurAuth(authError?.message))
  }

  // Adresse déjà inscrite : Supabase renvoie alors un utilisateur sans identité.
  // On ne touche surtout pas au compte existant.
  if (!authData.user.identities || authData.user.identities.length === 0) {
    versPage('/inscription', 'error', 'Cette adresse e-mail est déjà utilisée.')
  }

  const userId = authData.user.id

  // Un recruteur qui s'inscrit crée son entreprise et en devient l'administrateur.
  const role = roleDemande === 'recruteur' ? 'administrateur' : 'candidat'

  const { error: profileError } = await admin
    .from('utilisateurs')
    .insert([{ id: userId, email, nom_complet: nom, role, telephone: telephone?.e164 ?? null }])

  if (profileError) {
    await annulerInscription(userId)
    versPage('/inscription', 'error', 'Erreur lors de la création du profil. Veuillez réessayer.')
  }

  let entrepriseCreeeId: string | null = null
  const parametres = await getParametres()
  const finEssai = ajouterJours(new Date(), parametres.duree_essai_jours).toISOString()

  if (roleDemande === 'recruteur') {
    const { data: entreprise, error: entrepriseError } = await admin
      .from('entreprises')
      .insert([{ nom: entrepriseNom, email, user_id: userId, essai_fin_le: finEssai }])
      .select('id')
      .single()

    if (entrepriseError || !entreprise) {
      await annulerInscription(userId)
      versPage(
        '/inscription',
        'error',
        'Erreur lors de la création de l’entreprise. Veuillez réessayer.'
      )
    }

    entrepriseCreeeId = entreprise.id

    const { error: lienError } = await admin
      .from('utilisateurs')
      .update({ entreprise_id: entreprise.id })
      .eq('id', userId)

    if (lienError) {
      await annulerInscription(userId)
      versPage(
        '/inscription',
        'error',
        'Erreur lors du rattachement à l’entreprise. Veuillez réessayer.'
      )
    }
  }

  await journaliser({
    acteur: { id: userId, email },
    action: 'inscription',
    cibleType: 'utilisateur',
    cibleId: userId,
    entrepriseId: entrepriseCreeeId,
    details: { role },
  })

  revalidatePath('/', 'layout')
  versPage('/connexion', 'message', 'Compte créé avec succès. Vous pouvez vous connecter.')
}

export async function signIn(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  const supabase = await createAuthClient()

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error || !data.user) {
    versPage('/connexion', 'error', messageErreurAuth(error?.message))
  }

  const admin = createSupabaseServerClient()
  const { data: profil } = await admin
    .from('utilisateurs')
    .select(
      'role, suspendu, est_super_admin, entreprise_id, entreprises!fk_utilisateurs_entreprise_id(statut_compte)'
    )
    .eq('id', data.user.id)
    .single()

  if (!profil) {
    await supabase.auth.signOut()
    versPage('/connexion', 'error', 'Profil introuvable.')
  }

  const entreprise: any = Array.isArray(profil.entreprises) ? profil.entreprises[0] : profil.entreprises
  const suspendu =
    !profil.est_super_admin && (Boolean(profil.suspendu) || entreprise?.statut_compte === 'suspendu')

  if (suspendu) {
    await supabase.auth.signOut()
    await journaliser({
      acteur: { id: data.user.id, email },
      action: 'connexion_refusee_suspendu',
      entrepriseId: profil.entreprise_id,
    })
    versPage('/connexion', 'error', 'Votre compte est suspendu. Contactez le support.')
  }

  await admin
    .from('utilisateurs')
    .update({ derniere_connexion: new Date().toISOString() })
    .eq('id', data.user.id)

  await journaliser({
    acteur: { id: data.user.id, email },
    action: 'connexion',
    entrepriseId: profil.entreprise_id,
  })

  revalidatePath('/', 'layout')

  if (profil.role === 'recruteur' || profil.role === 'administrateur') {
    redirect('/tableau-debord')
  }
  if (profil.est_super_admin) {
    redirect('/super-admin')
  }
  redirect('/')
}

export async function signOut() {
  const supabase = await createAuthClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/connexion')
}

export async function resetPassword(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  if (!email) {
    versPage('/mot-de-passe-oublie', 'error', 'Indiquez votre adresse e-mail.')
  }

  const supabase = await createAuthClient()
  const site = await urlDuSite()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${site}/auth/confirmation?next=/mot-de-passe-reinitialiser`,
  })

  if (error) {
    versPage('/mot-de-passe-oublie', 'error', messageErreurAuth(error.message))
  }

  // Même message que l'adresse existe ou non (pas de fuite d'information).
  versPage(
    '/mot-de-passe-oublie',
    'message',
    'Si cette adresse correspond à un compte, un e-mail de réinitialisation vient d’être envoyé.'
  )
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get('password') ?? '')
  const confirmation = String(formData.get('confirmation') ?? '')

  if (password.length < 8) {
    versPage(
      '/mot-de-passe-reinitialiser',
      'error',
      'Le mot de passe doit contenir au moins 8 caractères.'
    )
  }
  if (password !== confirmation) {
    versPage('/mot-de-passe-reinitialiser', 'error', 'Les deux mots de passe ne correspondent pas.')
  }

  const supabase = await createAuthClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    versPage('/mot-de-passe-oublie', 'error', 'Le lien a expiré. Veuillez refaire une demande.')
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    versPage('/mot-de-passe-reinitialiser', 'error', messageErreurAuth(error.message))
  }

  await journaliser({ acteur: { id: user.id, email: user.email ?? '' }, action: 'mot_de_passe_modifie', cibleType: 'utilisateur', cibleId: user.id })

  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  versPage('/connexion', 'message', 'Mot de passe mis à jour. Vous pouvez vous connecter.')
}
