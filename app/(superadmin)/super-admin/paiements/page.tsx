import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { rattacherPaiement } from '@/actions/super-admin'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { formaterDate, formaterJour } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

const TAILLE_PAGE = 50
const LIBELLES: Record<string, string> = {
  reussi: 'Réussi',
  initie: 'En attente',
  echec: 'Échoué',
  abandonne: 'Abandonné',
  non_attribue: 'À rattacher',
}

export default async function PaiementsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; statut?: string; error?: string; message?: string }>
}) {
  await exigerSuperAdmin()
  const { page, statut, error, message } = await searchParams
  const numero = Math.max(1, Number.parseInt(page ?? '1', 10) || 1)
  const supabase = createSupabaseServerClient()

  let requete = supabase
    .from('paiements')
    .select('id, created_at, statut, montant, devise, email_payeur, vente_id, periode_fin, entreprises(nom)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((numero - 1) * TAILLE_PAGE, numero * TAILLE_PAGE - 1)
  if (statut && LIBELLES[statut]) requete = requete.eq('statut', statut)

  const [{ data, count }, { data: entreprises }] = await Promise.all([
    requete,
    supabase.from('entreprises').select('id, nom').order('nom').limit(500),
  ])

  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / TAILLE_PAGE))
  const lien = (p: number) => `?page=${p}${statut ? `&statut=${statut}` : ''}`

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Paiements</h1>
        <p className="text-texte-secondaire mb-6">{total} paiement(s) enregistré(s).</p>
        <NavSuperAdmin actif="paiements" />
        <MessageAlerte erreur={error} message={message} />

        <div className="mb-6 flex flex-wrap gap-2">
          {[{ cle: '', libelle: 'Tous' }, ...Object.entries(LIBELLES).map(([cle, libelle]) => ({ cle, libelle }))].map((o) => (
            <a
              key={o.cle}
              href={o.cle ? `?statut=${o.cle}` : '?'}
              className={
                (statut ?? '') === o.cle
                  ? 'px-3 py-1.5 text-sm rounded-4px bg-texte-principal text-white'
                  : 'px-3 py-1.5 text-sm rounded-4px bg-white border border-fond-secondaire text-texte-secondaire hover:text-primaire'
              }
            >
              {o.libelle}
            </a>
          ))}
        </div>

        <div className="bg-white rounded-8px border border-fond-secondaire shadow-sm overflow-x-auto">
          <table className="min-w-full divide-y divide-fond-secondaire text-sm">
            <thead className="bg-fond-secondaire text-left text-xs uppercase tracking-wider text-texte-secondaire">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entreprise</th>
                <th className="px-4 py-3">Montant</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Payeur</th>
                <th className="px-4 py-3">Accès jusqu'au</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fond-secondaire">
              {(data ?? []).map((p: any) => {
                const entreprise = Array.isArray(p.entreprises) ? p.entreprises[0] : p.entreprises
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{formaterDate(p.created_at)}</td>
                    <td className="px-4 py-3">
                      {entreprise?.nom ?? (
                        p.statut === 'non_attribue' ? (
                          <form action={rattacherPaiement} className="flex flex-wrap gap-2">
                            <input type="hidden" name="paiement_id" value={p.id} />
                            <select name="entreprise_id" required defaultValue="" className="px-2 py-1 border border-secondaire rounded-4px text-sm bg-white">
                              <option value="" disabled>Choisir…</option>
                              {(entreprises ?? []).map((e: any) => (
                                <option key={e.id} value={e.id}>{e.nom}</option>
                              ))}
                            </select>
                            <button type="submit" className="text-sm font-medium text-primaire hover:underline">Rattacher</button>
                          </form>
                        ) : (
                          '—'
                        )
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.montant != null ? `${p.montant} ${p.devise ?? ''}` : '—'}</td>
                    <td className="px-4 py-3 font-medium">{LIBELLES[p.statut] ?? p.statut}</td>
                    <td className="px-4 py-3 text-xs text-texte-secondaire">{p.email_payeur ?? '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.statut === 'reussi' ? formaterJour(p.periode_fin) : '—'}</td>
                  </tr>
                )
              })}
              {(data ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-texte-secondaire italic">Aucun paiement pour le moment.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-texte-secondaire">Page {numero} sur {pages}</span>
            <div className="flex gap-3">
              {numero > 1 && <a href={lien(numero - 1)} className="text-primaire hover:underline">← Précédente</a>}
              {numero < pages && <a href={lien(numero + 1)} className="text-primaire hover:underline">Suivante →</a>}
            </div>
          </div>
        )}
      </main>
      <PiedDePage />
    </div>
  )
}
