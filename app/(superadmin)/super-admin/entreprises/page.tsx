import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import {
  basculerVerificationEntreprise,
  definirAbonnementEntreprise,
  definirStatutEntreprise,
} from '@/actions/super-admin'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { formaterJour } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

export default async function EntreprisesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; error?: string; message?: string }>
}) {
  await exigerSuperAdmin()
  const { filtre, error, message } = await searchParams
  const supabase = createSupabaseServerClient()

  let requete = supabase.from('vue_entreprises_stats').select('*').order('created_at', { ascending: false }).limit(200)
  if (filtre === 'a_verifier') requete = requete.eq('verifiee', false)
  if (filtre === 'suspendues') requete = requete.eq('statut_compte', 'suspendu')
  if (filtre === 'verifiees') requete = requete.eq('verifiee', true)

  const { data } = await requete
  const liste = data ?? []

  const champ =
    'w-full px-3 py-2 border border-secondaire rounded-4px text-sm text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent'
  const onglets = [
    { cle: '', libelle: 'Toutes' },
    { cle: 'a_verifier', libelle: 'À vérifier' },
    { cle: 'verifiees', libelle: 'Vérifiées' },
    { cle: 'suspendues', libelle: 'Suspendues' },
  ]

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Entreprises</h1>
        <p className="text-texte-secondaire mb-6">Vérification, statut et abonnement de chaque entreprise cliente.</p>
        <NavSuperAdmin actif="entreprises" />
        <MessageAlerte erreur={error} message={message} />

        <div className="mb-6 flex flex-wrap gap-2">
          {onglets.map((o) => (
            <a
              key={o.cle}
              href={o.cle ? `?filtre=${o.cle}` : '?'}
              className={
                (filtre ?? '') === o.cle
                  ? 'px-3 py-1.5 text-sm rounded-4px bg-texte-principal text-white'
                  : 'px-3 py-1.5 text-sm rounded-4px bg-white border border-fond-secondaire text-texte-secondaire hover:text-primaire'
              }
            >
              {o.libelle}
            </a>
          ))}
        </div>

        <div className="space-y-4">
          {liste.map((e: any) => (
            <section key={e.id} className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-texte-principal">{e.nom}</h2>
                  <p className="text-xs text-texte-secondaire">
                    Administrateur : {e.admin_email ?? '—'} · inscrite le {formaterJour(e.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {e.verifiee ? (
                    <span className="px-2 py-0.5 text-xs rounded-4px bg-green-50 text-green-700 border border-green-200">
                      Vérifiée le {formaterJour(e.verifiee_le)}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs rounded-4px bg-yellow-50 text-yellow-800 border border-yellow-200">À vérifier</span>
                  )}
                  {e.statut_compte === 'suspendu' ? (
                    <span className="px-2 py-0.5 text-xs rounded-4px bg-red-50 text-red-700 border border-red-200">Suspendue</span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs rounded-4px bg-green-50 text-green-700 border border-green-200">Active</span>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4 text-sm">
                <div><dt className="text-xs text-texte-secondaire">Comptes</dt><dd className="font-semibold">{e.nb_utilisateurs}</dd></div>
                <div><dt className="text-xs text-texte-secondaire">Offres (publiées)</dt><dd className="font-semibold">{e.nb_offres} ({e.nb_offres_publiees})</dd></div>
                <div><dt className="text-xs text-texte-secondaire">Candidatures</dt><dd className="font-semibold">{e.nb_candidatures}</dd></div>
                <div>
                  <dt className="text-xs text-texte-secondaire">Offre / expiration</dt>
                  <dd className="font-semibold capitalize">
                    {e.plan} · {e.abonnement_expire_le ? formaterJour(e.abonnement_expire_le) : 'sans échéance'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-4 mb-4">
                <form action={basculerVerificationEntreprise}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="verifiee" value={e.verifiee ? '0' : '1'} />
                  <button type="submit" className="text-sm font-medium text-primaire hover:underline">
                    {e.verifiee ? 'Retirer la vérification' : 'Marquer comme vérifiée'}
                  </button>
                </form>
                <form action={definirStatutEntreprise}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="statut" value={e.statut_compte === 'suspendu' ? 'actif' : 'suspendu'} />
                  <button
                    type="submit"
                    className={e.statut_compte === 'suspendu' ? 'text-sm font-medium text-primaire hover:underline' : 'text-sm font-medium text-attention hover:underline'}
                  >
                    {e.statut_compte === 'suspendu' ? "Réactiver l'entreprise" : "Suspendre l'entreprise"}
                  </button>
                </form>
              </div>

              <form action={definirAbonnementEntreprise} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-fond-secondaire rounded-6px p-4">
                <input type="hidden" name="id" value={e.id} />
                <div>
                  <label className="block text-xs font-medium text-texte-secondaire mb-1" htmlFor={`plan-${e.id}`}>Offre</label>
                  <input id={`plan-${e.id}`} name="plan" list="plans" defaultValue={e.plan} className={champ} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-texte-secondaire mb-1" htmlFor={`exp-${e.id}`}>Expire le</label>
                  <input
                    id={`exp-${e.id}`}
                    name="expire_le"
                    type="date"
                    defaultValue={e.abonnement_expire_le ? String(e.abonnement_expire_le).slice(0, 10) : ''}
                    className={champ}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-texte-secondaire mb-1" htmlFor={`notes-${e.id}`}>Notes internes</label>
                  <input id={`notes-${e.id}`} name="notes" defaultValue={e.notes_admin ?? ''} maxLength={500} className={champ} />
                </div>
                <button type="submit" className="bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90">
                  Enregistrer
                </button>
              </form>
            </section>
          ))}
          {liste.length === 0 && (
            <p className="text-texte-secondaire italic">Aucune entreprise dans cette catégorie.</p>
          )}
        </div>
        <datalist id="plans">
          <option value="gratuit" />
          <option value="essentiel" />
          <option value="pro" />
        </datalist>
      </main>
      <PiedDePage />
    </div>
  )
}
