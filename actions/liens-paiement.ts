'use server'

import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'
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

  return { userId: utilisateur.id, entrepriseId: utilisateur.entreprise_id }
}

export async function ajouterLienPaiement(formData: FormData) {
  const { entrepriseId } = await checkAdmin()
  const titre = formData.get('titre') as string
  const url_lien = formData.get('url_lien') as string

  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('liens_paiement').insert([
    {
      entreprise_id: entrepriseId,
      titre,
      url_lien,
    },
  ])

  if (error) throw new Error(error.message)
  revalidatePath('/(admin)/entreprise')
}

export async function modifierLienPaiement(id: string, formData: FormData) {
  const { entrepriseId } = await checkAdmin()
  const titre = formData.get('titre') as string
  const url_lien = formData.get('url_lien') as string

  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('liens_paiement')
    .update({ titre, url_lien })
    .eq('id', id)
    .eq('entreprise_id', entrepriseId)

  if (error) throw new Error(error.message)
  revalidatePath('/(admin)/entreprise')
}

export async function supprimerLienPaiement(id: string) {
  const { entrepriseId } = await checkAdmin()

  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('liens_paiement')
    .delete()
    .eq('id', id)
    .eq('entreprise_id', entrepriseId)

  if (error) throw new Error(error.message)
  revalidatePath('/(admin)/entreprise')
}

export async function listerLiensPaiementEntreprise() {
  const { entrepriseId } = await checkAdmin()
  const supabase = createSupabaseServerClient()

  const { data, error } = await supabase
    .from('liens_paiement')
    .select('*')
    .eq('entreprise_id', entrepriseId)
    .order('titre')

  if (error) throw new Error(error.message)
  return data
}
