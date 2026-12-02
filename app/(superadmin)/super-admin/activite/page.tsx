import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import {
  GROUPES_ACTIONS,
  formaterDate,
  libelleAction,
  resumerDetails,
} from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

export default async function ActivitePage({
  searchParams,
}: {
  searchParams: Promise<{ groupe?: string }>
}) {
  await exigerSuperAdmin()
  const { groupe } = await searchParams
  const supabase = createSupabaseServerClient()

  let requete = supabase.from('journal_activite').select('*').order('created_at', { ascending: false }).limit(200)
  if (groupe && GROUPES_ACTIONS[groupe]) requete = requete.in('action', GROUPES_ACTIONS[groupe].actions)

  const { data } = await requete
  const evenements = data ?? []

  const ids = Array.from(new Set(evenements.map((j: any) => j.entreprise_id).filter(Boolean)))
  const noms = new Map<string, string>()
  if (ids.length > 0) {
    const { data: entreprises } = await supabase.from('entreprises').select('id, nom').in('id', ids)
    for (const e of entreprises ?? []) noms.set(e.id, e.nom)
  }

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Journal d'activité</h1>
        <p className="text-texte-secondaire mb-6">Ce qui se passe sur la plateforme (les 200 derniers événements). Aucun mot de passe ni contenu de CV n'y est enregistré.</p>
        <NavSuperAdmin actif="activite" />

        <div className="mb-6 flex flex-wrap gap-2">
          <a
            href="?"
            className={!groupe ? 'px-3 py-1.5 text-sm rounded-4px bg-texte-principal text-white' : 'px-3 py-1.5 text-sm rounded-4px bg-white border border-fond-secondaire text-texte-secondaire hover:text-primaire'}
          >
            Tout
          </a>
          {Object.entries(GROUPES_ACTIONS).map(([cle, g]) => (
            <a
              key={cle}
              href={`?groupe=${cle}`}
              className={groupe === cle ? 'px-3 py-1.5 text-sm rounded-4px bg-texte-principal text-white' : 'px-3 py-1.5 text-sm rounded-4px bg-white border border-fond-secondaire text-texte-secondaire hover:text-primaire'}
            >
              {g.libelle}
            </a>
          ))}
        </div>

        <div className="bg-white rounded-8px border border-fond-secondaire shadow-sm overflow-x-auto">
          <table className="min-w-full divide-y divide-fond-secondaire text-sm">
            <thead className="bg-fond-secondaire text-left text-xs uppercase tracking-wider text-texte-secondaire">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Événement</th>
                <th className="px-4 py-3">Auteur</th>
                <th className="px-4 py-3">Entreprise</th>
                <th className="px-4 py-3">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fond-secondaire">
              {evenements.map((j: any) => (
                <tr key={j.id}>
                  <td className="px-4 py-3 whitespace-nowrap">{formaterDate(j.created_at)}</td>
                  <td className="px-4 py-3 font-medium text-texte-principal">{libelleAction(j.action)}</td>
                  <td className="px-4 py-3">{j.acteur_email ?? 'Visiteur'}</td>
                  <td className="px-4 py-3">{j.entreprise_id ? noms.get(j.entreprise_id) ?? '—' : '—'}</td>
                  <td className="px-4 py-3 text-xs text-texte-secondaire">{resumerDetails(j.details)}</td>
                </tr>
              ))}
              {evenements.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-texte-secondaire italic">Aucun événement enregistré.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
      <PiedDePage />
    </div>
  )
}
