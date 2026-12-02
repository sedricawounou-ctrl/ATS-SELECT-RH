import { getUtilisateurConnecte } from '@/lib/session'
import { EnTetePageClient } from '@/components/EnTetePageClient'

/**
 * En-tête de page. La session est lue côté serveur (cookies) : le menu
 * s'affiche donc correctement dès le premier rendu, sans clignotement.
 */
export async function EnTetePage() {
  const u = await getUtilisateurConnecte()

  return (
    <EnTetePageClient
      utilisateur={
        u
          ? {
              id: u.id,
              email: u.email,
              nom_complet: u.nom_complet,
              role: u.role,
              entreprise_id: u.entreprise_id,
              est_super_admin: u.est_super_admin,
              compte_suspendu: u.compte_suspendu,
            }
          : null
      }
    />
  )
}
