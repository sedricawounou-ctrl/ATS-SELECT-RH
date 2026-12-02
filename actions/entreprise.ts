'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'
import { journaliser } from '@/lib/journal'

function versEntreprise(cle: 'error' | 'message', texte: string): never {
  redirect(`/entreprise?${cle}=${encodeURIComponent(texte)}`)
}

/** Met à jour les informations de l'entreprise (administrateur uniquement). */
export async function modifierEntreprise(formData: FormData) {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) redirect('/connexion')
  if (utilisateur.role !== 'administrateur' || !utilisateur.entreprise_id) {
    redirect('/tableau-debord')
  }

  const nom = String(formData.get('nom') ?? '').trim()
  const siteWeb = String(formData.get('site_web') ?? '').trim()
  const adresse = String(formData.get('adresse') ?? '').trim()

  if (!nom) versEntreprise('error', "Le nom de l'entreprise est obligatoire.")
  if (siteWeb && !/^https?:\/\//i.test(siteWeb)) {
    versEntreprise('error', "Le site web doit commencer par http:// ou https://.")
  }

  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('entreprises')
    .update({ nom, site_web: siteWeb || null, adresse: adresse || null })
    .eq('id', utilisateur.entreprise_id)

  if (error) versEntreprise('error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({ acteur: utilisateur, action: 'entreprise_modifiee', cibleType: 'entreprise', cibleId: utilisateur.entreprise_id ?? undefined, entrepriseId: utilisateur.entreprise_id })

  revalidatePath('/entreprise')
  versEntreprise('message', 'Informations enregistrées.')
}
