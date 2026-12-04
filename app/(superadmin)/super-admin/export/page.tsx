import { exigerSuperAdmin } from '@/lib/superadmin'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'

export const dynamic = 'force-dynamic'

export default async function ExportPage() {
  await exigerSuperAdmin()
  const champ =
    'w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal bg-white focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent'

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Export Excel</h1>
        <p className="text-texte-secondaire mb-6">Téléchargez une liste de contacts (nom, e-mail, téléphone) pour vos campagnes.</p>
        <NavSuperAdmin actif="export" />

        <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-6">
          <form method="get" action="/super-admin/export/fichier" className="space-y-4">
            <div>
              <label htmlFor="cible" className="block text-sm font-medium text-texte-principal mb-1">Qui voulez-vous contacter ?</label>
              <select id="cible" name="cible" defaultValue="entreprises" className={champ}>
                <option value="entreprises">Recruteurs et administrateurs d'entreprises</option>
                <option value="candidats">Candidats ayant un compte</option>
                <option value="postulants">Personnes ayant postulé à une offre (même sans compte)</option>
                <option value="comptes">Tous les comptes</option>
              </select>
            </div>
            <div>
              <label htmlFor="etat" className="block text-sm font-medium text-texte-principal mb-1">
                Situation d'abonnement de l'entreprise <span className="font-normal text-texte-secondaire">(comptes liés à une entreprise)</span>
              </label>
              <select id="etat" name="etat" defaultValue="" className={champ}>
                <option value="">Toutes</option>
                <option value="essai">En essai gratuit</option>
                <option value="abonne">Abonnées</option>
                <option value="expire">Expirées (essai ou abonnement terminé)</option>
                <option value="exempte">Exemptées</option>
                <option value="suspendu">Suspendues</option>
              </select>
            </div>
            <button type="submit" className="bg-primaire text-white px-5 py-2.5 rounded-4px text-sm font-medium hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2">
              Télécharger le fichier Excel
            </button>
          </form>
        </section>

        <section className="rounded-8px border border-yellow-200 bg-yellow-50 p-5 text-sm text-yellow-900">
          <p className="font-semibold mb-1">À respecter pour vos campagnes</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Chaque export est enregistré dans le journal d'activité (qui, quand, combien de contacts).</li>
            <li>N'utilisez ces coordonnées que pour des échanges liés au service. Pour de la prospection commerciale, vérifiez que les personnes ont accepté d'être contactées.</li>
            <li>Les candidats ont donné leurs coordonnées pour postuler, pas pour recevoir de la publicité : évitez les envois promotionnels vers eux sans leur accord.</li>
            <li>Respectez toute demande de ne plus être contacté, et supprimez le fichier de votre ordinateur une fois la campagne terminée.</li>
          </ul>
        </section>
      </main>
      <PiedDePage />
    </div>
  )
}
