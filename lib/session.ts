import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '@/lib/supabase'

export interface UtilisateurConnecte {
  id: string
  email: string
  nom_complet: string | null
  role: string | null
  entreprise_id: string | null
}

/**
 * Retourne le profil de l'utilisateur connecté, ou null s'il n'est pas connecté.
 *
 * L'identité est vérifiée à partir des cookies de session (clé publique anon),
 * puis le profil est lu avec le client serveur. Ne jamais appeler
 * `auth.getUser()` sur le client à clé privilégiée : il n'a pas de session et
 * renvoie toujours « non connecté ».
 */
export async function getUtilisateurConnecte(): Promise<UtilisateurConnecte | null> {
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
    .select('id, email, nom_complet, role, entreprise_id')
    .eq('id', user.id)
    .single()

  return (profil as UtilisateurConnecte | null) ?? null
}
