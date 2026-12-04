import { cache } from 'react'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '@/lib/supabase'
import { calculerAbonnement, getParametres, type ResumeAbonnement } from '@/lib/abonnement'

export interface UtilisateurConnecte {
  id: string
  email: string
  nom_complet: string | null
  telephone: string | null
  entreprise_nom: string | null
  /** Rôle effectif : null si le compte (ou son entreprise) est suspendu. */
  role: string | null
  entreprise_id: string | null
  est_super_admin: boolean
  compte_suspendu: boolean
  /** État d'abonnement de l'entreprise (null si le compte n'a pas d'entreprise). */
  abonnement: ResumeAbonnement | null
  /** Vrai si l'abonnement est exigé et que l'essai/l'abonnement de l'entreprise est terminé. */
  abonnement_bloque: boolean
}

/**
 * Retourne le profil de l'utilisateur connecté, ou null s'il n'est pas connecté.
 *
 * L'identité est vérifiée à partir des cookies de session (clé publique anon),
 * puis le profil est lu avec le client serveur. Ne jamais appeler
 * `auth.getUser()` sur le client à clé privilégiée : il n'a pas de session et
 * renvoie toujours « non connecté ».
 *
 * Sécurité : si le compte ou l'entreprise est suspendu (et que la personne n'est
 * pas super admin), le rôle effectif devient null : toutes les vérifications de
 * droits échouent alors d'elles-mêmes.
 *
 * Mis en cache pour la durée d'une requête (plusieurs composants peuvent l'appeler).
 */
export const getUtilisateurConnecte = cache(async (): Promise<UtilisateurConnecte | null> => {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {
          // Le rafraîchissement des cookies est assuré par le middleware.
        },
      },
    }
  )

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null

  const admin = createSupabaseServerClient()
  const { data: profil } = await admin
    .from('utilisateurs')
    .select(
      'id, email, nom_complet, telephone, role, entreprise_id, est_super_admin, suspendu, entreprises!fk_utilisateurs_entreprise_id(nom, statut_compte, exemptee_abonnement, abonnement_expire_le, essai_fin_le)'
    )
    .eq('id', user.id)
    .single()

  if (!profil) return null

  const entreprise: any = Array.isArray(profil.entreprises) ? profil.entreprises[0] : profil.entreprises
  const estSuperAdmin = Boolean(profil.est_super_admin)
  const suspendu =
    !estSuperAdmin && (Boolean(profil.suspendu) || entreprise?.statut_compte === 'suspendu')

  const parametres = await getParametres()
  const abonnement = entreprise ? calculerAbonnement(entreprise, parametres) : null
  const abonnementBloque =
    !estSuperAdmin && !suspendu && abonnement ? abonnement.requis && abonnement.etat === 'expire' : false

  return {
    id: profil.id,
    email: profil.email,
    nom_complet: profil.nom_complet,
    telephone: profil.telephone ?? null,
    entreprise_nom: entreprise?.nom ?? null,
    role: suspendu ? null : profil.role,
    entreprise_id: profil.entreprise_id,
    est_super_admin: estSuperAdmin,
    compte_suspendu: suspendu,
    abonnement,
    abonnement_bloque: abonnementBloque,
  }
})
