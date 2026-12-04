import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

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
            request.cookies.set(name, value)
            response = NextResponse.next({
              request: {
                headers: request.headers,
              },
            })
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protection des routes
  const isAuthPage = request.nextUrl.pathname.startsWith('/connexion') ||
                     request.nextUrl.pathname.startsWith('/inscription')

  // Pages publiques accessibles sans compte
  const path = request.nextUrl.pathname
  const isPublicPage =
    path === '/' ||
    // détail d'une offre (/offres/[id]) mais pas /offres/nouvelle ni /offres/[id]/modifier
    (/^\/offres\/[^/]+$/.test(path) && path !== '/offres/nouvelle') ||
    path.startsWith('/candidature/') ||
    path.startsWith('/auth/') ||
    path.startsWith('/api/webhooks/') ||
    path.startsWith('/api/cron/') ||
    path.startsWith('/offres-externes/') ||
    path.startsWith('/mentions-legales') ||
    path.startsWith('/politique-confidentialite')

  if (user && isAuthPage) {
    return NextResponse.redirect(new URL('/tableau-debord', request.url))
  }

  if (!user && !isAuthPage && !isPublicPage && !request.nextUrl.pathname.startsWith('/mot-de-passe')) {
    return NextResponse.redirect(new URL('/connexion', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
