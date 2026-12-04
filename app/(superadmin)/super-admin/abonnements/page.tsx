import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { getParametres } from '@/lib/abonnement'
import { chariowConfigure, lireProduit, webhookConfigure } from '@/lib/chariow'
import {
  basculerAbonnementObligatoire,
  enregistrerParametresAbonnement,
  envoyerEmailTest,
  lancerRappelsMaintenant,
} from '@/actions/super-admin'
import { emailConfigure } from '@/lib/email'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'

export const dynamic = 'force-dynamic'

function Pastille({ ok, texte }: { ok: boolean; texte: string }) {
  return (
    <span
      className={
        ok
          ? 'px-2 py-0.5 text-xs rounded-4px bg-green-50 text-green-700 border border-green-200'
          : 'px-2 py-0.5 text-xs rounded-4px bg-red-50 text-red-700 border border-red-200'
      }
    >
      {texte}
    </span>
  )
}

export default async function AbonnementsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  await exigerSuperAdmin()
  const { error, message } = await searchParams
  const parametres = await getParametres()
  const supabase = createSupabaseServerClient()

  const { data: stats } = await supabase.rpc('stats_abonnements')
  const s = (stats ?? {}) as Record<string, number>

  const cleOk = chariowConfigure()
  const secretOk = webhookConfigure()
  const produit = parametres.chariow_product_id && cleOk ? await lireProduit(parametres.chariow_product_id) : null

  const site = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ats-select-rh.vercel.app').replace(/\/$/, '')
  const champ =
    'w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent'

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Abonnements</h1>
        <p className="text-texte-secondaire mb-6">Essai gratuit, abonnement obligatoire et paiement en ligne via Chariow.</p>
        <NavSuperAdmin actif="abonnements" />
        <MessageAlerte erreur={error} message={message} />

        {/* Interrupteur principal */}
        <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="text-lg font-semibold text-texte-principal">Exiger un abonnement</h2>
            <Pastille ok={parametres.abonnement_obligatoire} texte={parametres.abonnement_obligatoire ? 'Activé' : 'Désactivé'} />
          </div>
          <p className="text-sm text-texte-secondaire mb-4">
            {parametres.abonnement_obligatoire
              ? "Les entreprises doivent avoir un essai en cours ou un abonnement actif pour publier des offres et traiter des candidatures. Quand l'accès se termine, leurs offres disparaissent du site public."
              : `Désactivé : toutes les entreprises ont accès à toutes les fonctions, gratuitement. Chaque nouvelle entreprise reçoit tout de même ${parametres.duree_essai_jours} jours d'essai, pour que le compte à rebours soit prêt le jour où vous activerez l'exigence.`}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4 text-sm">
            <div><p className="text-xs text-texte-secondaire">En essai</p><p className="font-semibold">{s.essai ?? 0}</p></div>
            <div><p className="text-xs text-texte-secondaire">Abonnées</p><p className="font-semibold">{s.abonnees ?? 0}</p></div>
            <div><p className="text-xs text-texte-secondaire">Expirées</p><p className="font-semibold">{s.expirees ?? 0}</p></div>
            <div><p className="text-xs text-texte-secondaire">Exemptées</p><p className="font-semibold">{s.exemptees ?? 0}</p></div>
            <div><p className="text-xs text-texte-secondaire">Paiements reçus</p><p className="font-semibold">{s.paiements_reussis ?? 0}</p></div>
          </div>

          {parametres.abonnement_obligatoire ? (
            <form action={basculerAbonnementObligatoire}>
              <input type="hidden" name="activer" value="0" />
              <button type="submit" className="bg-white border border-secondaire text-texte-principal px-4 py-2 rounded-4px text-sm font-medium hover:bg-fond-secondaire">
                Désactiver l'exigence d'abonnement
              </button>
            </form>
          ) : (
            <form action={basculerAbonnementObligatoire} className="space-y-3">
              <input type="hidden" name="activer" value="1" />
              {Number(s.expirees ?? 0) > 0 && (
                <p className="text-sm text-attention">
                  Attention : {s.expirees} entreprise(s) ont déjà dépassé leur essai et seraient bloquées immédiatement.
                </p>
              )}
              <label className="flex items-start gap-2 text-sm text-texte-principal">
                <input type="checkbox" name="confirmer" value="oui" className="mt-1" />
                <span>Je confirme : les entreprises sans essai ni abonnement seront bloquées et leurs offres masquées.</span>
              </label>
              <button type="submit" className="bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90">
                Activer l'exigence d'abonnement
              </button>
            </form>
          )}
        </section>

        {/* Paramètres */}
        <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-6">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">Paramètres</h2>
          <form action={enregistrerParametresAbonnement} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="duree_essai_jours" className="block text-sm font-medium text-texte-principal mb-1">
                  Essai gratuit (jours)
                </label>
                <input id="duree_essai_jours" name="duree_essai_jours" type="number" min={0} max={365} required defaultValue={parametres.duree_essai_jours} className={champ} />
                <p className="text-xs text-texte-secondaire mt-1">S'applique aux nouvelles inscriptions (0 = pas d'essai).</p>
              </div>
              <div>
                <label htmlFor="duree_abonnement_jours" className="block text-sm font-medium text-texte-principal mb-1">
                  Durée d'un abonnement payé (jours)
                </label>
                <input id="duree_abonnement_jours" name="duree_abonnement_jours" type="number" min={1} max={3650} required defaultValue={parametres.duree_abonnement_jours} className={champ} />
                <p className="text-xs text-texte-secondaire mt-1">Chaque paiement prolonge l'accès de cette durée (30 = mensuel).</p>
              </div>
            </div>
            <div>
              <label htmlFor="chariow_product_id" className="block text-sm font-medium text-texte-principal mb-1">
                Produit d'abonnement Chariow (identifiant)
              </label>
              <input id="chariow_product_id" name="chariow_product_id" type="text" placeholder="prd_xxxxxxxx" defaultValue={parametres.chariow_product_id ?? ''} className={champ} />
            </div>
            <button type="submit" className="bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90">
              Enregistrer
            </button>
          </form>
        </section>

        {/* Tarif et connexion Chariow */}
        <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-6">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">Tarif et connexion Chariow</h2>

          <div className="flex flex-wrap gap-2 mb-4">
            <Pastille ok={cleOk} texte={cleOk ? "Clé d'API configurée" : "Clé d'API manquante"} />
            <Pastille ok={secretOk} texte={secretOk ? 'Secret de notification configuré' : 'Secret de notification manquant'} />
            <Pastille ok={Boolean(parametres.chariow_product_id)} texte={parametres.chariow_product_id ? 'Produit renseigné' : 'Produit non renseigné'} />
          </div>

          {produit && produit.ok && (
            <div className="rounded-6px bg-fond-secondaire p-4 mb-4 text-sm">
              <p className="font-semibold text-texte-principal">{produit.data.nom}</p>
              <p className="text-3xl font-bold text-texte-principal my-1">
                {produit.data.montantFormate || `${produit.data.montant} ${produit.data.devise}`}
              </p>
              <p className="text-texte-secondaire">
                Type : {produit.data.type} · Statut : {produit.data.statut} · Tarification : {produit.data.tarification}
              </p>
              {produit.data.type !== 'license' && (
                <p className="text-attention mt-2">
                  Attention : pour que les entreprises puissent se réabonner chaque mois, le produit doit être de type « Licence ». Les autres types refusent un deuxième achat.
                </p>
              )}
              {produit.data.statut !== 'published' && (
                <p className="text-attention mt-2">Le produit doit être publié dans Chariow.</p>
              )}
              {produit.data.tarification !== 'one_time' && (
                <p className="text-attention mt-2">Le produit doit avoir un prix fixe (pas de « prix libre »).</p>
              )}
            </div>
          )}
          {produit && !produit.ok && <p className="text-sm text-attention mb-4">{produit.erreur}</p>}

          <p className="text-sm text-texte-secondaire mb-4">
            <strong>Pour changer le montant :</strong> modifiez le prix du produit sur app.chariow.com. Il s'affichera ici et sur la page d'abonnement des entreprises dès l'actualisation. Chariow fixe le prix sur le produit lui-même : une application externe ne peut pas imposer un autre montant au moment du paiement.
          </p>

          <details className="text-sm text-texte-secondaire">
            <summary className="cursor-pointer font-medium text-primaire">Comment brancher Chariow (une seule fois)</summary>
            <ol className="list-decimal pl-5 mt-3 space-y-2">
              <li>Sur app.chariow.com, créez un produit de type <strong>Licence</strong>, avec le prix de l'abonnement, puis publiez-le. Copiez son identifiant (prd_…) dans le champ ci-dessus.</li>
              <li>Dans Settings, API Keys : créez une clé avec les portées <strong>products.read</strong>, <strong>checkout.write</strong> et <strong>sales.read</strong>. Ajoutez-la dans Vercel (Settings, Environment Variables) sous le nom <code>CHARIOW_API_KEY</code>, avec « Sensitive » coché.</li>
              <li>Dans Automation, Pulses : ajoutez un Pulse avec l'adresse <code className="break-all">{site}/api/webhooks/chariow</code> et les événements <strong>Successful Sale</strong> (obligatoire), Failed Sale et Abandoned Sale (facultatifs). Limitez-le au produit d'abonnement.</li>
              <li>Ouvrez ce Pulse, Overview, Signing secret, « Reveal » : copiez la valeur (whsec_…) et ajoutez-la dans Vercel sous le nom <code>CHARIOW_PULSE_SECRET</code> (Sensitive).</li>
              <li>Redéployez le projet sur Vercel pour que les deux variables soient prises en compte, puis utilisez « Send test pulse » dans Chariow.</li>
            </ol>
          </details>
        </section>

        {/* Rappels par e-mail */}
        <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-6">
          <h2 className="text-lg font-semibold text-texte-principal mb-3">Rappels par e-mail</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            <Pastille ok={emailConfigure()} texte={emailConfigure() ? "Envoi d'e-mails configuré" : "Envoi d'e-mails non configuré"} />
            <Pastille ok={Boolean(process.env.CRON_SECRET)} texte={process.env.CRON_SECRET ? 'Envoi quotidien automatique actif' : 'Envoi quotidien non configuré'} />
          </div>
          <p className="text-sm text-texte-secondaire mb-4">
            Chaque jour, les administrateurs d'entreprise reçoivent un rappel à 7, 3 puis 1 jour de la fin de leur essai ou de leur abonnement, et un message quand l'accès se termine. Chaque rappel n'est envoyé qu'une seule fois. Les rappels ne partent que si l'exigence d'abonnement est activée. Une confirmation est aussi envoyée à chaque paiement reçu.
          </p>
          <div className="flex flex-wrap gap-4">
            <form action={envoyerEmailTest}>
              <button type="submit" className="bg-white border border-secondaire text-texte-principal px-4 py-2 rounded-4px text-sm font-medium hover:bg-fond-secondaire">
                M'envoyer un e-mail de test
              </button>
            </form>
            <form action={lancerRappelsMaintenant}>
              <button type="submit" className="bg-white border border-secondaire text-texte-principal px-4 py-2 rounded-4px text-sm font-medium hover:bg-fond-secondaire">
                Lancer les rappels maintenant
              </button>
            </form>
          </div>
        </section>
      </main>
      <PiedDePage />
    </div>
  )
}
