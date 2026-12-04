import Link from 'next/link'
import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { formaterDate, formaterJour, libelleAction, resumerDetails } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

function Carte({ titre, valeur, detail }: { titre: string; valeur: number; detail?: string }) {
  return (
    <div className="bg-white rounded-8px border border-fond-secondaire p-5 shadow-sm">
      <p className="text-xs font-medium text-texte-secondaire uppercase tracking-wider mb-2">{titre}</p>
      <p className="text-3xl font-bold text-texte-principal">{valeur}</p>
      {detail && <p className="text-xs text-texte-secondaire mt-1">{detail}</p>}
    </div>
  )
}

export default async function SuperAdminPage() {
  await exigerSuperAdmin()
  const supabase = createSupabaseServerClient()

  const [{ data: stats }, { data: aVerifier }, { data: recent }, { data: statsAbo }] = await Promise.all([
    supabase.rpc('stats_globales'),
    supabase
      .from('vue_entreprises_stats')
      .select('id, nom, admin_email, created_at')
      .eq('verifiee', false)
      .eq('statut_compte', 'actif')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('journal_activite').select('*').order('created_at', { ascending: false }).limit(10),
    supabase.rpc('stats_abonnements'),
  ])

  const s = (stats ?? {}) as Record<string, number>
  const n = (cle: string) => Number(s[cle] ?? 0)
  const a = (statsAbo ?? {}) as Record<string, number>
  const na = (cle: string) => Number(a[cle] ?? 0)

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Espace super admin</h1>
        <p className="text-texte-secondaire mb-6">Vue d'ensemble de toute la plateforme.</p>
        <NavSuperAdmin actif="accueil" />

        <h2 className="text-sm font-semibold text-texte-secondaire uppercase tracking-wider mb-3">Comptes</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Carte titre="Comptes au total" valeur={n('utilisateurs')} detail={`${n('nouveaux_7j')} cette semaine · ${n('nouveaux_30j')} ce mois`} />
          <Carte titre="Candidats" valeur={n('candidats')} />
          <Carte titre="Recruteurs et administrateurs" valeur={n('recruteurs') + n('administrateurs')} />
          <Carte titre="Comptes suspendus" valeur={n('suspendus')} />
        </div>

        <h2 className="text-sm font-semibold text-texte-secondaire uppercase tracking-wider mb-3">Entreprises</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Carte titre="Entreprises" valeur={n('entreprises')} />
          <Carte titre="Vérifiées" valeur={n('entreprises_verifiees')} detail={`${n('entreprises') - n('entreprises_verifiees')} à vérifier`} />
          <Carte titre="Suspendues" valeur={n('entreprises_suspendues')} />
          <Carte titre="Offres publiées" valeur={n('offres_publiees')} detail={`${n('offres')} offres au total`} />
        </div>

        <h2 className="text-sm font-semibold text-texte-secondaire uppercase tracking-wider mb-3">Abonnements</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Carte titre="En essai gratuit" valeur={na('essai')} />
          <Carte titre="Abonnées" valeur={na('abonnees')} />
          <Carte titre="Expirées" valeur={na('expirees')} />
          <Carte titre="Paiements à rattacher" valeur={na('non_attribues')} detail={`${na('paiements_reussis')} paiement(s) reçu(s)`} />
        </div>

        <h2 className="text-sm font-semibold text-texte-secondaire uppercase tracking-wider mb-3">Activité de recrutement</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Carte titre="Candidatures reçues" valeur={n('candidatures')} detail={`${n('candidatures_7j')} cette semaine`} />
          <Carte titre="À traiter" valeur={n('candidatures_a_traiter')} />
          <Carte titre="Offres en brouillon" valeur={n('offres_brouillon')} />
          <Carte titre="Offres archivées" valeur={n('offres_archivees')} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-texte-principal">Entreprises à vérifier</h2>
              <Link href="/super-admin/entreprises" className="text-sm text-primaire hover:underline">Tout voir</Link>
            </div>
            {aVerifier && aVerifier.length > 0 ? (
              <ul className="divide-y divide-fond-secondaire">
                {aVerifier.map((e: any) => (
                  <li key={e.id} className="py-3">
                    <p className="text-sm font-medium text-texte-principal">{e.nom}</p>
                    <p className="text-xs text-texte-secondaire">{e.admin_email ?? '—'} · inscrite le {formaterJour(e.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-texte-secondaire italic">Aucune entreprise en attente de vérification.</p>
            )}
          </section>

          <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-texte-principal">Dernière activité</h2>
              <Link href="/super-admin/activite" className="text-sm text-primaire hover:underline">Tout voir</Link>
            </div>
            {recent && recent.length > 0 ? (
              <ul className="divide-y divide-fond-secondaire">
                {recent.map((j: any) => (
                  <li key={j.id} className="py-3">
                    <p className="text-sm font-medium text-texte-principal">{libelleAction(j.action)}</p>
                    <p className="text-xs text-texte-secondaire">
                      {formaterDate(j.created_at)} · {j.acteur_email ?? 'visiteur'}
                    </p>
                    {resumerDetails(j.details) && (
                      <p className="text-xs text-texte-secondaire">{resumerDetails(j.details)}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-texte-secondaire italic">Aucune activité enregistrée pour le moment.</p>
            )}
          </section>
        </div>
      </main>
      <PiedDePage />
    </div>
  )
}
