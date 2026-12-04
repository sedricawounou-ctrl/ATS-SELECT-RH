import { redirect } from 'next/navigation'
import { getUtilisateurConnecte } from '@/lib/session'
import { getParametres } from '@/lib/abonnement'
import { chariowConfigure, lireProduit } from '@/lib/chariow'
import { createSupabaseServerClient } from '@/lib/supabase'
import { demarrerPaiement, verifierMonPaiement } from '@/actions/abonnement'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { formaterDate, formaterJour } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

const LIBELLES_PAIEMENT: Record<string, string> = {
  reussi: 'Réussi',
  initie: 'En attente',
  echec: 'Échoué',
  abandonne: 'Abandonné',
  non_attribue: 'À rattacher',
}

export default async function AbonnementPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; paiement?: string }>
}) {
  const { error, message, paiement } = await searchParams
  const u = await getUtilisateurConnecte()
  if (!u) redirect('/connexion')
  if (!u.entreprise_id) redirect('/')

  const parametres = await getParametres()
  const resume = u.abonnement
  const estAdmin = u.role === 'administrateur'

  let produit: Awaited<ReturnType<typeof lireProduit>> | null = null
  if (parametres.chariow_product_id && chariowConfigure()) {
    produit = await lireProduit(parametres.chariow_product_id)
  }
  const paiementPossible = Boolean(parametres.chariow_product_id && chariowConfigure())

  const supabase = createSupabaseServerClient()
  const { data: historique } = await supabase
    .from('paiements')
    .select('id, created_at, statut, montant, devise, periode_fin')
    .eq('entreprise_id', u.entreprise_id)
    .order('created_at', { ascending: false })
    .limit(10)

  let titre = ''
  let detail = ''
  let teinte = 'border-fond-secondaire'
  switch (resume?.etat) {
    case 'exempte':
      titre = 'Accès offert'
      detail = 'Votre entreprise bénéficie d’un accès gratuit, sans abonnement à payer.'
      break
    case 'abonne':
      titre = 'Abonnement actif'
      detail = `Actif jusqu'au ${formaterJour(resume.fin)} (${resume.jours_restants} jour(s) restant(s)).`
      teinte = 'border-green-200'
      break
    case 'essai':
      titre = 'Essai gratuit en cours'
      detail = `Il vous reste ${resume.jours_restants} jour(s), jusqu'au ${formaterJour(resume.fin)}.`
      teinte = 'border-blue-200'
      break
    case 'expire':
      titre = parametres.abonnement_obligatoire ? 'Abonnement terminé' : 'Période d’essai terminée'
      detail = parametres.abonnement_obligatoire
        ? 'Abonnez-vous pour continuer à publier des offres et traiter vos candidatures.'
        : 'Aucun paiement n’est exigé pour le moment : vous gardez l’accès à toutes les fonctions.'
      teinte = parametres.abonnement_obligatoire ? 'border-red-200' : 'border-fond-secondaire'
      break
    default:
      titre = 'Compte suspendu'
      detail = 'Contactez le support pour réactiver votre compte.'
      teinte = 'border-red-200'
  }

  const champ =
    'w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent'

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Abonnement</h1>
        <p className="text-texte-secondaire mb-6">{u.entreprise_nom}</p>

        <MessageAlerte erreur={error} message={message} />

        {paiement === 'retour' && !message && !error && (
          <div role="status" className="mb-4 rounded-4px border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
            Merci ! Votre paiement est en cours de confirmation. Cela prend généralement quelques secondes :
            si votre abonnement n’apparaît pas encore, cliquez sur « Vérifier mon paiement ».
          </div>
        )}

        <section className={`bg-white rounded-8px border ${teinte} p-6 shadow-sm mb-6`}>
          <h2 className="text-lg font-semibold text-texte-principal mb-1">{titre}</h2>
          <p className="text-texte-secondaire">{detail}</p>
        </section>

        {parametres.abonnement_obligatoire && resume?.etat !== 'exempte' && (
          <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-6">
            <h2 className="text-lg font-semibold text-texte-principal mb-2">
              {resume?.etat === 'abonne' ? 'Renouveler' : "S'abonner"}
            </h2>

            {produit && produit.ok ? (
              <p className="text-3xl font-bold text-texte-principal mb-1">
                {produit.data.montantFormate || `${produit.data.montant} ${produit.data.devise}`}
                <span className="text-base font-normal text-texte-secondaire">
                  {' '}
                  pour {parametres.duree_abonnement_jours} jours
                </span>
              </p>
            ) : (
              <p className="text-sm text-texte-secondaire mb-2">
                {paiementPossible
                  ? 'Le tarif sera affiché sur la page de paiement.'
                  : "Le paiement en ligne n'est pas encore disponible. Contactez le support."}
              </p>
            )}
            <p className="text-sm text-texte-secondaire mb-4">
              Paiement sécurisé par Chariow (Mobile Money et autres moyens). Un paiement prolonge votre accès de{' '}
              {parametres.duree_abonnement_jours} jours, à la suite de la période en cours.
            </p>

            {estAdmin ? (
              paiementPossible && (
                <form action={demarrerPaiement} className="space-y-4">
                  {!u.telephone && (
                    <div>
                      <label htmlFor="telephone" className="block text-sm font-medium text-texte-principal mb-1">
                        Votre numéro de téléphone (demandé par le service de paiement)
                      </label>
                      <input
                        id="telephone"
                        name="telephone"
                        type="tel"
                        required
                        autoComplete="tel"
                        placeholder="01 97 00 00 00 ou +33 6 12 34 56 78"
                        className={champ}
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full sm:w-auto bg-primaire text-white px-6 py-2.5 rounded-4px font-medium hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 transition-colors"
                  >
                    {resume?.etat === 'abonne' ? "Renouveler l'abonnement" : "Payer l'abonnement"}
                  </button>
                </form>
              )
            ) : (
              <p className="text-sm text-texte-secondaire italic">
                Seul l’administrateur de l’entreprise peut payer l’abonnement.
              </p>
            )}

            {estAdmin && paiementPossible && (
              <form action={verifierMonPaiement} className="mt-4">
                <button type="submit" className="text-sm font-medium text-primaire hover:underline">
                  J’ai déjà payé : vérifier mon paiement
                </button>
              </form>
            )}
          </section>
        )}

        <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">Historique des paiements</h2>
          {historique && historique.length > 0 ? (
            <ul className="divide-y divide-fond-secondaire text-sm">
              {historique.map((p: any) => (
                <li key={p.id} className="py-3 flex flex-wrap justify-between gap-2">
                  <span>{formaterDate(p.created_at)}</span>
                  <span className="text-texte-secondaire">
                    {p.montant != null ? `${p.montant} ${p.devise ?? ''}` : '—'}
                    {p.statut === 'reussi' && p.periode_fin ? ` · jusqu'au ${formaterJour(p.periode_fin)}` : ''}
                  </span>
                  <span className="font-medium">{LIBELLES_PAIEMENT[p.statut] ?? p.statut}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-texte-secondaire italic">Aucun paiement pour le moment.</p>
          )}
        </section>
      </main>
      <PiedDePage />
    </div>
  )
}
