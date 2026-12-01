import { createClient, SupabaseClient } from '@supabase/supabase-js'

/**
 * Client Supabase cote serveur (privilegie).
 *
 * Ce client utilise la "service role key" qui donne un acces complet a la
 * base de donnees, en contournant les politiques RLS. Il ne doit etre utilise
 * que cote serveur (Server Actions, API routes) et jamais expose au navigateur.
 *
 * Necessite la variable d'environnement : SUPABASE_SERVICE_ROLE_KEY
 * (a declarer uniquement dans .env.local et sur Vercel, jamais dans le code).
 */
export function createSupabaseServerClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Les variables d environnement SUPABASE_SERVICE_ROLE_KEY et NEXT_PUBLIC_SUPABASE_URL sont requises cote serveur.'
    )
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

/**
 * Client Supabase cote navigateur (public).
 *
 * Ce client utilise la "anon key" qui respecte les politiques RLS. Il est
 * destine a etre utilise dans les composants React cote client.
 *
 * Necessite les variables d'environnement : NEXT_PUBLIC_SUPABASE_URL et
 * NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */
export function createSupabaseBrowserClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !anonKey) {
    throw new Error(
      'Les variables d environnement NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY sont requises.'
    )
  }

  return createClient(supabaseUrl, anonKey)
}
