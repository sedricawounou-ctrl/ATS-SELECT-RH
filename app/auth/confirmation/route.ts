import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

/**
 * Reçoit le lien de réinitialisation de mot de passe envoyé par e-mail,
 * échange le code contre une session, puis redirige vers la page demandée.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'
  // Redirection interne uniquement (évite les redirections ouvertes).
  const destination = next.startsWith('/') && !next.startsWith('//') ? next : '/'

  const lienInvalide = NextResponse.redirect(
    new URL(
      `/mot-de-passe-oublie?error=${encodeURIComponent('Lien invalide ou expiré. Veuillez refaire une demande.')}`,
      origin
    )
  )

  if (!code) return lienInvalide

  const reponse = NextResponse.redirect(new URL(destination, origin))

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            reponse.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return lienInvalide

  return reponse
}
