import { redirect } from 'next/navigation'
import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { UUID, urlPubliqueExterne } from '@/lib/offres-externes'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { FormulaireOffreExterne } from '@/components/super-admin/FormulaireOffreExterne'

export const dynamic = 'force-dynamic'

export default async function ModifierOffreExternePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await exigerSuperAdmin()
  const { id } = await params
  if (!UUID.test(id)) redirect('/super-admin/offres-externes')

  const supabase = createSupabaseServerClient()
  const { data: o } = await supabase.from('offres_externes').select('*').eq('id', id).single()
  if (!o) redirect('/super-admin/offres-externes?error=' + encodeURIComponent('Offre introuvable.'))

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Modifier l'offre externe</h1>
        <p className="text-texte-secondaire mb-6">{o.titre}</p>
        <NavSuperAdmin actif="offres-externes" />
        <FormulaireOffreExterne
          urlBase={urlPubliqueExterne('') as string}
          initial={{
            id: o.id,
            statut: o.statut,
            titre: o.titre,
            entreprise_nom: o.entreprise_nom,
            localisation: o.localisation ?? '',
            description: o.description ?? '',
            lien_candidature: String(o.lien_candidature).replace(/^mailto:/, ''),
            date_limite: o.date_limite ?? '',
            image_chemin: o.image_chemin ?? null,
            documents: Array.isArray(o.documents) ? o.documents : [],
          }}
        />
      </main>
      <PiedDePage />
    </div>
  )
}
