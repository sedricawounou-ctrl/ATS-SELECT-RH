import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase'
import { UUID } from '@/lib/offres-externes'

export const dynamic = 'force-dynamic'

/**
 * Compte un clic sur « Postuler » puis redirige vers la plateforme du recruteur.
 * L'adresse de destination vient uniquement de la base (jamais de l'URL appelée) :
 * il n'y a donc pas de redirection ouverte possible.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const origine = new URL(request.url).origin
  const retour = NextResponse.redirect(new URL(UUID.test(id) ? `/offres-externes/${id}` : '/', origine))

  if (!UUID.test(id)) return retour

  const supabase = createSupabaseServerClient()
  const { data: lien } = await supabase.rpc('compter_clic_offre_externe', { p_id: id })

  if (typeof lien !== 'string' || !/^https?:\/\//i.test(lien)) return retour

  const reponse = NextResponse.redirect(lien, 302)
  reponse.headers.set('Cache-Control', 'no-store')
  reponse.headers.set('X-Robots-Tag', 'noindex')
  return reponse
}
