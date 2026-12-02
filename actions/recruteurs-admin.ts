'use server'

import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'
import { journaliser } from '@/lib/journal'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

async function checkAdmin() {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur) {
    redirect('/connexion')
  }

  if (utilisateur.role !== 'administrateur' || !utilisateur.entreprise_id) {
    throw new Error('Accès non autorisé')
  }

  return { userId: utilisateur.id, entrepriseId: utilisateur.entreprise_id, utilisateur }
}

export async function ajouterRecruteur(formData: FormData) {
  const { entrepriseId, utilisateur } = await checkAdmin()
  const email = formData.get('email') as string
  const nom = formData.get('nom') as string
  const password = formData.get('password') as string

  const supabase = createSupabaseServerClient()

  // Création du compte auth
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authError || !authData.user) {
    throw new Error(authError?.message || 'Erreur lors de la création du compte recruteur')
  }

  // Création du profil utilisateur lié à l'entreprise
  const { error: profileError } = await supabase.from('utilisateurs').insert([
    {
      id: authData.user.id,
      email,
      nom_complet: nom,
      role: 'recruteur',
      entreprise_id: entrepriseId,
    },
  ])

  if (profileError) {
    await supabase.auth.admin.deleteUser(authData.user.id)
    throw new Error(profileError.message)
  }

  await journaliser({ acteur: utilisateur, action: 'recruteur_ajoute', cibleType: 'utilisateur', cibleId: authData.user.id, entrepriseId, details: { email } })

  revalidatePath('/recruteurs')
}

export async function supprimerRecruteur(id: string) {
  const { entrepriseId, utilisateur } = await checkAdmin()
  const supabase = createSupabaseServerClient()

  // Vérifier que le recruteur appartient bien à la même entreprise
  const { data: recruteur, error: fetchError } = await supabase
    .from('utilisateurs')
    .select('entreprise_id')
    .eq('id', id)
    .single()

  if (fetchError || recruteur.entreprise_id !== entrepriseId) {
    throw new Error('Recruteur introuvable ou non autorisé')
  }

  // Supprimer de la table utilisateurs et de auth
  const { error: deleteProfileError } = await supabase
    .from('utilisateurs')
    .delete()
    .eq('id', id)

  if (deleteProfileError) {
    throw new Error(deleteProfileError.message)
  }

  await supabase.auth.admin.deleteUser(id)

  await journaliser({ acteur: utilisateur, action: 'recruteur_supprime', cibleType: 'utilisateur', cibleId: id, entrepriseId })

  revalidatePath('/recruteurs')
}
