import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { basculerSuspensionUtilisateur } from '@/actions/super-admin'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { formaterDate, formaterJour } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

const ROLES = ['candidat', 'recruteur', 'administrateur']
const TAILLE_PAGE = 50

export default async function ComptesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; page?: string; error?: string; message?: string }>
}) {
  await exigerSuperAdmin()
  const { q, role, page, error, message } = await searchParams
  const numero = Math.max(1, Number.parseInt(page ?? '1', 10) || 1)
  const supabase = createSupabaseServerClient()

  let requete = supabase
    .from('utilisateurs')
    .select(
      'id, email, nom_complet, telephone, role, est_super_admin, suspendu, created_at, derniere_connexion, entreprise_id, entreprises!fk_utilisateurs_entreprise_id(nom, statut_compte)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range((numero - 1) * TAILLE_PAGE, numero * TAILLE_PAGE - 1)

  const recherche = (q ?? '').replace(/[%,()*\\]/g, ' ').trim()
  if (recherche) requete = requete.or(`email.ilike.%${recherche}%,nom_complet.ilike.%${recherche}%`)
  if (role && ROLES.includes(role)) requete = requete.eq('role', role)

  const { data: comptes, count } = await requete
  const liste = comptes ?? []
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / TAILLE_PAGE))

  const params = (p: number) => {
    const u = new URLSearchParams()
    if (recherche) u.set('q', recherche)
    if (role) u.set('role', role)
    u.set('page', String(p))
    return `?${u.toString()}`
  }

  const champ =
    'px-3 py-2 border border-secondaire rounded-4px text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent'

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Comptes</h1>
        <p className="text-texte-secondaire mb-6">{total} compte(s) correspondant(s).</p>
        <NavSuperAdmin actif="comptes" />
        <MessageAlerte erreur={error} message={message} />

        <form method="get" className="mb-6 flex flex-wrap gap-3 items-end">
          <div>
            <label htmlFor="q" className="block text-sm font-medium text-texte-principal mb-1">Rechercher</label>
            <input id="q" name="q" type="search" defaultValue={recherche} placeholder="Nom ou e-mail" className={champ} />
          </div>
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-texte-principal mb-1">Rôle</label>
            <select id="role" name="role" defaultValue={role ?? ''} className={`${champ} bg-white`}>
              <option value="">Tous</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90">
            Filtrer
          </button>
        </form>

        <div className="bg-white rounded-8px border border-fond-secondaire shadow-sm overflow-x-auto">
          <table className="min-w-full divide-y divide-fond-secondaire text-sm">
            <thead className="bg-fond-secondaire text-left text-xs uppercase tracking-wider text-texte-secondaire">
              <tr>
                <th className="px-4 py-3">Compte</th>
                <th className="px-4 py-3">Téléphone</th>
                <th className="px-4 py-3">Rôle</th>
                <th className="px-4 py-3">Entreprise</th>
                <th className="px-4 py-3">Inscrit le</th>
                <th className="px-4 py-3">Dernière connexion</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fond-secondaire">
              {liste.map((u: any) => {
                const entreprise = Array.isArray(u.entreprises) ? u.entreprises[0] : u.entreprises
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-texte-principal">{u.nom_complet || '—'}</p>
                      <p className="text-xs text-texte-secondaire">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{u.telephone || '—'}</td>
                    <td className="px-4 py-3 capitalize">
                      {u.role}
                      {u.est_super_admin && (
                        <span className="ml-2 px-2 py-0.5 text-xs rounded-4px bg-primaire text-white">Super admin</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{entreprise?.nom ?? '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formaterJour(u.created_at)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formaterDate(u.derniere_connexion)}</td>
                    <td className="px-4 py-3">
                      {u.suspendu ? (
                        <span className="px-2 py-0.5 text-xs rounded-4px bg-red-50 text-red-700 border border-red-200">Suspendu</span>
                      ) : entreprise?.statut_compte === 'suspendu' ? (
                        <span className="px-2 py-0.5 text-xs rounded-4px bg-red-50 text-red-700 border border-red-200">Entreprise suspendue</span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs rounded-4px bg-green-50 text-green-700 border border-green-200">Actif</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!u.est_super_admin && (
                        <form action={basculerSuspensionUtilisateur}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="suspendre" value={u.suspendu ? '0' : '1'} />
                          <button
                            type="submit"
                            className={u.suspendu ? 'text-sm font-medium text-primaire hover:underline' : 'text-sm font-medium text-attention hover:underline'}
                          >
                            {u.suspendu ? 'Réactiver' : 'Suspendre'}
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                )
              })}
              {liste.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-texte-secondaire italic">Aucun compte ne correspond.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-texte-secondaire">Page {numero} sur {pages}</span>
            <div className="flex gap-3">
              {numero > 1 && <a href={params(numero - 1)} className="text-primaire hover:underline">← Précédente</a>}
              {numero < pages && <a href={params(numero + 1)} className="text-primaire hover:underline">Suivante →</a>}
            </div>
          </div>
        )}
      </main>
      <PiedDePage />
    </div>
  )
}
