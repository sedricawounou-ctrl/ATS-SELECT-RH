import { redirect } from 'next/navigation'
import { getUtilisateurConnecte, type UtilisateurConnecte } from '@/lib/session'

/**
 * Réserve une page ou une action au super administrateur.
 * À appeler en tout premier, y compris dans chaque Server Action
 * (les actions sont des points d'entrée publics).
 */
export async function exigerSuperAdmin(): Promise<UtilisateurConnecte> {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) redirect('/connexion')
  if (!utilisateur.est_super_admin) redirect('/')
  return utilisateur
}
